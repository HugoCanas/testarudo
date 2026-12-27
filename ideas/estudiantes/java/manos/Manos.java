// Prueba de concepto: arranca un programa de Java de clase y deja usarlo desde fuera, sea de consola o de ventanas.
import java.awt.*;
import java.awt.event.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.lang.reflect.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.List;
import java.util.concurrent.*;
import javax.accessibility.*;
import javax.imageio.ImageIO;
import javax.swing.*;
import javax.swing.text.JTextComponent;

public class Manos {
    static final PrintStream FUERA = new PrintStream(new FileOutputStream(FileDescriptor.out), true, StandardCharsets.UTF_8);
    static final BlockingQueue<Integer> TECLAS = new LinkedBlockingQueue<>();
    static final List<Accessible> VISTOS = new ArrayList<>();
    static volatile boolean espera;
    static Thread suyo;

    static String c(String s) { // un texto como lo escribe JSON
        StringBuilder b = new StringBuilder("\"");
        for (char x : (s == null ? "" : s).toCharArray()) b.append(x == '"' || x == '\\' ? "\\" + x : x < 32 ? String.format("\\u%04x", (int) x) : String.valueOf(x));
        return b.append('"').toString();
    }
    static synchronized void di(String t) { FUERA.println(t); }

    static class Oye extends OutputStream { // lo que imprime el programa
        final String tipo; final ByteArrayOutputStream b = new ByteArrayOutputStream();
        Oye(String t) { tipo = t; }
        public synchronized void write(int x) { b.write(x); }
        public synchronized void write(byte[] x, int d, int n) { b.write(x, d, n); flush(); }
        public synchronized void flush() { if (b.size() > 0) { di("{\"" + tipo + "\":" + c(b.toString(StandardCharsets.UTF_8)) + "}"); b.reset(); } }
    }
    static class Teclado extends InputStream { // lo que lee el programa: aquí se sabe justo cuándo se queda esperando
        public int read() throws IOException {
            try { if (TECLAS.isEmpty()) { System.out.flush(); espera = true; di("{\"espera\":true}"); } int x = TECLAS.take(); espera = false; return x; }
            catch (InterruptedException e) { return -1; }
        }
        public int read(byte[] b, int d, int n) throws IOException { if (n == 0) return 0; int x = read(); if (x < 0) return -1; int i = 0; b[d + i++] = (byte) x; while (i < n && !TECLAS.isEmpty()) b[d + i++] = (byte) (int) TECLAS.poll(); return i; }
        public int available() { return TECLAS.size(); }
    }

    static final Map<AccessibleRole, String> ROL = Map.ofEntries(Map.entry(AccessibleRole.PUSH_BUTTON, "button"), Map.entry(AccessibleRole.TOGGLE_BUTTON, "switch"), Map.entry(AccessibleRole.TEXT, "textbox"), Map.entry(AccessibleRole.PASSWORD_TEXT, "textbox"), Map.entry(AccessibleRole.CHECK_BOX, "checkbox"),
        Map.entry(AccessibleRole.RADIO_BUTTON, "radio"), Map.entry(AccessibleRole.COMBO_BOX, "combobox"), Map.entry(AccessibleRole.LABEL, "text"), Map.entry(AccessibleRole.TABLE, "table"), Map.entry(AccessibleRole.LIST, "list"), Map.entry(AccessibleRole.MENU, "menuitem"), Map.entry(AccessibleRole.MENU_ITEM, "menuitem"), Map.entry(AccessibleRole.PAGE_TAB, "tab"),
        Map.entry(AccessibleRole.FRAME, "main"), Map.entry(AccessibleRole.DIALOG, "dialog"), Map.entry(AccessibleRole.SPIN_BOX, "spinbutton"), Map.entry(AccessibleRole.SLIDER, "slider"));

    static void recorre(Accessible a, int nivel, String lugar, List<String> l, String[] rotulo) {
        AccessibleContext x = a.getAccessibleContext(); if (x == null) return;
        if (a instanceof Component q && !q.isVisible()) return;
        String rol = ROL.get(x.getAccessibleRole()), nombre = x.getAccessibleName() == null ? "" : x.getAccessibleName(), valor = "";
        List<String> estado = new ArrayList<>();
        if (a instanceof JTextComponent t) { valor = t.getText(); if (nombre.isEmpty()) nombre = rotulo[0]; }
        if (a instanceof JLabel t) rotulo[0] = t.getText() == null ? "" : t.getText();
        if (rol != null && !(rol.equals("text") && nombre.isEmpty())) {
            AccessibleStateSet e = x.getAccessibleStateSet();
            if (!e.contains(AccessibleState.ENABLED)) estado.add("disabled");
            if (e.contains(AccessibleState.CHECKED)) estado.add("checked");
            if (e.contains(AccessibleState.FOCUSED)) estado.add("focused");
            l.add("{\"id\":" + VISTOS.size() + ",\"nivel\":" + nivel + ",\"rol\":" + c(rol) + ",\"nombre\":" + c(nombre) + ",\"valor\":" + c(valor) + ",\"lugar\":" + c(lugar) + ",\"estado\":[" + String.join(",", estado.stream().map(Manos::c).toList()) + "]}");
            VISTOS.add(a); nivel++;
            if (rol.equals("dialog")) lugar = (lugar.isEmpty() ? "" : lugar + " › ") + "dialog \"" + nombre + "\"";
        }
        if (a instanceof JTable t) { for (int f = 0; f < t.getRowCount(); f++) for (int k = 0; k < t.getColumnCount(); k++) { l.add("{\"id\":" + VISTOS.size() + ",\"nivel\":" + nivel + ",\"rol\":\"gridcell\",\"nombre\":" + c(String.valueOf(t.getValueAt(f, k))) + ",\"valor\":\"\",\"lugar\":" + c("table") + ",\"estado\":[" + (t.isRowSelected(f) ? "\"selected\"" : "") + "]}"); VISTOS.add(new Celda(t, f, k)); } return; }
        for (int i = 0; i < x.getAccessibleChildrenCount(); i++) { Accessible h = x.getAccessibleChild(i); if (h != null) recorre(h, nivel, lugar, l, rotulo); }
    }
    record Celda(JTable t, int f, int k) implements Accessible { public AccessibleContext getAccessibleContext() { return null; } }

    static List<Window> ventanas() { return Arrays.stream(Window.getWindows()).filter(Window::isShowing).toList(); }
    static void quieta() throws Exception { for (int i = 0; i < 3; i++) { EventQueue.invokeAndWait(() -> {}); Thread.sleep(30); } } // vale también con un diálogo abierto

    static String mira() throws Exception {
        List<String> l = new ArrayList<>(); VISTOS.clear();
        EventQueue.invokeAndWait(() -> { for (Window v : ventanas()) recorre((Accessible) v, 0, "", l, new String[] { "" }); });
        return "[" + String.join(",", l) + "]";
    }
    static void foto(String donde) throws Exception { // la pinta el propio programa: no hace falta que se vea en la pantalla
        EventQueue.invokeAndWait(() -> { try {
            Rectangle r = ventanas().stream().map(Window::getBounds).reduce(Rectangle::union).orElse(new Rectangle(10, 10)); BufferedImage im = new BufferedImage(r.width, r.height, BufferedImage.TYPE_INT_RGB); Graphics2D g = im.createGraphics(); g.setColor(new Color(40, 44, 52)); g.fillRect(0, 0, r.width, r.height);
            for (Window v : ventanas()) { Graphics2D h = (Graphics2D) g.create(v.getX() - r.x, v.getY() - r.y, v.getWidth(), v.getHeight()); v.paint(h); }
            ImageIO.write(im, "png", new File(donde));
        } catch (IOException e) { throw new UncheckedIOException(e); } });
    }

    public static void main(String[] a) throws Exception {
        InputStream ordenes = System.in;
        System.setIn(new Teclado()); System.setOut(new PrintStream(new Oye("sale"), true, StandardCharsets.UTF_8)); System.setErr(new PrintStream(new Oye("error"), true, StandardCharsets.UTF_8));
        Thread.setDefaultUncaughtExceptionHandler((h, e) -> { StackTraceElement donde = Arrays.stream(e.getStackTrace()).filter(x -> x.getModuleName() == null && !x.getClassName().equals("Manos")).findFirst().orElse(null); di("{\"rompe\":" + c(e.getClass().getSimpleName() + (e.getMessage() == null ? "" : ": " + e.getMessage())) + ",\"en\":" + c(donde == null ? "" : donde.getFileName() + ":" + donde.getLineNumber()) + "}"); });
        Method main = Class.forName(a[0]).getMethod("main", String[].class);
        suyo = new Thread(() -> { try { main.invoke(null, (Object) Arrays.copyOfRange(a, 1, a.length)); } catch (InvocationTargetException e) { Thread.getDefaultUncaughtExceptionHandler().uncaughtException(suyo, e.getCause()); } catch (IllegalAccessException e) { di("{\"rompe\":" + c(e.toString()) + "}"); } di("{\"fin\":true}"); }, "main");
        suyo.start();
        BufferedReader r = new BufferedReader(new InputStreamReader(ordenes, StandardCharsets.UTF_8));
        for (String o; (o = r.readLine()) != null; ) {
            String[] p = o.split("\t", 3);
            try {
                switch (p[0]) {
                    case "escribe" -> { for (byte b : (p[1] + "\n").getBytes(StandardCharsets.UTF_8)) TECLAS.add((int) b & 255); }
                    case "mira" -> { quieta(); di("{\"pantalla\":" + mira() + "}"); }
                    case "foto" -> { foto(p[1]); di("{\"foto\":" + c(p[1]) + "}"); }
                    case "pila" -> di("{\"pila\":" + c(Arrays.stream(suyo.getStackTrace()).filter(x -> x.getModuleName() == null).map(x -> x.getFileName() + ":" + x.getLineNumber()).findFirst().orElse("")) + "}");
                    case "pulsa" -> { Accessible e = VISTOS.get(Integer.parseInt(p[1])); EventQueue.invokeLater(() -> { if (e instanceof AbstractButton b) b.doClick(); else if (e instanceof Celda z) z.t.changeSelection(z.f, z.k, false, false); else e.getAccessibleContext().getAccessibleAction().doAccessibleAction(0); }); quieta(); di("{\"hecho\":true}"); }
                    case "rellena" -> { JTextComponent t = (JTextComponent) VISTOS.get(Integer.parseInt(p[1])); EventQueue.invokeAndWait(() -> { t.requestFocusInWindow(); t.setText(""); for (char x : (p.length > 2 ? p[2] : "").toCharArray()) t.dispatchEvent(new KeyEvent(t, KeyEvent.KEY_TYPED, System.currentTimeMillis(), 0, KeyEvent.VK_UNDEFINED, x)); }); quieta(); di("{\"hecho\":true}"); }
                    case "sal" -> Runtime.getRuntime().halt(0);
                }
            } catch (Exception e) { di("{\"mal\":" + c(e.toString()) + "}"); }
        }
        Runtime.getRuntime().halt(0);
    }
}

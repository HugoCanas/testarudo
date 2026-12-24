package testarudo.manos;

import android.accessibilityservice.AccessibilityServiceInfo;
import android.app.Instrumentation;
import android.app.Notification;
import android.app.UiAutomation;
import android.graphics.Bitmap;
import android.graphics.Rect;
import android.net.LocalServerSocket;
import android.net.LocalSocket;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.text.TextUtils;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction;
import android.view.accessibility.AccessibilityWindowInfo;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeoutException;
import java.util.stream.Collectors;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.json.JSONTokener;

/**
 * Los ojos y el dedo de Testarudo dentro del móvil. Se queda abierto y contesta órdenes, una por línea: el tamaño y luego los bytes.
 * mira 300: espera 300 ms, y lo que haga falta hasta que la pantalla lleve ese tiempo quieta, y la da en JSON con los avisos que hayan salido.
 * «viva» es que pasados cuatro segundos sigue cambiando: hay algo en marcha.
 * «muda» es que hay una app delante y no contesta ninguna de sus ventanas (una sola puede ser un diálogo que se está cerrando).
 * foto png | foto jpeg. pon x y "texto": toca ahí y escribe en esa caja. tactil: como si se acabara de tocar la pantalla; después de una tecla, Android marca cosas que con el dedo no.
 * dedo veces x1 y1 x2 y2 quieto mueve: baja en un sitio, espera, va hasta el otro en ese tiempo y sube.
 */
public class Manos extends Instrumentation {
    private final List<String> avisos = new ArrayList<>();
    private UiAutomation ui;

    @Override public void onCreate(Bundle b) { super.onCreate(b); start(); }

    @Override public void onStart() {
        ui = getUiAutomation();
        AccessibilityServiceInfo info = ui.getServiceInfo();
        info.flags |= AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS | AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS;
        ui.setServiceInfo(info);
        // Un Toast no está en la pantalla: solo se anuncia. Las notificaciones de verdad también, y esas no interesan aquí.
        ui.setOnAccessibilityEventListener(e -> {
            if (e.getEventType() != AccessibilityEvent.TYPE_NOTIFICATION_STATE_CHANGED || e.getParcelableData() instanceof Notification || e.getText().isEmpty()) return;
            synchronized (avisos) { avisos.add(TextUtils.join(" ", e.getText())); }
        });
        try (LocalServerSocket puerta = new LocalServerSocket("testarudo")) {
            while (true) try (LocalSocket s = puerta.accept()) { atiende(s); } catch (IOException seHaIdo) { /* espera al siguiente */ }
        } catch (IOException e) { throw new RuntimeException(e); }
    }

    private void atiende(LocalSocket s) throws IOException {
        BufferedReader entra = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
        DataOutputStream sale = new DataOutputStream(s.getOutputStream());
        for (String orden; (orden = entra.readLine()) != null; ) {
            String[] o = orden.split(" ", 2);
            byte[] r;
            try {
                r = o[0].equals("mira") ? mira(Integer.parseInt(o[1])).getBytes(StandardCharsets.UTF_8)
                    : o[0].equals("foto") ? foto(o[1].equals("png") ? Bitmap.CompressFormat.PNG : Bitmap.CompressFormat.JPEG)
                    : o[0].equals("tactil") ? tactil()
                    : (o[0].equals("dedo") ? dedo(o[1].split(" ")) : pon(o[1].split(" ", 3))).getBytes(StandardCharsets.UTF_8);
            } catch (Exception e) { r = ("ERROR " + e).getBytes(StandardCharsets.UTF_8); }
            sale.writeInt(r.length); sale.write(r); sale.flush();
        }
    }

    private String mira(int quieta) throws JSONException {
        for (long tope = SystemClock.uptimeMillis() + 8000; ; ) {
            SystemClock.sleep(quieta); // lo que se acaba de tocar tarda un poco en notarse, y waitForIdle cuenta desde el último cambio
            boolean viva = false;
            try { ui.waitForIdle(quieta, 4000); } catch (TimeoutException seMueveSola) { viva = true; }
            List<AccessibilityWindowInfo> hay = hayAhora();
            JSONArray ventanas = new JSONArray();
            boolean calla = false, contesta = false;
            for (AccessibilityWindowInfo v : hay) {
                AccessibilityNodeInfo raiz = v.getRoot(); // a una app colgada la espera cinco segundos
                boolean app = v.getType() == AccessibilityWindowInfo.TYPE_APPLICATION;
                if (raiz == null) { calla |= app; continue; }
                contesta |= app;
                JSONArray nodos = new JSONArray();
                nodo(raiz, 0, nodos);
                ventanas.put(new JSONObject().put("tipo", v.getType()).put("titulo", texto(v.getTitle())).put("paquete", texto(raiz.getPackageName())).put("caja", caja(raiz)).put("nodos", nodos));
            }
            // Entre que una ventana se va y sale la siguiente hay un momento sin ninguna. Y si alguna ha cambiado mientras se leían, lo leído está a medias.
            if (SystemClock.uptimeMillis() < tope && (!contesta || !cuales(hay).equals(cuales(hayAhora())))) continue;
            JSONArray dichos;
            synchronized (avisos) { dichos = new JSONArray(avisos); avisos.clear(); }
            return new JSONObject().put("ventanas", ventanas).put("avisos", dichos).put("viva", viva).put("muda", calla && !contesta).toString();
        }
    }

    private List<AccessibilityWindowInfo> hayAhora() {
        if (Build.VERSION.SDK_INT >= 34) ui.clearCache();
        return ui.getWindows();
    }

    private static List<Integer> cuales(List<AccessibilityWindowInfo> l) { return l.stream().map(AccessibilityWindowInfo::getId).collect(Collectors.toList()); }

    private void nodo(AccessibilityNodeInfo n, int nivel, JSONArray sale) throws JSONException {
        if (n == null || !n.isVisibleToUser()) return;
        JSONArray es = new JSONArray();
        if (n.isClickable()) es.put("pulsable");
        if (n.isLongClickable()) es.put("mantenible");
        if (n.isCheckable()) es.put(n.isChecked() ? "marcado" : "sin marcar");
        if (n.isSelected()) es.put("elegido");
        if (n.isFocused()) es.put("foco");
        if (n.isEditable()) es.put("editable");
        if (!n.isEnabled()) es.put("desactivado");
        if (!n.isImportantForAccessibility()) es.put("no cuenta");
        if (n.getActionList().contains(AccessibilityAction.ACTION_SCROLL_FORWARD)) es.put("sigue");
        if (n.getActionList().contains(AccessibilityAction.ACTION_SCROLL_BACKWARD)) es.put("empieza antes");
        String id = texto(n.getViewIdResourceName());
        AccessibilityNodeInfo letrero = n.getLabeledBy(); // el texto que lleva labelFor con esta caja
        sale.put(new JSONObject().put("nivel", nivel).put("clase", texto(n.getClassName())).put("id", id.startsWith("android:") ? "" : id.substring(id.indexOf('/') + 1)).put("caja", caja(n)).put("es", es)
            .put("texto", n.isShowingHintText() ? "" : texto(n.getText())).put("pista", texto(n.getHintText())).put("dice", texto(n.getContentDescription())).put("letrero", letrero == null ? "" : texto(letrero.getText())).put("error", texto(n.getError()))
            .put("tipo", n.getInputType()).put("rango", n.getRangeInfo() == null ? "" : n.getRangeInfo().getCurrent() + " de " + n.getRangeInfo().getMax()));
        for (int i = 0; i < n.getChildCount(); i++) nodo(n.getChild(i), nivel + 1, sale);
    }

    private byte[] tactil() { setInTouchMode(true); return new byte[0]; }

    private static String texto(CharSequence t) { return t == null ? "" : t.toString(); }

    private static JSONArray caja(AccessibilityNodeInfo n) {
        Rect r = new Rect();
        n.getBoundsInScreen(r);
        return new JSONArray().put(r.left).put(r.top).put(r.right).put(r.bottom);
    }

    /** A la mitad de tamaño: sobra para leerla y va el doble de rápido. */
    private byte[] foto(Bitmap.CompressFormat formato) {
        Bitmap b = ui.takeScreenshot().copy(Bitmap.Config.ARGB_8888, false);
        ByteArrayOutputStream sale = new ByteArrayOutputStream();
        Bitmap.createScaledBitmap(b, b.getWidth() / 2, b.getHeight() / 2, true).compress(formato, 80, sale);
        return sale.toByteArray();
    }

    private String dedo(String[] o) {
        int[] n = new int[7];
        for (int i = 0; i < 7; i++) n[i] = Integer.parseInt(o[i]);
        for (int vez = 0; vez < n[0]; vez++) {
            if (vez > 0) SystemClock.sleep(100);
            long baja = SystemClock.uptimeMillis();
            toca(MotionEvent.ACTION_DOWN, baja, n[1], n[2]);
            SystemClock.sleep(n[5]);
            for (long sale = SystemClock.uptimeMillis(), va = 0; va < n[6]; ) {
                SystemClock.sleep(8);
                va = Math.min(n[6], SystemClock.uptimeMillis() - sale);
                toca(MotionEvent.ACTION_MOVE, baja, n[1] + (n[3] - n[1]) * (float) va / n[6], n[2] + (n[4] - n[2]) * (float) va / n[6]);
            }
            if (n[6] > 0) SystemClock.sleep(150); // parado antes de levantar: si no, la lista sigue corriendo sola
            toca(MotionEvent.ACTION_UP, baja, n[3], n[4]);
        }
        return "";
    }

    private void toca(int que, long baja, float x, float y) {
        MotionEvent e = MotionEvent.obtain(baja, SystemClock.uptimeMillis(), que, x, y, 0);
        e.setSource(InputDevice.SOURCE_TOUCHSCREEN);
        ui.injectInputEvent(e, true);
        e.recycle();
    }

    /** Toca una caja y cambia su texto. Las teclas del emulador no saben tildes ni eñes. */
    private String pon(String[] o) throws JSONException {
        AccessibilityNodeInfo antes = foco();
        Rect r = new Rect();
        if (antes != null) antes.getBoundsInScreen(r);
        boolean yaEstaba = r.contains(Integer.parseInt(o[0]), Integer.parseInt(o[1]));
        dedo(new String[] {"1", o[0], o[1], o[0], o[1], "60", "0"});
        for (long tope = SystemClock.uptimeMillis() + 3000; SystemClock.uptimeMillis() < tope; SystemClock.sleep(50)) {
            AccessibilityNodeInfo n = foco();
            if (n == null || !n.isEditable() || (n.equals(antes) && !yaEstaba)) continue; // tarda un poco en pasar de una caja a otra, y mientras tanto se escribiría en la de antes
            Bundle b = new Bundle();
            b.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, (String) new JSONTokener(o[2]).nextValue());
            return n.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, b) ? "" : "ERROR la caja no deja cambiar el texto";
        }
        return "ERROR al tocarla, la caja no se queda lista para escribir";
    }

    private AccessibilityNodeInfo foco() {
        if (Build.VERSION.SDK_INT >= 34) ui.clearCache();
        return ui.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
    }
}

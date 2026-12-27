// Prueba de concepto: la película de un programa de Java. Lo ejecuta con el depurador del propio JDK y apunta, línea a línea, lo que vale cada variable.
import com.sun.jdi.*;
import com.sun.jdi.connect.*;
import com.sun.jdi.event.*;
import com.sun.jdi.request.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

public class Rayos {
    static String c(String s) { StringBuilder b = new StringBuilder("\""); for (char x : (s == null ? "" : s).toCharArray()) b.append(x == '"' || x == '\\' ? "\\" + x : x < 32 ? String.format("\\u%04x", (int) x) : String.valueOf(x)); return b.append('"').toString(); }

    static String vale(Value v, int hondo) {
        if (v == null) return "null";
        if (v instanceof StringReference s) return '"' + s.value() + '"';
        if (v instanceof ArrayReference a) { StringJoiner j = new StringJoiner(", ", "[", a.length() > 12 ? ", …]" : "]"); for (int i = 0; i < Math.min(12, a.length()); i++) j.add(vale(a.getValue(i), hondo - 1)); return j.toString(); }
        if (v instanceof ObjectReference o) {
            ReferenceType t = o.referenceType(); String n = t.name();
            if (n.equals("java.util.ArrayList")) { ArrayReference d = (ArrayReference) o.getValue(t.fieldByName("elementData")); int k = ((IntegerValue) o.getValue(t.fieldByName("size"))).value(); StringJoiner j = new StringJoiner(", ", "[", "]"); for (int i = 0; i < Math.min(12, k); i++) j.add(vale(d.getValue(i), hondo - 1)); return j.toString(); }
            if (n.matches("java\\.lang\\.(Integer|Double|Long|Boolean|Character|Float)")) return vale(o.getValue(t.fieldByName("value")), 0);
            String corto = n.replaceAll(".*\\.", "");
            if (n.startsWith("java") || hondo <= 0) return corto + "…";
            StringJoiner j = new StringJoiner(", ", corto + "{", "}"); for (Field f : t.visibleFields()) if (!f.isStatic()) j.add(f.name() + "=" + vale(o.getValue(f), hondo - 1)); return j.toString();
        }
        return v.toString();
    }

    public static void main(String[] a) throws Exception {
        String clases = a[0], principal = a[1], entradas = a[2]; Path salida = Path.of(a[3]); int tope = 4000;
        LaunchingConnector k = Bootstrap.virtualMachineManager().defaultConnector(); Map<String, Connector.Argument> q = k.defaultArguments();
        q.get("main").setValue(principal); q.get("options").setValue("-cp " + clases);
        VirtualMachine vm = k.launch(q); Process p = vm.process();
        ByteArrayOutputStream dice = new ByteArrayOutputStream(); Thread oye = new Thread(() -> { try { p.getInputStream().transferTo(dice); } catch (IOException e) { } }); oye.start(); new Thread(() -> { try { p.getErrorStream().transferTo(OutputStream.nullOutputStream()); } catch (IOException e) { } }).start();
        p.getOutputStream().write(entradas.replace("|", "\n").getBytes(StandardCharsets.UTF_8)); p.getOutputStream().close();
        Set<String> suyas = new HashSet<>(); try (var d = Files.walk(Path.of(clases))) { d.filter(f -> f.toString().endsWith(".class")).forEach(f -> suyas.add(Path.of(clases).relativize(f).toString().replace(".class", "").replace(File.separatorChar, '.'))); }
        EventRequestManager m = vm.eventRequestManager(); ClassPrepareRequest pr = m.createClassPrepareRequest(); pr.addClassFilter(principal); pr.enable(); ExceptionRequest ex = m.createExceptionRequest(null, false, true); ex.enable();
        List<String> pasos = new ArrayList<>(); String rompe = ""; boolean sigue = true; StepRequest st = null;
        while (sigue) {
            EventSet s = vm.eventQueue().remove();
            for (Event e : s) {
                if (e instanceof ClassPrepareEvent x) { for (Method z : x.referenceType().methodsByName("main")) { BreakpointRequest b = m.createBreakpointRequest(z.location()); b.enable(); } }
                else if (e instanceof LocatableEvent x) {
                    StackFrame f = x.thread().frame(0); StringJoiner v = new StringJoiner(",", "{", "}"); Location l = f.location();
                    while (!suyas.contains(l.declaringType().name()) && x.thread().frameCount() > 0) { int i = 0; for (StackFrame g : x.thread().frames()) { if (suyas.contains(g.location().declaringType().name())) { f = g; l = g.location(); break; } i++; } break; }
                    try { if (f.thisObject() != null) for (Field g : f.thisObject().referenceType().visibleFields()) if (!g.isStatic()) v.add(c("this." + g.name()) + ":" + c(vale(f.thisObject().getValue(g), 2))); for (LocalVariable w : f.visibleVariables()) v.add(c(w.name()) + ":" + c(vale(f.getValue(w), 2))); } catch (AbsentInformationException y) { }
                    int hondo = x.thread().frameCount(); if (e instanceof ExceptionEvent y) rompe = y.exception().referenceType().name().replaceAll(".*\\.", "");
                    pasos.add("{\"f\":" + c(l.sourceName()) + ",\"l\":" + l.lineNumber() + ",\"m\":" + c(l.method().name()) + ",\"h\":" + hondo + ",\"v\":" + v + ",\"d\":" + dice.size() + (e instanceof ExceptionEvent ? ",\"rompe\":" + c(rompe) : "") + "}");
                    if (e instanceof BreakpointEvent) { e.request().disable(); st = m.createStepRequest(x.thread(), StepRequest.STEP_LINE, StepRequest.STEP_INTO); for (String no : List.of("java.*", "javax.*", "jdk.*", "sun.*", "com.sun.*")) st.addClassExclusionFilter(no); st.enable(); }
                    if (pasos.size() >= tope && st != null) st.disable();
                } else if (e instanceof VMDisconnectEvent || e instanceof VMDeathEvent) sigue = false;
            }
            try { s.resume(); } catch (VMDisconnectedException e) { sigue = false; }
        }
        oye.join(2000);
        Files.writeString(salida, "{\"rompe\":" + c(rompe) + ",\"dice\":" + c(dice.toString(StandardCharsets.UTF_8)) + ",\"pasos\":[\n" + String.join(",\n", pasos) + "\n]}");
        System.out.println(pasos.size() + " pasos");
    }
}

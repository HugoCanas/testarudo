package testarudo.prueba;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.text.InputType;
import android.view.GestureDetector;
import android.view.MotionEvent;
import android.view.View;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

/** App pequeña con un poco de todo, para comprobar las manos de Android. Al girar pierde la cuenta, y «Romper» la cierra. */
public class Principal extends Activity {
    private int n;

    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(LinearLayout.VERTICAL);
        v.setFitsSystemWindows(true);
        setContentView(v);
        TextView cuenta = letras(v, "Llevas 0"), gesto = letras(v, "Sin gestos");
        SensorManager sensores = getSystemService(SensorManager.class);
        sensores.registerListener(new SensorEventListener() {
            @Override public void onSensorChanged(SensorEvent e) { if (Math.abs(e.values[0]) > 15) gesto.setText("Agitado"); }
            @Override public void onAccuracyChanged(Sensor s, int n) { }
        }, sensores.getDefaultSensor(Sensor.TYPE_ACCELEROMETER), SensorManager.SENSOR_DELAY_UI);
        LinearLayout fila = new LinearLayout(this), otra = new LinearLayout(this);
        v.addView(fila); v.addView(otra);
        boton(fila, "Sumar uno", () -> cuenta.setText("Llevas " + ++n));
        boton(fila, "No hace nada", () -> { });
        boton(fila, "Avisar", () -> Toast.makeText(this, "Guardado", Toast.LENGTH_SHORT).show());
        boton(fila, "Cerrado", () -> { }).setEnabled(false);
        boton(otra, "Preguntar", () -> new AlertDialog.Builder(this).setTitle("¿Seguro?").setPositiveButton("Sí", (d, i) -> gesto.setText("Ha dicho que sí")).setNegativeButton("No", null).show());
        boton(otra, "Otra pantalla", () -> startActivity(new Intent(this, Otra.class)));
        boton(otra, "Ajustes", () -> startActivity(new Intent(Settings.ACTION_SETTINGS)));
        boton(otra, "Romper", () -> { throw new IllegalStateException("se ha roto"); });
        boton(otra, "Colgar", () -> SystemClock.sleep(20000));
        FrameLayout monton = new FrameLayout(this); // «Medio» tiene un botón en el centro y se puede tocar por los lados; «Tapado» no se puede tocar por ningún sitio
        v.addView(monton);
        for (String t : new String[] {"Tapado", "Medio", "Centro"}) { Button b1 = new Button(this); b1.setText(t); b1.setStateListAnimator(null); b1.setOnClickListener(e -> gesto.setText("Tocado: " + t)); monton.addView(b1, new FrameLayout.LayoutParams(t.equals("Centro") ? 400 : -1, -2, android.view.Gravity.CENTER)); }
        GestureDetector dedos = new GestureDetector(this, new GestureDetector.SimpleOnGestureListener() {
            @Override public boolean onDown(MotionEvent e) { return true; }
            @Override public boolean onDoubleTap(MotionEvent e) { gesto.setText("Doble toque"); return true; }
            @Override public void onLongPress(MotionEvent e) { gesto.setText("Lo has mantenido"); }
        });
        boton(v, "Ficha", () -> { }).setOnTouchListener((x, e) -> dedos.onTouchEvent(e));
        caja(v, "Nombre", InputType.TYPE_CLASS_TEXT);
        LinearLayout conLetrero = new LinearLayout(this);
        v.addView(conLetrero);
        TextView letrero = letras(conLetrero, "Años");
        letrero.setLabelFor(caja(conLetrero, "Edad", InputType.TYPE_CLASS_NUMBER).getId());
        Spinner color = new Spinner(this);
        color.setContentDescription("Color");
        color.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, new String[] {"Rojo", "Verde", "Azul"}));
        LinearLayout abajo = new LinearLayout(this);
        v.addView(abajo); abajo.addView(color);
        boton(abajo, "Aguanta", () -> new Aguanta().show(getFragmentManager(), "aguanta"));
        boton(abajo, "Cargar", () -> abajo.postDelayed(() -> new Aguanta().show(getFragmentManager(), "carga"), 300)); // como quien lee algo antes de abrir: da tiempo a otro toque
        LinearLayout mas = new LinearLayout(this);
        v.addView(mas);
        // Al girar se pierde lo elegido y «Enseñar» no lo sabe
        boton(mas, "Elegir", () -> { elegida = "algo"; getPreferences(0).edit().putBoolean("hay", true).apply(); });
        boton(mas, "Dónde estoy", () -> { if (checkSelfPermission(SITIO) == PackageManager.PERMISSION_GRANTED) busca(gesto); else requestPermissions(new String[] {SITIO}, 1); });
        boton(mas, "Enseñar", () -> { if (getPreferences(0).getBoolean("hay", false)) gesto.setText("Elegido " + elegida.trim()); });
        ListView lista = new ListView(this);
        lista.setContentDescription("Cosas");
        String[] cosas = new String[40];
        for (int i = 0; i < 40; i++) cosas[i] = "Cosa " + (i + 1);
        lista.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_list_item_1, cosas));
        lista.setOnItemClickListener((a, x, i, id) -> gesto.setText("Elegida la " + cosas[i]));
        v.addView(lista);
    }

    private String elegida;

    private static final String SITIO = android.Manifest.permission.ACCESS_FINE_LOCATION;

    private void busca(TextView donde) { getSystemService(LocationManager.class).getCurrentLocation(LocationManager.GPS_PROVIDER, null, getMainExecutor(), x -> donde.setText(x == null ? "No se sabe" : String.format(java.util.Locale.ROOT, "Estás en %.3f y %.3f", x.getLatitude(), x.getLongitude()))); }

    private TextView letras(LinearLayout v, String t) { TextView x = new TextView(this); x.setText(t); v.addView(x); return x; }

    private Button boton(LinearLayout v, String t, Runnable hace) { Button x = new Button(this); x.setText(t); x.setOnClickListener(e -> hace.run()); v.addView(x); return x; }

    private EditText caja(LinearLayout v, String pista, int tipo) { EditText x = new EditText(this); x.setId(android.view.View.generateViewId()); x.setHint(pista); x.setInputType(tipo); v.addView(x); return x; }

    /** Un diálogo que sigue abierto al girar. */
    public static class Aguanta extends android.app.DialogFragment {
        @Override public android.app.Dialog onCreateDialog(Bundle b) { return new AlertDialog.Builder(getActivity()).setTitle("Sigo aquí").setPositiveButton("Vale", null).create(); }
    }

    public static class Otra extends Activity {
        @Override public void onCreate(Bundle b) {
            super.onCreate(b);
            LinearLayout v = new LinearLayout(this);
            v.setFitsSystemWindows(true);
            setContentView(v);
            TextView t = new TextView(this);
            t.setText("Esta es otra pantalla");
            v.addView(t);
            // Como la cámara, que tarda en tener lista la foto
            v.postDelayed(() -> { Button x = new Button(this); x.setText("Ya está"); x.setOnClickListener(e -> t.setText("Listo")); v.addView(x); }, 2000);
        }
    }
}

import java.awt.BorderLayout;
import java.awt.GridLayout;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class Agenda extends JFrame {
    private final JTextField nombre = new JTextField(15);
    private final JTextField telefono = new JTextField(15);
    private final DefaultTableModel modelo = new DefaultTableModel(new String[] { "Nombre", "Telefono" }, 0);
    private final JTable tabla = new JTable(modelo);
    private final JLabel total = new JLabel("0 contactos");

    public Agenda() {
        super("Mi agenda");
        JPanel datos = new JPanel(new GridLayout(2, 2));
        datos.add(new JLabel("Nombre")); datos.add(nombre);
        datos.add(new JLabel("Telefono")); datos.add(telefono);
        JButton guardar = new JButton("Guardar"), borrar = new JButton("Borrar"), vaciar = new JButton("Vaciar");
        guardar.addActionListener(e -> guardar());
        borrar.addActionListener(e -> { modelo.removeRow(tabla.getSelectedRow()); cuenta(); });
        JPanel botones = new JPanel(); botones.add(guardar); botones.add(borrar); botones.add(vaciar); botones.add(total);
        add(datos, BorderLayout.NORTH); add(new JScrollPane(tabla)); add(botones, BorderLayout.SOUTH);
        setSize(420, 320); setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    private void guardar() {
        if (nombre.getText().isEmpty()) { JOptionPane.showMessageDialog(this, "Falta el nombre", "Aviso", JOptionPane.WARNING_MESSAGE); return; }
        modelo.addRow(new Object[] { nombre.getText(), Integer.parseInt(telefono.getText()) });
        nombre.setText(""); telefono.setText(""); cuenta();
    }

    private void cuenta() { total.setText(modelo.getRowCount() + " contactos"); }

    public static void main(String[] args) { SwingUtilities.invokeLater(() -> new Agenda().setVisible(true)); }
}

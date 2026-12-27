import java.util.ArrayList;
import java.util.Scanner;

public class Main {
    static ArrayList<Alumno> alumnos = new ArrayList<>();
    static Scanner sc = new Scanner(System.in);

    public static void main(String[] args) {
        int opcion;
        do {
            System.out.println("--- GESTION DE NOTAS ---");
            System.out.println("1. Nuevo alumno");
            System.out.println("2. Ver la media de un alumno");
            System.out.println("3. Mejor alumno");
            System.out.println("0. Salir");
            System.out.print("Opcion: ");
            opcion = sc.nextInt();
            sc.nextLine();
            switch (opcion) {
                case 1 -> nuevo();
                case 2 -> media();
                case 3 -> mejor();
                case 0 -> System.out.println("Hasta luego");
                default -> System.out.println("Esa opcion no existe");
            }
        } while (opcion != 0);
    }

    static void nuevo() {
        System.out.print("Nombre: ");
        String nombre = sc.nextLine();
        System.out.print("Cuantas notas tiene: ");
        int n = sc.nextInt();
        int[] notas = new int[n];
        for (int i = 0; i < n; i++) {
            System.out.print("Nota " + (i + 1) + ": ");
            notas[i] = sc.nextInt();
        }
        alumnos.add(new Alumno(nombre, notas));
        System.out.println("Guardado");
    }

    static void media() {
        System.out.print("Nombre: ");
        String nombre = sc.nextLine();
        for (Alumno a : alumnos) {
            if (a.nombre == nombre) {
                System.out.println("Media de " + nombre + ": " + a.media());
                return;
            }
        }
        System.out.println("No existe ese alumno");
    }

    static void mejor() {
        Alumno mejor = alumnos.get(0);
        for (Alumno a : alumnos) if (a.media() > mejor.media()) mejor = a;
        System.out.println("El mejor es " + mejor.nombre + " con un " + mejor.media());
    }
}

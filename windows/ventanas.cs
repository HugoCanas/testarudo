// Los ojos y las manos de Testarudo en los programas de Windows: qué hay en cada ventana, qué se pulsa y cómo se ve.
// Habla por la entrada y la salida, con un JSON por línea. Lo abre ventanas.mjs. Se compila solo al arrancar, con lo que ya trae Windows (por eso está escrito en C# 5).
using System;
using System.Collections.Generic;
using System.Collections.Concurrent;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Automation;
using System.Windows.Automation.Text;
using System.Windows.Forms;

namespace Testarudo {
  static class Win {
    [StructLayout(LayoutKind.Sequential)] public struct Punto { public int X, Y; }
    [StructLayout(LayoutKind.Sequential)] public struct Caja { public int L, T, R, B; }
    [StructLayout(LayoutKind.Sequential)] public struct Aparato { public ushort Pagina, Uso; public uint Banderas; public IntPtr Ventana; }
    [StructLayout(LayoutKind.Sequential)] public struct Cabeza { public uint Tipo, Mide; public IntPtr Aparato, W; }
    [StructLayout(LayoutKind.Sequential)] public struct Raton { public ushort Banderas; public ushort Hueco; public ushort Botones; public short Datos; public uint Crudo; public int X, Y; public uint Extra; }
    [StructLayout(LayoutKind.Sequential)] public struct Teclado { public ushort Codigo, Banderas, Reservado, Tecla; public uint Mensaje, Extra; }
    [StructLayout(LayoutKind.Sequential)] public struct MeteRaton { public int X, Y; public int Datos; public uint Banderas, Hora; public IntPtr Extra; }
    [StructLayout(LayoutKind.Sequential)] public struct MeteTecla { public ushort Tecla, Codigo; public uint Banderas, Hora; public IntPtr Extra; }
    [StructLayout(LayoutKind.Explicit)] public struct Lo { [FieldOffset(0)] public MeteRaton Raton; [FieldOffset(0)] public MeteTecla Tecla; }
    [StructLayout(LayoutKind.Sequential)] public struct Mete { public uint Tipo; public Lo Lo; }
    [StructLayout(LayoutKind.Sequential)] public struct Hilo { public int Mide, Banderas; public IntPtr Activa, Foco, Coge, Menu, Mueve, Cursor; public Caja Caja; }
    [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
    [DllImport("user32.dll")] public static extern IntPtr GetThreadDpiAwarenessContext();
    [DllImport("user32.dll")] public static extern int GetAwarenessFromDpiAwarenessContext(IntPtr c);
    [DllImport("user32.dll")] public static extern bool GetGUIThreadInfo(uint hilo, ref Hilo h);
    [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr c);
    [DllImport("user32.dll", SetLastError = true)] public static extern bool RegisterRawInputDevices(Aparato[] l, uint n, uint mide);
    [DllImport("user32.dll")] public static extern uint GetRawInputData(IntPtr h, uint que, IntPtr sitio, ref uint mide, uint cabeza);
    [DllImport("user32.dll")] public static extern bool GetCursorPos(out Punto p);
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(Punto p);
    [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h, uint cual);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int como);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out Caja c);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder t, int n);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder t, int n);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll")] public static extern bool SetWindowDisplayAffinity(IntPtr h, uint como);
    [DllImport("user32.dll")] public static extern uint SendInput(uint n, Mete[] l, int mide);
    [DllImport("user32.dll")] public static extern int GetSystemMetrics(int n);
    [DllImport("user32.dll")] public static extern uint GetDoubleClickTime();
    [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
    [DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr h, uint cual);
    [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int tecla);
    [DllImport("user32.dll")] public static extern uint GetClipboardSequenceNumber();
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr h, IntPtr tras, string clase, string titulo);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern short VkKeyScan(char letra);
    [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr dc, uint como);
    public delegate bool Cada(IntPtr h, IntPtr l);
    [DllImport("user32.dll")] public static extern bool EnumWindows(Cada f, IntPtr l);
    [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint para, bool hereda, int pid);
    [DllImport("advapi32.dll")] static extern bool OpenProcessToken(IntPtr p, uint para, out IntPtr t);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
    [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int cual, out Caja c, int mide);
    [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int cual, out int v, int mide);

    public static string Titulo(IntPtr h) { var t = new StringBuilder(512); GetWindowText(h, t, 512); return t.ToString(); }
    public static string Clase(IntPtr h) { var t = new StringBuilder(256); GetClassName(h, t, 256); return t.ToString(); }
    public static int De(IntPtr h) { uint p; GetWindowThreadProcessId(h, out p); return (int)p; }
    /// <summary>Lo que se ve de esa ventana, sin la sombra.</summary>
    public static Rectangle Marco(IntPtr h) { Caja c; if (DwmGetWindowAttribute(h, 9, out c, Marshal.SizeOf(typeof(Caja))) != 0 || c.R <= c.L) GetWindowRect(h, out c); return Rectangle.FromLTRB(c.L, c.T, c.R, c.B); }
    /// <summary>Un programa abierto como administrador no deja que otro que no lo es vea lo que se hace en él.</summary>
    public static bool NoDeja(int pid) { var p = OpenProcess(0x1000, false, pid); if (p == IntPtr.Zero) return true; IntPtr t; var si = OpenProcessToken(p, 8, out t); if (si) CloseHandle(t); CloseHandle(p); return !si; }
    /// <summary>De quién es de verdad: las aplicaciones de la Tienda van metidas en una ventana que es de Windows.</summary>
    public static int Dueno(IntPtr h) { var d = FindWindowEx(h, IntPtr.Zero, "Windows.UI.Core.CoreWindow", null); return De(d == IntPtr.Zero ? h : d); }
    /// <summary>El nombre de su archivo, sin «.exe». Vacío si no se deja mirar.</summary>
    public static string Exe(int pid) { try { using (var p = Process.GetProcessById(pid)) return p.ProcessName; } catch { return ""; } }
    /// <summary>La casilla de Windows que tiene el cursor. Es rápido de mirar, pero hay programas que dibujan las suyas y dan siempre la misma.</summary>
    public static IntPtr Foco() { var h = new Hilo { Mide = Marshal.SizeOf(typeof(Hilo)) }; return GetGUIThreadInfo(0, ref h) ? h.Foco : IntPtr.Zero; }
    public static bool Baja(int tecla) { return (GetAsyncKeyState(tecla) & 0x8000) != 0; }
    public static List<IntPtr> Todas(bool guardadas = false) { var l = new List<IntPtr>(); EnumWindows((h, x) => { if (IsWindowVisible(h) && (guardadas || !IsIconic(h)) && !Escondida(h)) l.Add(h); return true; }, IntPtr.Zero); return l; }
    public static bool Escondida(IntPtr h) { int v; return DwmGetWindowAttribute(h, 14, out v, 4) == 0 && v != 0; }
  }

  /// <summary>Una cosa de la pantalla, con el nombre que le daría un lector de pantalla.</summary>
  class Cosa { public string Rol = "", Nombre = "", Quien = "", Id = ""; public Rectangle Caja; public bool Clave; public AutomationElement E; }

  static class Mira {
    static readonly Dictionary<ControlType, string> ROL = new Dictionary<ControlType, string> {
      { ControlType.Button, "button" }, { ControlType.SplitButton, "button" }, { ControlType.CheckBox, "checkbox" }, { ControlType.RadioButton, "radio" }, { ControlType.ComboBox, "combobox" }, { ControlType.Edit, "textbox" }, { ControlType.Document, "textbox" },
      { ControlType.Hyperlink, "link" }, { ControlType.ListItem, "option" }, { ControlType.MenuItem, "menuitem" }, { ControlType.TabItem, "tab" }, { ControlType.TreeItem, "treeitem" }, { ControlType.DataItem, "gridcell" }, { ControlType.HeaderItem, "columnheader" },
      { ControlType.Slider, "slider" }, { ControlType.Spinner, "spinbutton" }, { ControlType.Text, "text" }, { ControlType.Image, "img" }, { ControlType.List, "list" }, { ControlType.Tree, "tree" }, { ControlType.Table, "table" }, { ControlType.DataGrid, "grid" }, { ControlType.Menu, "menu" },
      { ControlType.MenuBar, "menubar" }, { ControlType.ToolBar, "toolbar" }, { ControlType.StatusBar, "status" }, { ControlType.Tab, "tablist" }, { ControlType.Group, "group" }, { ControlType.Window, "dialog" }, { ControlType.ProgressBar, "progressbar" }, { ControlType.ToolTip, "tooltip" }, { ControlType.Header, "row" } };
    public static readonly HashSet<string> TOCABLE = new HashSet<string> { "button", "checkbox", "radio", "combobox", "textbox", "link", "option", "menuitem", "tab", "treeitem", "gridcell", "columnheader", "slider", "spinbutton" };
    public static string Rol(ControlType t) { string r; return t != null && ROL.TryGetValue(t, out r) ? r : ""; }
    /// <summary>Lo mismo, pero una página que solo se lee no es una casilla.</summary>
    public static string Rol(AutomationElement e) { var t = e.Current.ControlType; if (t != ControlType.Document) return Rol(t); try { object p; if (e.TryGetCurrentPattern(ValuePattern.Pattern, out p) && ((ValuePattern)p).Current.IsReadOnly) return ""; } catch { } return "textbox"; }
    /// <summary>«&amp;Guardar\tCtrl+S» es «Guardar».</summary>
    public static string Limpio(string t) { if (string.IsNullOrEmpty(t)) return ""; var i = t.IndexOf('\t'); if (i > 0) t = t.Substring(0, i); t = Regex.Replace(t, @"&(?=\w)", ""); return Regex.Replace(t, @"\s+", " ").Trim(); }
    public static string Corta(string t, int n) { return t.Length > n ? t.Substring(0, n) + "…" : t; }
    public static Rectangle Caja(AutomationElement e) { try { var r = e.Current.BoundingRectangle; return r.IsEmpty || double.IsInfinity(r.Width) ? Rectangle.Empty : new Rectangle((int)r.X, (int)r.Y, (int)r.Width, (int)r.Height); } catch { return Rectangle.Empty; } }
    public static string Quien(AutomationElement e) { try { return string.Join(".", e.GetRuntimeId()); } catch { return ""; } }
    public static Cosa Dice(AutomationElement e) {
      var c = new Cosa { E = e }; var a = e.Current;
      c.Rol = Rol(e); c.Nombre = Limpio(a.Name); c.Id = a.AutomationId ?? ""; c.Clave = a.IsPassword; c.Caja = Caja(e); c.Quien = Quien(e);
      if (c.Nombre == "" && a.LabeledBy != null) try { c.Nombre = Limpio(a.LabeledBy.Current.Name); } catch { }
      if (c.Nombre == "") c.Nombre = Limpio(a.HelpText);
      if (c.Rol == "textbox" && c.Nombre.Length > 80) c.Nombre = ""; // hay programas que ponen de nombre lo que hay escrito dentro
      return c;
    }
    /// <summary>Lo que se está señalando. Si es la letra o el dibujo de un botón, el botón.</summary>
    public static Cosa En(int x, int y) {
      AutomationElement e; try { e = AutomationElement.FromPoint(new System.Windows.Point(x, y)); } catch { return null; }
      if (e == null) return null; var sube = TreeWalker.ControlViewWalker; var v = e; Cosa suelta = null;
      for (var i = 0; v != null && i < 7; i++) {
        try { var r = Rol(v); if (TOCABLE.Contains(r)) return Dice(v); if (suelta == null && Limpio(v.Current.Name) != "" && r != "dialog" && r != "") suelta = Dice(v); if (r == "dialog") break; v = sube.GetParent(v); } catch { break; }
      }
      if (suelta != null) { suelta.Rol = ""; return suelta; }
      try { var c = Dice(e); c.Rol = ""; if (c.Caja.Width > 700 || c.Caja.Height > 500 || c.Nombre.Length > 80) { c.Nombre = ""; c.Caja = new Rectangle(x - 22, y - 22, 44, 44); } return c; } catch { return null; }
    }
    public static string Valor(AutomationElement e) {
      object p; try { if (e.TryGetCurrentPattern(ValuePattern.Pattern, out p)) return ((ValuePattern)p).Current.Value ?? ""; } catch { }
      try { if (e.TryGetCurrentPattern(TextPattern.Pattern, out p)) return ((TextPattern)p).DocumentRange.GetText(20000) ?? ""; } catch { }
      try { if (e.TryGetCurrentPattern(RangeValuePattern.Pattern, out p)) return ((RangeValuePattern)p).Current.Value.ToString("0.###"); } catch { }
      return null;
    }
    static readonly ConcurrentDictionary<int, string> programas = new ConcurrentDictionary<int, string>();
    /// <summary>Cómo se llama ese programa: «Bloc de notas», y no «notepad.exe».</summary>
    public static string Programa(IntPtr h) {
      return programas.GetOrAdd(Win.De(h), pid => { try { using (var p = Process.GetProcessById(pid)) { var d = ""; try { d = p.MainModule.FileVersionInfo.FileDescription; } catch { } if (p.ProcessName == "ApplicationFrameHost") return ""; return string.IsNullOrWhiteSpace(d) ? p.ProcessName : d.Trim(); } } catch { return ""; } });
    }
    /// <summary>Los cuadros y menús que se abren encima cuentan como la ventana de la que salen.</summary>
    public static IntPtr Principal(IntPtr h) { for (var i = 0; i < 8; i++) { var d = Win.GetWindow(h, 4); if (d == IntPtr.Zero || !Win.IsWindowVisible(d)) break; h = d; } return h; }
  }

  class Foto : IDisposable {
    public Bitmap Todo; public Rectangle Donde;
    public static long Ahora() { return (long)(DateTime.UtcNow - new DateTime(1970, 1, 1)).TotalMilliseconds; }
    public static Foto De(Rectangle s) { var b = new Bitmap(s.Width, s.Height, PixelFormat.Format24bppRgb); using (var g = Graphics.FromImage(b)) g.CopyFromScreen(s.Location, Point.Empty, s.Size, CopyPixelOperation.SourceCopy); return new Foto { Todo = b, Donde = s }; }
    /// <summary>La pantalla entera en la que está ese punto.</summary>
    public static Foto En(Point p) { return De(Screen.FromPoint(p).Bounds); }
    public Bitmap Trozo(Rectangle r) { return Todo.Clone(new Rectangle(r.X - Donde.X, r.Y - Donde.Y, r.Width, r.Height), PixelFormat.Format24bppRgb); }
    /// <summary>Si ese trozo de pantalla se ve distinto en la otra foto: más de uno de cada mil puntos.</summary>
    public bool Cambia(Foto otra, Rectangle r) {
      if (otra.Donde != Donde) return true; long mal = 0, total = 0; using (var a = Trozo(r)) using (var b = otra.Trozo(r)) {
        var q = new Rectangle(0, 0, a.Width, a.Height); var x = a.LockBits(q, ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb); var y = b.LockBits(q, ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
        try { var u = new byte[x.Stride]; var v = new byte[y.Stride]; for (var f = 0; f < a.Height; f += 2) { Marshal.Copy(IntPtr.Add(x.Scan0, f * x.Stride), u, 0, u.Length); Marshal.Copy(IntPtr.Add(y.Scan0, f * y.Stride), v, 0, v.Length); for (var c = 0; c + 2 < a.Width * 3; c += 6) { total++; if (Math.Abs(u[c] - v[c]) + Math.Abs(u[c + 1] - v[c + 1]) + Math.Abs(u[c + 2] - v[c + 2]) > 45) mal++; } } }
        finally { a.UnlockBits(x); b.UnlockBits(y); }
      } return mal * 1000 > total;
    }
    public void Dispose() { Todo.Dispose(); }
    static readonly ImageCodecInfo jpeg = ImageCodecInfo.GetImageEncoders().First(x => x.MimeType == "image/jpeg");
    /// <summary>La guarda en JPEG. Las de una pantalla enorme, algo más pequeñas, que si no la guía no hay quien la mande.</summary>
    public static int[] Guarda(Bitmap b, string a) {
      var k = Math.Min(1.0, 2400.0 / b.Width); var suya = b; if (k < 1) { suya = new Bitmap(2400, (int)(b.Height * k), PixelFormat.Format24bppRgb); using (var g = Graphics.FromImage(suya)) { g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; g.PixelOffsetMode = System.Drawing.Drawing2D.PixelOffsetMode.HighQuality; g.DrawImage(b, 0, 0, suya.Width, suya.Height); } }
      using (var p = new EncoderParameters(1)) { p.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, 90L); suya.Save(a, jpeg, p); } var m = new[] { suya.Width, suya.Height }; if (suya != b) suya.Dispose(); return m;
    }
  }

  /// <summary>Lo que hay justo al bajar el ratón: qué se señala y dónde está lo que ya se ha usado. Un momento después puede que ya no esté.</summary>
  class Ojeada { public Cosa Cosa; public readonly Dictionary<string, Rectangle> Cajas = new Dictionary<string, Rectangle>(); public readonly ManualResetEventSlim Lista = new ManualResetEventSlim(); }

  /// <summary>Apunta lo que se hace en cualquier programa, con una foto de justo antes de cada cosa. Las letras que se pulsan no se apuntan: se mira qué ha quedado puesto en la casilla, y en las de contraseña ni eso.</summary>
  class Grabadora : NativeWindow {
    readonly Action<object> cuenta; readonly string carpeta; readonly HashSet<int> ajenos; int n; public volatile bool Pausado; public IntPtr UltimaVentana;
    readonly BlockingCollection<Action> cola = new BlockingCollection<Action>(); // de una en una, en el orden en que pasan
    readonly Dictionary<string, AutomationElement> vistos = new Dictionary<string, AutomationElement>(); IntPtr suya; // lo que se ha usado ya en esta ventana
    long ultimoClic; Point donde, desde; string ultimoQuien = ""; bool arrastra; Cosa cogida;
    AutomationElement caja; string cajaQuien = "", antes, visto, puesto, leido; readonly System.Threading.Timer para, ojea, reposa; volatile bool escribiendo, ojeando; long cada = 40; readonly AutomationFocusChangedEventHandler alFoco;
    bool deEl, otraCosa, winBaja, winSola; long tabulado; // si la casilla la ha elegido la persona, y si después ha pulsado otra cosa que pueda cambiarla

    public Grabadora(Action<object> cuenta, string carpeta, IEnumerable<int> ajenos, Action lista) {
      this.cuenta = cuenta; this.carpeta = carpeta; this.ajenos = new HashSet<int>(ajenos) { Process.GetCurrentProcess().Id };
      CreateHandle(new CreateParams { Caption = "Testarudo oye", Parent = new IntPtr(-3) });
      var l = new[] { new Win.Aparato { Pagina = 1, Uso = 2, Banderas = 0x100, Ventana = Handle }, new Win.Aparato { Pagina = 1, Uso = 6, Banderas = 0x100, Ventana = Handle } };
      if (!Win.RegisterRawInputDevices(l, 2, (uint)Marshal.SizeOf(typeof(Win.Aparato)))) throw new Exception("raw " + Marshal.GetLastWin32Error());
      var t = new Thread(() => { Win.SetThreadDpiAwarenessContext(new IntPtr(-4)); foreach (var f in cola.GetConsumingEnumerable()) try { f(); } catch (Exception e) { cuenta(new { que = "aviso", dice = e.Message }); } }) { IsBackground = true }; t.SetApartmentState(ApartmentState.MTA); t.Start();
      para = Reloj(Lee); ojea = Reloj(Repasa); reposa = Reloj(() => { if (!escribiendo && caja != null && Largo(antes)) antes = Suyo(caja); });
      alFoco = (s, e) => { if (Pausado) return; var x = s as AutomationElement; if (x != null) cola.Add(() => { if (TOMA.Contains(Mira.Rol(x)) && !ajenos_(x)) { var q = Mira.Quien(x); if (q != cajaQuien) { Suelta(); Coge(x, q); } if (Foto.Ahora() - tabulado < 1500) deEl = true; } }); };
      cola.Add(() => { try { Win.Punto p; Win.GetCursorPos(out p); Mira.En(p.X, p.Y); Automation.AddAutomationFocusChangedEventHandler(alFoco); } finally { lista(); } }); // la primera vez tarda: que no le toque al primer clic
    }
    bool ajenos_(AutomationElement e) { try { return ajenos.Contains(e.Current.ProcessId); } catch { return true; } }
    System.Threading.Timer Reloj(Action f) { return new System.Threading.Timer(_ => cola.Add(f), null, Timeout.Infinite, Timeout.Infinite); }

    protected override void WndProc(ref Message m) {
      if (m.Msg == 0xFF) try { Oye(m.LParam); } catch (Exception e) { cuenta(new { que = "aviso", dice = e.Message }); }
      base.WndProc(ref m);
    }
    void Oye(IntPtr h) {
      uint mide = 0, cab = (uint)Marshal.SizeOf(typeof(Win.Cabeza)); Win.GetRawInputData(h, 0x10000003, IntPtr.Zero, ref mide, cab); if (mide == 0) return;
      var sitio = Marshal.AllocHGlobal((int)mide);
      try {
        if (Win.GetRawInputData(h, 0x10000003, sitio, ref mide, cab) != mide) return;
        var c = (Win.Cabeza)Marshal.PtrToStructure(sitio, typeof(Win.Cabeza)); var dentro = IntPtr.Add(sitio, (int)cab);
        if (c.Tipo == 0) { var r = (Win.Raton)Marshal.PtrToStructure(dentro, typeof(Win.Raton)); if (r.Botones != 0) Pulsa(r.Botones); }
        else if (c.Tipo == 1) { var t = (Win.Teclado)Marshal.PtrToStructure(dentro, typeof(Win.Teclado)); if ((t.Banderas & 1) == 0) Tecla(t.Tecla); else if (t.Tecla == 91 || t.Tecla == 92) { winBaja = false; if (winSola && !Pausado) Atajo("Win", Win.GetForegroundWindow(), false); winSola = false; } }
      } finally { Marshal.FreeHGlobal(sitio); }
    }
    Ojeada Ojea(Func<Cosa> que) {
      var v = new Ojeada(); KeyValuePair<string, AutomationElement>[] l; lock (vistos) l = vistos.ToArray();
      ThreadPool.QueueUserWorkItem(_ => { Win.SetThreadDpiAwarenessContext(new IntPtr(-4)); try { v.Cosa = que(); } catch { } foreach (var x in l) v.Cajas[x.Key] = Mira.Caja(x.Value); v.Lista.Set(); });
      return v;
    }
    static readonly HashSet<string> APARTE = new HashSet<string> { "Shell_TrayWnd", "Shell_SecondaryTrayWnd", "Progman", "WorkerW", "TopLevelWindowForOverflowXamlIsland", "Windows.UI.Core.CoreWindow", "XamlExplorerHostIslandWindow" };
    static readonly HashSet<string> TOMA = new HashSet<string> { "textbox", "combobox", "spinbutton" }, DOS_VECES = new HashSet<string> { "button", "menuitem", "checkbox", "radio", "tab", "link", "spinbutton", "slider" };
    void Pulsa(ushort b) {
      Win.Punto p; Win.GetCursorPos(out p); var pt = new Point(p.X, p.Y); bool izq = (b & 1) != 0, der = (b & 4) != 0;
      if (izq || der) {
        var raiz = Win.GetAncestor(Win.WindowFromPoint(p), 2); if (Pausado || ajenos.Contains(Win.De(raiz))) { arrastra = false; return; }
        var t = Foto.Ahora(); var delante = Win.GetForegroundWindow(); var v = Ojea(() => Mira.En(p.X, p.Y)); var f = Foto.En(pt);
        var doble = izq && t - ultimoClic < Win.GetDoubleClickTime() && Math.Abs(pt.X - donde.X) < 5 && Math.Abs(pt.Y - donde.Y) < 5; ultimoClic = izq ? t : 0; donde = pt; if (izq) { arrastra = true; desde = pt; }
        cola.Add(() => { using (f) { Suelta(); v.Lista.Wait(4000); if (izq) cogida = v.Cosa; Apunta(der ? "menu" : "pulsa", v, raiz, delante, f, t, pt, doble); } });
      } else if ((b & 2) != 0 && arrastra) {
        arrastra = false; if (Pausado) return; var de = desde; var lejos = Math.Abs(pt.X - desde.X) + Math.Abs(pt.Y - desde.Y) > 14; if (lejos) ultimoClic = 0;
        cola.Add(() => { if (cogida != null && (lejos || cogida.Rol == "textbox" || cogida.Rol == "slider")) { Thread.Sleep(120); Arrastra(pt, lejos); } });
      }
    }
    /// <summary>Al soltar el ratón: puede ser que se haya marcado un texto, o que algo haya cambiado de sitio.</summary>
    void Arrastra(Point a, bool lejos) {
      var c = cogida;
      if (c.Rol == "textbox") { object p; var s = ""; try { if (!c.Clave && c.E.TryGetCurrentPattern(TextPattern.Pattern, out p)) { var l = ((TextPattern)p).GetSelection(); if (l.Length > 0) s = l[0].GetText(300).Trim(); } } catch { } if (s != "") cuenta(new { que = "corrige", accion = "selecciona", en = En(c), quien = c.Quien, texto = s, t = Foto.Ahora() }); return; }
      if (c.Rol == "slider" || c.Rol == "spinbutton") { var v = Mira.Valor(c.E); if (v != null) cuenta(new { que = "corrige", accion = "escribe", hasta = true, quien = c.Quien, texto = v, t = Foto.Ahora() }); return; }
      if (!lejos) return; var otra = Mira.En(a.X, a.Y); if (otra == null || otra.Quien == c.Quien || (c.Rol == "" && c.Nombre == "")) return;
      cuenta(new { que = "corrige", accion = "arrastra", quien = c.Quien, a = En(otra), t = Foto.Ahora() });
    }
    public static string En(Cosa c) { return c == null ? "\"\"" : (c.Rol == "" || c.Rol == "text" || c.Rol == "img" ? "" : c.Rol + " ") + "\"" + Mira.Corta(c.Nombre, 100).Replace("\"", "'") + "\""; }

    /// <summary>Qué trozo de la pantalla sale en la foto: la ventana y lo que se le haya abierto encima. Lo demás no se enseña, que puede ser de otra cosa.</summary>
    static Rectangle Recorte(IntPtr raiz, IntPtr delante, Rectangle pantalla, Point p, out IntPtr h) {
      h = Mira.Principal(raiz); var r = Win.Marco(raiz);
      if (h != raiz) r = Rectangle.Union(r, Win.Marco(h));
      else if (APARTE.Contains(Win.Clase(raiz))) { if (r.Width * (long)r.Height > pantalla.Width * (long)pantalla.Height * 0.8 || r.Height < 120) r = new Rectangle(p.X - 480, p.Y - 300, 960, 600); } // la barra de tareas o el escritorio: solo lo de alrededor
      else if (raiz != delante && delante != IntPtr.Zero && Win.De(delante) == Win.De(raiz) && r.Width * (long)r.Height < 400000) { h = Mira.Principal(delante); r = Rectangle.Union(r, Win.Marco(h)); } // un menú
      r.Intersect(pantalla); return r.Width < 40 || r.Height < 30 ? pantalla : r;
    }
    static double Por(double v, double de) { return Math.Round(v / de * 10000) / 100; }
    static double[] Dentro(Rectangle c, Rectangle r) { if (c.IsEmpty) return null; var v = Rectangle.Intersect(c, r); return v.Width < 2 || v.Height < 2 ? null : new[] { Por(v.X - r.X, r.Width), Por(v.Y - r.Y, r.Height), Por(v.Width, r.Width), Por(v.Height, r.Height) }; }
    /// <summary>Cómo estaba la pantalla: la foto, qué se señala y dónde está lo que ya se había usado.</summary>
    object Momento(Foto f, Rectangle r, IntPtr h, Cosa c, Dictionary<string, Rectangle> donde, Point? p, long t) {
      var cajas = new Dictionary<string, object>(); if (h == suya && donde != null) foreach (var v in donde) { var k = Dentro(v.Value, r); if (k != null) cajas[v.Key] = k; }
      lock (vistos) { if (h != suya || vistos.Count > 25) { vistos.Clear(); suya = h; } if (c != null && c.Quien != "" && c.E != null) vistos[c.Quien] = c.E; }
      var a = Path.Combine(carpeta, (++n) + ".jpg"); int[] mide; using (var b = f.Trozo(r)) mide = Foto.Guarda(b, a); UltimaVentana = h;
      return new { t, ventana = h.ToInt64(), titulo = Win.Titulo(h), programa = Mira.Programa(h), foto = a, mide, cajas, caja = c == null ? null : Dentro(c.Caja, r), punto = p == null ? null : new[] { Por(p.Value.X - r.X, r.Width), Por(p.Value.Y - r.Y, r.Height) } };
    }
    static Rectangle Dedo(Point p) { return new Rectangle(p.X - 22, p.Y - 22, 44, 44); }
    void Apunta(string accion, Ojeada v, IntPtr raiz, IntPtr delante, Foto f, long t, Point p, bool doble) {
      IntPtr h; var r = Recorte(raiz, delante, f.Donde, p, out h); var c = v.Cosa ?? new Cosa { Caja = Dedo(p) };
      if (c.Caja.IsEmpty || (c.Caja.Width > r.Width * 0.9 && c.Caja.Height > r.Height * 0.6 && c.Rol != "textbox")) c.Caja = Dedo(p);
      if (c.Rol == "" && accion == "pulsa" && !doble) { // no es un botón ni nada parecido: solo cuenta si al pulsarlo pasa algo
        if (Mira.Principal(delante) != h) return; Thread.Sleep(300); using (var g = Foto.En(p)) if (!f.Cambia(g, r)) return;
      }
      var quien = c.Quien != "" ? c.Quien : p.X / 30 + "," + p.Y / 30; if (doble && quien == ultimoQuien && !DOS_VECES.Contains(c.Rol)) accion = "doble"; ultimoQuien = quien;
      cuenta(new { que = "paso", accion, en = En(c), quien, sel = c.Id, clave = c.Clave, momento = Momento(f, r, h, c, v.Cajas, p, t) });
      if (TOMA.Contains(c.Rol)) { if (otraCosa && c.Quien == cajaQuien) antes = Suyo(c.E); Coge(c.E, c.Quien); deEl = true; otraCosa = false; } else otraCosa = true;
    }

    // Lo que se escribe
    static bool Largo(string t) { return t != null && (t.Length > 60 || t.IndexOf('\n') >= 0 || t.IndexOf('\r') >= 0); }
    static string Suyo(AutomationElement e) { try { return e.Current.IsPassword ? "" : Mira.Valor(e); } catch { return null; } }
    void Coge(AutomationElement e, string quien) { if (e == null || quien == cajaQuien) return; caja = e; cajaQuien = quien; antes = Suyo(e); visto = puesto = null; deEl = otraCosa = false; }
    /// <summary>Mientras se escribe, cómo va quedando: hay programas que vacían la casilla en cuanto se da a Intro.</summary>
    void Repasa() { ojeando = false; if (!escribiendo || caja == null) return; var r = Stopwatch.StartNew(); visto = Suyo(caja); cada = Math.Max(40, Math.Min(2000, r.ElapsedMilliseconds * 10)); }
    void Suelta() {
      if (!escribiendo) { // el teclado táctil, el dictado o pegar con el ratón no tocan ninguna tecla: se nota en que ha cambiado lo que pone
        if (caja == null || !deEl || otraCosa) return; var a = Suyo(caja); if (a == null || a == (antes ?? "")) return; escribiendo = true;
      }
      para.Change(Timeout.Infinite, Timeout.Infinite); Lee(); if (Largo(antes) || Largo(visto)) { antes = Suyo(caja) ?? antes; reposa.Change(600, 1500); } else antes = leido ?? antes; puesto = null;
    }
    void Lee() {
      if (!escribiendo) return; escribiendo = false; var e = caja; var quien = cajaQuien; if (e == null) return;
      Cosa c; try { c = Mira.Dice(e); } catch { c = new Cosa(); }
      var ahora = Suyo(e); if (string.IsNullOrEmpty(ahora) && !string.IsNullOrEmpty(visto)) ahora = visto; leido = ahora; // se ha vaciado sola al mandarlo
      var texto = c.Clave ? "" : ahora == null ? null : Largo(antes) || Largo(ahora) ? Nuevo(antes ?? "", ahora) : ahora; if (texto != null && texto == puesto && !c.Clave) return; puesto = texto;
      var raiz = Win.GetForegroundWindow(); if (ajenos.Contains(Win.De(raiz))) return; var k = c.Caja.IsEmpty ? Win.Marco(raiz) : c.Caja; var p = new Point(k.X + k.Width / 2, k.Y + k.Height / 2); IntPtr h; var v = Ojea(() => c); v.Lista.Wait(2000);
      using (var f = Foto.En(p)) { var r = Recorte(raiz, raiz, f.Donde, p, out h); cuenta(new { que = "paso", accion = "escribe", en = En(c), quien, sel = c.Id, clave = c.Clave, texto, momento = Momento(f, r, h, c, v.Cajas, null, Foto.Ahora()) }); } ultimoQuien = quien;
    }
    /// <summary>Lo que se ha añadido a un texto largo.</summary>
    static string Nuevo(string a, string b) { int i = 0, j = 0, m = Math.Min(a.Length, b.Length); while (i < m && a[i] == b[i]) i++; while (j < m - i && a[a.Length - 1 - j] == b[b.Length - 1 - j]) j++; return b.Substring(i, b.Length - i - j).Trim(); }
    void Tecla(int k) {
      if (k == 91 || k == 92) { if (!winBaja) winBaja = winSola = true; return; } winSola = false;
      if (Pausado || k == 255 || (k >= 16 && k <= 18) || (k >= 160 && k <= 165) || k == 20 || k == 144) return; var h = Win.GetForegroundWindow(); if (ajenos.Contains(Win.De(h))) return;
      bool ctrl = Win.Baja(17), alt = Win.Baja(18), win = Win.Baja(91) || Win.Baja(92), junto = win || (ctrl != alt); // Ctrl y Alt a la vez es la tecla Alt Gr, que sirve para escribir @ o €
      if (junto && k == 9) return; // cambiar de ventana no es un paso: se ve en la foto siguiente
      var mueve = k == 9 || (k >= 33 && k <= 40); if ((junto && !mueve && k != 8 && k != 46) || k == 13 || k == 27 || (k >= 112 && k <= 135)) {
        var n = Teclas.Nombre(k); if (n != null) Atajo((junto ? (ctrl ? "Control+" : "") + (alt ? "Alt+" : "") + (win ? "Win+" : "") + (Win.Baja(16) ? "Shift+" : "") : "") + n, h, junto && !alt && !win && "VXZY".IndexOf((char)k) >= 0); return;
      }
      if (mueve) { if (k == 9) tabulado = Foto.Ahora(); cola.Add(Suelta); return; }
      Escribe();
    }
    /// <summary>Una tecla que hace algo por sí sola: Intro, F5, Ctrl+S. Las de pegar, cortar y deshacer, dentro de una casilla, son otra manera de escribir.</summary>
    void Atajo(string texto, IntPtr h, bool cambia) {
      if (ajenos.Contains(Win.De(h))) return; var t = Foto.Ahora(); var v = Ojea(() => Mira.Dice(AutomationElement.FocusedElement)); var p = Centro(h); var f = Foto.En(p);
      cola.Add(() => { using (f) {
        v.Lista.Wait(3000); var c = v.Cosa; if (cambia && c != null && TOMA.Contains(c.Rol)) { Escribe(); return; }
        Suelta(); IntPtr q; var r = Recorte(h, h, f.Donde, p, out q); cuenta(new { que = "paso", accion = "tecla", texto, en = En(c), quien = c == null ? "" : c.Quien, momento = Momento(f, r, q, c, v.Cajas, null, t) }); otraCosa = true;
      } });
    }
    void Escribe() {
      if (!escribiendo) { escribiendo = true; reposa.Change(Timeout.Infinite, Timeout.Infinite); cola.Add(() => { try { var e = AutomationElement.FocusedElement; if (e != null) Coge(e, Mira.Quien(e)); } catch { } }); }
      para.Change(700, Timeout.Infinite); if (!ojeando) { ojeando = true; ojea.Change(cada, Timeout.Infinite); }
    }
    static Point Centro(IntPtr h) { var r = Win.Marco(h); return new Point(r.X + r.Width / 2, r.Y + r.Height / 2); }
    /// <summary>Se acabó: lo que quede por leer y cómo ha quedado todo.</summary>
    public void Fin(Action<object> listo) {
      Pausado = true; cola.Add(() => {
        Suelta(); Thread.Sleep(150); var h = Win.IsWindow(UltimaVentana) && Win.IsWindowVisible(UltimaVentana) ? UltimaVentana : Mira.Principal(Win.GetForegroundWindow()); object m = null;
        try { if (h != IntPtr.Zero && !Win.IsIconic(h) && !ajenos.Contains(Win.De(h))) using (var f = Foto.En(Centro(h))) { var r = Win.Marco(h); foreach (var x in Win.Todas()) if (x != h && Mira.Principal(x) == h) r = Rectangle.Union(r, Win.Marco(x)); r.Intersect(f.Donde); if (r.Width > 40 && r.Height > 30) m = Momento(f, r, h, null, null, null, Foto.Ahora()); } } catch (Exception e) { cuenta(new { que = "aviso", dice = e.Message }); }
        try { Automation.RemoveAutomationFocusChangedEventHandler(alFoco); } catch { } listo(m);
      });
    }
  }

  static class Teclas {
    static readonly Dictionary<int, string> TODAS = new Dictionary<int, string> { { 13, "Enter" }, { 27, "Escape" }, { 46, "Delete" }, { 8, "Backspace" }, { 9, "Tab" }, { 32, "Space" }, { 33, "PageUp" }, { 34, "PageDown" }, { 35, "End" }, { 36, "Home" }, { 37, "ArrowLeft" }, { 38, "ArrowUp" }, { 39, "ArrowRight" }, { 40, "ArrowDown" }, { 44, "PrintScreen" }, { 187, "+" }, { 189, "-" }, { 188, "," }, { 190, "." } };
    static readonly HashSet<int> DE_FUERA = new HashSet<int> { 33, 34, 35, 36, 37, 38, 39, 40, 44, 46, 91 };
    public static string Nombre(int k) { string s; if (TODAS.TryGetValue(k, out s)) return s; if (k >= 112 && k <= 135) return "F" + (k - 111); if ((k >= 65 && k <= 90) || (k >= 48 && k <= 57)) return ((char)k).ToString(); return null; }
    static int Cual(string n) { if (n == "Control") return 17; if (n == "Alt") return 18; if (n == "Shift") return 16; if (n == "Win") return 91; foreach (var x in TODAS) if (string.Equals(x.Value, n, StringComparison.OrdinalIgnoreCase)) return x.Key; if (Regex.IsMatch(n, @"^F\d+$")) return 111 + int.Parse(n.Substring(1)); if (n.Length == 1) return char.ToUpperInvariant(n[0]); throw new Exception("No conozco la tecla «" + n + "»"); }
    static Win.Mete Una(ushort tecla, ushort letra, uint como) { var m = new Win.Mete { Tipo = 1 }; m.Lo.Tecla = new Win.MeteTecla { Tecla = tecla, Codigo = letra, Banderas = como }; return m; }
    static void Manda(params Win.Mete[] l) { if (Win.SendInput((uint)l.Length, l, Marshal.SizeOf(typeof(Win.Mete))) != l.Length) throw new Exception("Windows no me deja usar el teclado aquí"); }
    /// <summary>«Control+S»: baja todas, y las suelta al revés.</summary>
    public static void Pulsa(string combinacion) {
      var l = combinacion.Length > 1 ? Regex.Split(combinacion, @"(?<=.)\+(?=.)") : new[] { combinacion }; var v = l.Select(Cual).ToArray();
      Manda(v.Select(k => Una((ushort)k, 0, DE_FUERA.Contains(k) ? 1u : 0u)).Concat(v.Reverse().Select(k => Una((ushort)k, 0, 2u | (DE_FUERA.Contains(k) ? 1u : 0u)))).ToArray());
    }
    /// <summary>«vigila» mira antes de cada letra que todo siga igual, y a fondo cada pocas y antes de cada Intro.</summary>
    public static void Escribe(string t, int cada, Action<bool> vigila = null) { var n = 0; foreach (var c in t.Replace("\r\n", "\n")) { if (char.IsControl(c) && c != '\n' && c != '\t') continue; /* una letra 22 es Control+V */ if (vigila != null) vigila(n++ % 12 == 0 || c == '\n' || c == '\t'); if (c == '\n') Pulsa("Enter"); else if (c == '\t') Pulsa("Tab"); else Manda(Una(0, c, 4), Una(0, c, 6)); if (cada > 0) Thread.Sleep(cada); } }
    /// <summary>Lo mismo, tecla a tecla, como en un teclado de verdad.</summary>
    public static void Teclea(string t, int cada, Action<bool> vigila = null) {
      var n = 0; foreach (var c in t) { if (char.IsControl(c) && c != '\n' && c != '\t') continue; if (vigila != null) vigila(n++ % 12 == 0 || c == '\n' || c == '\t'); var v = Win.VkKeyScan(c); if (v == -1) Escribe(c.ToString(), 0); else { var l = new List<ushort>(); if ((v & 0x100) != 0) l.Add(16); if ((v & 0x200) != 0) l.Add(17); if ((v & 0x400) != 0) l.Add(18); l.Add((ushort)(v & 255)); Manda(l.Select(k => Una(k, 0, 0)).Concat(Enumerable.Reverse(l).Select(k => Una(k, 0, 2))).ToArray()); } if (cada > 0) Thread.Sleep(cada); }
    }
    static Win.Mete Boton(uint como) { var m = new Win.Mete { Tipo = 0 }; m.Lo.Raton = new Win.MeteRaton { Banderas = como }; return m; }
    public static void Rueda(Point p, int cuanto) { Win.SetCursorPos(p.X, p.Y); Thread.Sleep(40); var m = new Win.Mete { Tipo = 0 }; m.Lo.Raton = new Win.MeteRaton { Banderas = 0x800, Datos = cuanto * 120 }; Manda(m); }
    public static void Baja() { Manda(Boton(2)); }
    public static void Suelta() { Manda(Boton(4)); }
    public static void Clic(Point p, bool derecho, int veces) { Win.SetCursorPos(p.X, p.Y); Thread.Sleep(60); for (var i = 0; i < veces; i++) { Manda(Boton(derecho ? 8u : 2u)); Thread.Sleep(50); Manda(Boton(derecho ? 16u : 4u)); if (veces > 1) Thread.Sleep(70); } }
  }

  /// <summary>La ventanita de mandos, siempre encima. No sale en las fotos ni le quita el sitio al programa que se está usando.</summary>
  class Mando : Form {
    readonly Action<object> cuenta; readonly ListBox lista = new ListBox(); readonly Label dice = new Label(); readonly Button quita = new Button(), pausa = new Button(), acaba = new Button(); readonly Dictionary<string, string> T;
    protected override CreateParams CreateParams { get { var p = base.CreateParams; p.ExStyle |= 0x08000000 | 8; return p; } }
    protected override bool ShowWithoutActivation { get { return true; } }
    public Mando(Action<object> cuenta, Dictionary<string, string> t) {
      this.cuenta = cuenta; T = t; var g = 1f; using (var x = CreateGraphics()) g = x.DpiX / 96f; Func<int, int> e = v => (int)(v * g);
      Text = "Testarudo"; TopMost = true; FormBorderStyle = FormBorderStyle.FixedToolWindow; StartPosition = FormStartPosition.Manual; ClientSize = new Size(e(330), e(300)); BackColor = Color.White; ForeColor = Color.FromArgb(26, 29, 36); Font = new Font("Segoe UI", 10f); AutoScaleMode = AutoScaleMode.None;
      var a = Screen.PrimaryScreen.WorkingArea; Location = new Point(a.Right - Width - e(16), a.Top + (a.Height - Height) / 2); // abajo salen los avisos de Windows, y taparían el botón de Terminar
      dice.SetBounds(e(14), e(10), e(300), e(44)); dice.Text = T["haz"]; dice.ForeColor = Color.FromArgb(85, 91, 104); Controls.Add(dice);
      lista.SetBounds(e(14), e(58), e(302), e(140)); lista.BorderStyle = BorderStyle.None; lista.IntegralHeight = false; lista.SelectionMode = SelectionMode.None; lista.HorizontalScrollbar = true; Controls.Add(lista);
      Boton(quita, T["quita"], e(14), e(206), e(147), e(36), () => cuenta(new { que = "mando", cual = "quita" })); Boton(pausa, T["pausa"], e(169), e(206), e(147), e(36), () => cuenta(new { que = "mando", cual = "pausa" })); Boton(acaba, T["acaba"], e(14), e(250), e(302), e(40), () => cuenta(new { que = "mando", cual = "acaba" }));
      acaba.BackColor = Color.FromArgb(31, 79, 209); acaba.ForeColor = Color.White; quita.Enabled = false;
      var mira = new System.Windows.Forms.Timer { Interval = 1500, Enabled = true }; mira.Tick += (s, ev) => { var pid = Win.De(Win.GetForegroundWindow()); if (pid != 0) dice.Text = Win.NoDeja(pid) ? T["admin"] : T["haz"]; };
      FormClosing += (s, ev) => { if (ev.CloseReason == CloseReason.UserClosing) { ev.Cancel = true; cuenta(new { que = "mando", cual = "acaba" }); } };
    }
    void Boton(Button b, string t, int x, int y, int w, int h, Action f) { b.Text = t; b.SetBounds(x, y, w, h); b.FlatStyle = FlatStyle.Flat; b.FlatAppearance.BorderSize = 0; b.BackColor = Color.FromArgb(235, 238, 243); b.Click += (s, e) => f(); Controls.Add(b); }
    protected override void OnHandleCreated(EventArgs e) { base.OnHandleCreated(e); Win.SetWindowDisplayAffinity(Handle, 0x11); }
    public void Pinta(object[] l, bool quieta) { lista.BeginUpdate(); lista.Items.Clear(); var i = 0; foreach (var x in l) lista.Items.Add(++i + ". " + x); lista.EndUpdate(); if (l.Length > 0) lista.TopIndex = l.Length - 1; quita.Enabled = l.Length > 0; pausa.Text = quieta ? T["sigue"] : T["pausa"]; Text = quieta ? T["quieta"] : T["grabando"]; }
  }

  public static class Programa {
    static readonly object candado = new object(); static StreamWriter fuera; static readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
    static void Cuenta(object x) { lock (candado) { fuera.WriteLine(json.Serialize(x)); fuera.Flush(); } }
    public static T Da<T>(Dictionary<string, object> d, string k, T si) { object v; return d.TryGetValue(k, out v) && v is T ? (T)v : si; }
    static Dictionary<string, string> Textos(Dictionary<string, object> d) { return Da(d, "textos", new Dictionary<string, object>()).ToDictionary(x => x.Key, x => Convert.ToString(x.Value)); }
    public static void Empieza() {
      Win.SetProcessDpiAwarenessContext(new IntPtr(-4)); Win.SetThreadDpiAwarenessContext(new IntPtr(-4));
      fuera = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false)); var entra = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false));
      Application.EnableVisualStyles(); Mando mando = null; Grabadora g = null; var ancla = new Form { ShowInTaskbar = false, FormBorderStyle = FormBorderStyle.None, Opacity = 0, Size = new Size(1, 1) }; var hilo = ancla.Handle; var oido = new Oido();
      // Uno lee lo que se pide y otro lo hace: así «para» se oye aunque se esté a mitad de un texto largo
      var cola = new BlockingCollection<Dictionary<string, object>>();
      var hace = new Thread(() => {
        Win.SetThreadDpiAwarenessContext(new IntPtr(-4)); // es el que pulsa: con otra escala, las coordenadas no serían las de la pantalla
        foreach (var x in cola.GetConsumingEnumerable()) {
          var d = x; var que = Da(d, "que", "");
          try {
            if (que == "graba") ancla.BeginInvoke((Action)(() => { try { mando = new Mando(Cuenta, Textos(d)); g = new Grabadora(Cuenta, Da(d, "carpeta", Path.GetTempPath()), Da(d, "ajenos", new System.Collections.ArrayList()).Cast<object>().Select(Convert.ToInt32), () => ancla.BeginInvoke((Action)(() => { mando.Show(); Win.ShowWindow(mando.Handle, 4); /* la primera ventana de un programa que se abre escondido sale escondida: la segunda vez ya no */ Cuenta(new { que = "listo" }); }))); } catch (Exception e) { Cuenta(new { que = "roto", dice = e.Message }); } }));
            else if (que == "dichos") ancla.BeginInvoke((Action)(() => { if (mando != null) mando.Pinta(Da(d, "lista", new System.Collections.ArrayList()).ToArray(), Da(d, "pausado", false)); if (g != null) g.Pausado = Da(d, "pausado", false); }));
            else if (que == "acaba") ancla.BeginInvoke((Action)(() => { if (mando != null) mando.Hide(); if (g == null) Cuenta(new { que = "fin" }); else g.Fin(m => Cuenta(new { que = "fin", momento = m })); }));
            else Manos.Haz(que, d, Cuenta);
          } catch (Exception e) { Cuenta(new { que = "mal", dice = e.Message, id = Da(d, "id", 0) }); }
        }
      }) { IsBackground = true }; hace.SetApartmentState(ApartmentState.MTA); hace.Start();
      var lee = new Thread(() => {
        string s; while ((s = entra.ReadLine()) != null) {
          if (s.Trim() == "") continue; Dictionary<string, object> d; try { d = json.Deserialize<Dictionary<string, object>>(s); } catch (Exception e) { Cuenta(new { que = "aviso", dice = e.Message }); continue; }
          if (Da(d, "que", "") == "para") Manos.Parado = true; else cola.Add(d);
        }
        Manos.Parado = true; cola.CompleteAdding(); if (!hace.Join(1500)) Environment.Exit(0); // quien lo abrió se ha cerrado; y si un programa colgado no contesta, no se le espera
        ancla.BeginInvoke((Action)Application.Exit);
      }) { IsBackground = true }; lee.SetApartmentState(ApartmentState.MTA); lee.Start(); Cuenta(new { que = "vivo" }); Application.Run(); GC.KeepAlive(oido);
    }
  }
  /// <summary>Cuenta las teclas que pulsa la persona, sin mirar cuáles son: las que pulsa Testarudo no salen de ningún teclado.</summary>
  class Oido : NativeWindow {
    public static volatile int Suyas;
    public Oido() { CreateHandle(new CreateParams { Caption = "Testarudo teclas", Parent = new IntPtr(-3) }); Win.RegisterRawInputDevices(new[] { new Win.Aparato { Pagina = 1, Uso = 6, Banderas = 0x100, Ventana = Handle } }, 1, (uint)Marshal.SizeOf(typeof(Win.Aparato))); }
    protected override void WndProc(ref Message m) {
      if (m.Msg == 0xFF) try {
          uint mide = 0, cab = (uint)Marshal.SizeOf(typeof(Win.Cabeza)); Win.GetRawInputData(m.LParam, 0x10000003, IntPtr.Zero, ref mide, cab);
          if (mide > 0) { var sitio = Marshal.AllocHGlobal((int)mide); try { if (Win.GetRawInputData(m.LParam, 0x10000003, sitio, ref mide, cab) == mide) { var c = (Win.Cabeza)Marshal.PtrToStructure(sitio, typeof(Win.Cabeza)); var t = (Win.Teclado)Marshal.PtrToStructure(IntPtr.Add(sitio, (int)cab), typeof(Win.Teclado)); if (c.Tipo == 1 && c.Aparato != IntPtr.Zero && (t.Banderas & 1) == 0) Suyas++; } } finally { Marshal.FreeHGlobal(sitio); } }
        } catch (Exception) { }
      base.WndProc(ref m);
    }
  }

  /// <summary>Para usar un programa como lo haría una persona: ver qué hay en su ventana, pulsar, escribir y hacerle fotos.</summary>
  static class Manos {
    static readonly Dictionary<int, AutomationElement> cosas = new Dictionary<int, AutomationElement>(); static CacheRequest trae;
    static readonly AutomationProperty[] QUE = { AutomationElement.NameProperty, AutomationElement.ControlTypeProperty, AutomationElement.BoundingRectangleProperty, AutomationElement.IsPasswordProperty, AutomationElement.IsEnabledProperty, AutomationElement.IsOffscreenProperty, AutomationElement.AutomationIdProperty, AutomationElement.HelpTextProperty, AutomationElement.HasKeyboardFocusProperty, ValuePattern.ValueProperty, ValuePattern.IsReadOnlyProperty, TogglePattern.ToggleStateProperty, SelectionItemPattern.IsSelectedProperty, ExpandCollapsePattern.ExpandCollapseStateProperty, RangeValuePattern.ValueProperty };
    static CacheRequest Trae() { if (trae == null) { trae = new CacheRequest { TreeScope = TreeScope.Subtree, AutomationElementMode = AutomationElementMode.Full, TreeFilter = Automation.ControlViewCondition }; foreach (var p in QUE) trae.Add(p); } return trae; }
    static object Hay(AutomationElement e, AutomationProperty p) { var v = e.GetCachedPropertyValue(p, true); return v == AutomationElement.NotSupported ? null : v; }
    static IntPtr De(Dictionary<string, object> d) { return new IntPtr(Convert.ToInt64(d["ventana"])); }
    static int[] Cuatro(Rectangle r) { return new[] { r.X, r.Y, r.Right, r.Bottom }; }
    /// <summary>Todo lo que hay en la ventana, de una vez: preguntar cosa por cosa tardaría mucho.</summary>
    static void Baja(AutomationElement e, int nivel, List<object> l) {
      if (l.Count > 4000) return; var a = e.Cached; var tipo = a.ControlType; if (tipo == ControlType.ScrollBar || a.AutomationId == "SystemMenuBar") return; var rol = Mira.Rol(tipo); if (tipo == ControlType.Document && Equals(Hay(e, ValuePattern.IsReadOnlyProperty), true)) rol = "document";
      var es = new List<string>(); if (!a.IsEnabled) es.Add("disabled"); if (a.IsOffscreen) es.Add("fuera"); if (a.HasKeyboardFocus) es.Add("focused"); if (a.IsPassword) es.Add("clave"); if (rol == "textbox" && Equals(Hay(e, ValuePattern.IsReadOnlyProperty), true)) es.Add("readonly"); if (Equals(Hay(e, SelectionItemPattern.IsSelectedProperty), true)) es.Add("selected");
      var marca = Hay(e, TogglePattern.ToggleStateProperty); if (marca is ToggleState && (ToggleState)marca == ToggleState.On) es.Add("checked"); var abre = Hay(e, ExpandCollapsePattern.ExpandCollapseStateProperty); if (abre is ExpandCollapseState && (ExpandCollapseState)abre == ExpandCollapseState.Expanded) es.Add("expanded"); else if (abre is ExpandCollapseState && (ExpandCollapseState)abre != ExpandCollapseState.LeafNode) es.Add("plegado");
      var v = a.IsPassword ? "" : Hay(e, ValuePattern.ValueProperty) as string; if (v == null) { var n = Hay(e, RangeValuePattern.ValueProperty); if (n is double) v = ((double)n).ToString("0.###", System.Globalization.CultureInfo.InvariantCulture); } if (v == null && rol == "textbox") v = Mira.Valor(e);
      if (string.IsNullOrEmpty(v) && rol == "combobox") try { object s; if (e.TryGetCurrentPattern(SelectionPattern.Pattern, out s)) v = string.Join(", ", ((SelectionPattern)s).Current.GetSelection().Select(x => x.Current.Name)); } catch { }
      var r = a.BoundingRectangle; var i = cosas.Count; cosas[i] = e; l.Add(new { i, nivel, rol, nombre = Mira.Limpio(a.Name), id = a.AutomationId, pista = Mira.Limpio(a.HelpText), valor = Mira.Corta(v ?? "", 4000), es, caja = r.IsEmpty || double.IsInfinity(r.Width) ? null : new[] { (int)r.Left, (int)r.Top, (int)r.Right, (int)r.Bottom } });
      foreach (AutomationElement h in e.CachedChildren) Baja(h, nivel + 1, l);
    }
    static object Una(IntPtr h) { var programa = Mira.Programa(h); if (programa == "") programa = Win.Exe(Win.Dueno(h)); /* de una aplicación de la Tienda, el título no: puede llevar el correo de alguien */ return new { ventana = h.ToInt64(), titulo = Win.Titulo(h), clase = Win.Clase(h), programa, pid = Win.De(h), exe = Win.Exe(Win.Dueno(h)), cerrado = Win.NoDeja(Win.De(h)), caja = Cuatro(Win.Marco(h)), de = Mira.Principal(h).ToInt64(), delante = Win.GetForegroundWindow() == h }; }
    /// <summary>Un programa que no está delante no puede ponerse solo: Windows lo deja si antes se ha tocado una tecla.</summary>
    static void Delante(IntPtr h) { if (Win.IsIconic(h)) Win.ShowWindow(h, 9); for (var i = 0; i < 20 && !Suya(Win.GetForegroundWindow(), h); i++) { if (i > 0) Teclas.Pulsa("Alt"); Win.SetForegroundWindow(h); Thread.Sleep(50); } }
    /// <summary>Si esa ventana es la que se está usando, o un cuadro o un menú suyo. Que sea del mismo programa no basta: puede ser otro documento, y las aplicaciones de la Tienda van todas en ventanas del mismo proceso.</summary>
    static bool Suya(IntPtr x, IntPtr h) {
      if (x == IntPtr.Zero) return false; if (x == h || Mira.Principal(x) == h) return true; var c = Win.Clase(x); if (c.StartsWith("Shell_") || c == "Progman" || c == "WorkerW") return false;
      if (Win.Dueno(x) != Win.Dueno(h)) return false; return Win.Titulo(x) == "" || c.Contains("Popup") || (c == "Windows.UI.Core.CoreWindow" && Win.De(x) != Win.De(h)); // un menú suelto, o lo de dentro de la aplicación
    }
    /// <summary>Con «ventana», no se pulsa ni se escribe nada si justo ahora hay otra cosa delante: un aviso, o la persona, que ha cambiado de programa.</summary>
    static void Comprueba(Dictionary<string, object> d, Point? p) {
      if (!d.ContainsKey("ventana")) return; var h = De(d); if (!Win.IsWindow(h)) throw new Exception("esa ventana ya no está");
      if (!Suya(p == null ? Win.GetForegroundWindow() : Win.GetAncestor(Win.WindowFromPoint(new Win.Punto { X = p.Value.X, Y = p.Value.Y }), 2), h)) throw new Exception("se ha puesto otra ventana delante");
    }
    /// <summary>Donde está el cursor. Hay programas que lo mueven solos a la casilla de la contraseña.</summary>
    static void SinClave(Dictionary<string, object> d) { if (!d.ContainsKey("ventana")) return; var clave = true; try { var e = AutomationElement.FocusedElement; clave = e != null && e.Current.IsPassword; } catch { clave = false; } if (clave) throw new Exception("ahí va una contraseña"); }
    /// <summary>Que se deje lo que se esté haciendo: la persona ha pulsado Parar.</summary>
    public static volatile bool Parado;
    static readonly HashSet<string> TOMA = new HashSet<string> { "textbox", "combobox", "spinbutton" };
    static bool SoloLee(AutomationElement e) { object p; try { return e.Current.ControlType == ControlType.Edit && e.TryGetCurrentPattern(ValuePattern.Pattern, out p) && ((ValuePattern)p).Current.IsReadOnly; } catch { return false; } }
    /// <summary>Lo que hay que mirar mientras se escribe, que puede durar: que la ventana siga delante, que la persona no haya cogido el ratón y que el cursor no se haya ido a otro sitio.</summary>
    static Action<bool> Vigila(Dictionary<string, object> d) {
      Win.Punto q; Win.GetCursorPos(out q); var casilla = Programa.Da(d, "casilla", false); var foco = Win.Foco(); var suyas = Oido.Suyas;
      return fondo => {
        if (Parado) throw new Exception("parado"); if (!d.ContainsKey("ventana")) return; Comprueba(d, null);
        Win.Punto p; Win.GetCursorPos(out p); if (Math.Abs(p.X - q.X) + Math.Abs(p.Y - q.Y) > 40) throw new Exception("se ha movido el ratón"); if (Oido.Suyas != suyas) throw new Exception("la persona está escribiendo"); var ahora = Win.Foco(); if (!fondo && ahora == foco) return; foco = ahora; SinClave(d);
        if (casilla) { var rol = "textbox"; try { var e = AutomationElement.FocusedElement; if (e != null) rol = Mira.Rol(e); } catch { } if (!TOMA.Contains(rol)) throw new Exception("el cursor se ha ido"); }
      };
    }
    static object Com(object o, string que, params object[] con) { return o.GetType().InvokeMember(que, BindingFlags.GetProperty | BindingFlags.InvokeMethod, null, o, con); }
    /// <summary>De una ventana del Explorador, qué carpeta enseña, y si lo que se llama así (o, sin nombre, lo elegido) son todo carpetas. Con pestañas hay varias en la misma ventana: tiene que valer en todas en las que salga.</summary>
    static object Carpeta(IntPtr h, string nombre) {
      var ruta = ""; int si = 0, no = 0; var concha = Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application")); var l = Com(concha, "Windows"); var unclic = false; try { unclic = Equals(Com(concha, "GetSetting", 0x80), false); } catch (Exception) { } /* hay quien tiene puesto que los archivos se abran con un solo clic */ var n = Convert.ToInt32(Com(l, "Count"));
      for (var i = 0; i < n; i++) try {
          var v = Com(l, "Item", i); if (v == null || Convert.ToInt64(Com(v, "HWND")) != h.ToInt64()) continue; var doc = Com(v, "Document"); var sitio = Com(doc, "Folder"); var r = Convert.ToString(Com(Com(sitio, "Self"), "Path")); if (ruta == "" || r.StartsWith("::")) ruta = r;
          var son = nombre == null ? Com(doc, "SelectedItems") : Com(sitio, "Items"); var m = Convert.ToInt32(Com(son, "Count")); if (m > 3000) { no++; continue; }
          for (var j = 0; j < m; j++) { var x = Com(son, "Item", j); if (nombre != null && Mira.Limpio(Convert.ToString(Com(x, "Name"))) != nombre) continue; if (Equals(Com(x, "IsFolder"), true)) si++; else no++; }
        } catch (Exception) { no++; }
      return new { ruta, unclic, es = si > 0 && no == 0 };
    }
    static Rectangle[] Cajas(Dictionary<string, object> d, string k) { object v; return !d.TryGetValue(k, out v) || v == null ? new Rectangle[0] : ((System.Collections.ArrayList)v).Cast<System.Collections.ArrayList>().Select(x => x.Cast<object>().Select(Convert.ToInt32).ToArray()).Select(x => new Rectangle(x[0], x[1], x[2], x[3])).ToArray(); }
    static AutomationElement Cual(Dictionary<string, object> d) { AutomationElement e; if (!cosas.TryGetValue(Convert.ToInt32(d["i"]), out e)) throw new Exception("esa cosa ya no está: hay que volver a mirar"); return e; }
    static Point Centro(AutomationElement e) { System.Windows.Point p; try { if (e.TryGetClickablePoint(out p)) return new Point((int)p.X, (int)p.Y); } catch { } var r = Mira.Caja(e); if (r.IsEmpty) throw new Exception("no está a la vista"); return new Point(r.X + r.Width / 2, r.Y + r.Height / 2); }
    static Point Donde(Dictionary<string, object> d) { object p; if (d.TryGetValue("punto", out p) && p != null) { var l = ((System.Collections.ArrayList)p).Cast<object>().Select(Convert.ToInt32).ToArray(); return new Point(l[0], l[1]); } var e = Cual(d); object s; try { if (Mira.Caja(e).IsEmpty || e.Current.IsOffscreen) if (e.TryGetCurrentPattern(ScrollItemPattern.Pattern, out s)) { ((ScrollItemPattern)s).ScrollIntoView(); Thread.Sleep(150); } } catch { } return Centro(e); }

    public static void Haz(string que, Dictionary<string, object> d, Action<object> cuenta) {
      var id = Programa.Da(d, "id", 0); object sale = null; IntPtr h;
      switch (que) {
        case "ventanas": sale = Win.Todas(Programa.Da(d, "guardadas", false)).Where(x => Win.Marco(x).Width > 1).Select(Una).ToArray(); break;
        case "arbol":
          cosas.Clear(); h = De(d); var pid = Win.De(h); var todo = new List<object>(); // la ventana y, delante, lo que se le ha abierto encima: cuadros, menús, desplegables
          foreach (var x in Win.Todas()) if (x == h || Mira.Principal(x) == h || (Win.De(x) == pid && Win.GetWindow(x, 4) == IntPtr.Zero && Win.Titulo(x) == "" && Win.Marco(x).Width > 1)) { var l = new List<object>(); try { Baja(AutomationElement.FromHandle(x).GetUpdatedCache(Trae()), 0, l); } catch (ElementNotAvailableException) { } todo.Add(new { ventana = x.ToInt64(), titulo = Win.Titulo(x), caja = Cuatro(Win.Marco(x)), nodos = l }); }
          sale = todo; break;
        case "delante": if (!Programa.Da(d, "sin", false)) Delante(De(d)); Comprueba(d, null); break;
        case "clic": var p = Donde(d); var dicho = Programa.Da<string>(d, "nombre", null); if (dicho != null && Mira.Limpio(Cual(d).Current.Name) != dicho) throw new Exception("eso ha cambiado"); if (Parado) throw new Exception("parado"); Comprueba(d, p); Teclas.Clic(p, Programa.Da(d, "derecho", false), Programa.Da(d, "veces", 1)); sale = new[] { p.X, p.Y }; break;
        case "arrastra": var de = Donde(d); var a = Donde((Dictionary<string, object>)d["a"]); Win.SetCursorPos(de.X, de.Y); Thread.Sleep(60); Teclas.Baja(); for (var i = 1; i <= 12; i++) { Win.SetCursorPos(de.X + (a.X - de.X) * i / 12, de.Y + (a.Y - de.Y) * i / 12); Thread.Sleep(20); } Thread.Sleep(80); Teclas.Suelta(); break;
        case "teclas": if (Parado) throw new Exception("parado"); Comprueba(d, null); SinClave(d); Vigila(d)(true); Teclas.Pulsa((string)d["texto"]); break;
        case "letras": Comprueba(d, null); SinClave(d); if (Programa.Da(d, "teclado", false)) Teclas.Teclea((string)d["texto"], Programa.Da(d, "cada", 0), Vigila(d)); else Teclas.Escribe((string)d["texto"], Programa.Da(d, "cada", 0), Vigila(d)); break;
        case "rueda": var en = Donde(d); Comprueba(d, en); Teclas.Rueda(en, Programa.Da(d, "cuanto", -5)); sale = new[] { en.X, en.Y }; break;
        case "puntero": Win.Punto q; Win.GetCursorPos(out q); sale = new { punto = new[] { q.X, q.Y }, portapapeles = Win.GetClipboardSequenceNumber(), teclas = Oido.Suyas }; break;
        case "foco": var f0 = AutomationElement.FocusedElement; sale = f0 == null ? null : new { rol = Mira.Rol(f0), nombre = Mira.Limpio(f0.Current.Name), clave = f0.Current.IsPassword, sololee = SoloLee(f0) }; break;
        case "escala": sale = Win.GetAwarenessFromDpiAwarenessContext(Win.GetThreadDpiAwarenessContext()); break; // 2: las coordenadas son los puntos de la pantalla
        case "carpeta": sale = Carpeta(De(d), Programa.Da<string>(d, "nombre", null)); break;
        case "pinta": using (var de0 = new Bitmap((string)d["de"])) using (var b0 = de0.Clone(new Rectangle(0, 0, de0.Width, de0.Height), PixelFormat.Format24bppRgb)) { // una copia de esa foto, con un recuadro en lo que importa y tapado lo que no hay que enseñar
            using (var g0 = Graphics.FromImage(b0)) { foreach (var x in Cajas(d, "tapa")) g0.FillRectangle(Brushes.DimGray, x); using (var l0 = new Pen(Color.FromArgb(31, 79, 209), 4)) foreach (var x in Cajas(d, "marca")) { var m0 = x; m0.Inflate(5, 5); g0.DrawRectangle(l0, m0); } } sale = Foto.Guarda(b0, (string)d["a"]); } break;
        case "valor": sale = Mira.Valor(Cual(d)); break;
        case "foto": h = De(d); var r = Win.Marco(h); using (var b = new Bitmap(r.Width, r.Height, PixelFormat.Format24bppRgb)) { // aunque tenga otra ventana delante
            Win.Caja todaella; Win.GetWindowRect(h, out todaella); using (var g = Graphics.FromImage(b)) { using (var grande = new Bitmap(todaella.R - todaella.L, todaella.B - todaella.T, PixelFormat.Format24bppRgb)) { using (var g2 = Graphics.FromImage(grande)) { var dc = g2.GetHdc(); Win.PrintWindow(h, dc, 2); g2.ReleaseHdc(dc); } g.DrawImageUnscaled(grande, todaella.L - r.X, todaella.T - r.Y); } } b.Save((string)d["a"], ImageFormat.Png); } sale = Cuatro(r); break;
        case "pantalla": using (var f = Foto.En(new Point(Cuantos(d, "x"), Cuantos(d, "y")))) f.Todo.Save((string)d["a"], ImageFormat.Png); break;
        case "cierra": Win.PostMessage(De(d), 0x10, IntPtr.Zero, IntPtr.Zero); break;
        default: throw new Exception("no sé hacer «" + que + "»");
      }
      cuenta(new { que = "hecho", id, sale });
    }
    static int Cuantos(Dictionary<string, object> d, string k) { object v; return d.TryGetValue(k, out v) ? Convert.ToInt32(v) : 0; }
  }
}

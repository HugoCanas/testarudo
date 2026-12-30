import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { coloca, dibuja, rutas, tablas, tecnologias } from './planos.mjs';

const PHP = [['src/Entity/Usuario.php', `<?php
namespace App\\Entity;
use Doctrine\\ORM\\Mapping as ORM;

#[ORM\\Entity(repositoryClass: UsuarioRepository::class)]
#[ORM\\Table(name: 'usuario')]
#[ORM\\InheritanceType('JOINED')]
#[ORM\\DiscriminatorColumn(name: 'tipo', type: 'string', length: 20)]
abstract class Usuario
{
    public const TIPOS = ['a', 'b'];

    #[ORM\\Id]
    #[ORM\\GeneratedValue]
    #[ORM\\Column(name: 'id_usuario')]
    private ?int $id = null;

    // El correo no se repite; con él entra
    #[ORM\\Column(length: 180, unique: true)]
    #[Assert\\Regex(pattern: '/^[^\\]{};]+@.+$/', message: "¿Y el @?")]
    private ?string $email = null;

    #[ORM\\Column(type: Types::DECIMAL, precision: 8, scale: 2, nullable: true)]
    private ?string $saldoTotal = null;

    #[ORM\\Column(options: ['default' => true])]
    private bool $activo = true;

    /** No tiene columna */
    private ?string $clave = null;

    public function getId(): ?int { if ($this->id) { return $this->id; } return null; }
}`], ['src/Entity/Cliente.php', `<?php
#[ORM\\Entity]
class Cliente extends Usuario
{
    #[ORM\\Column]
    private \\DateTimeImmutable $fechaRegistro;

    #[ORM\\ManyToMany(targetEntity: Etiqueta::class)]
    private Collection $etiquetas;

    #[ORM\\OneToMany(targetEntity: Pedido::class, mappedBy: 'cliente')]
    private Collection $pedidos;
}`], ['src/Entity/Etiqueta.php', `<?php
#[ORM\\Entity]
class Etiqueta { #[ORM\\Id] #[ORM\\Column] private int $id; #[ORM\\Column(type: Types::DATE_IMMUTABLE)] private $alta; }`], ['src/Entity/Pedido.php', `<?php
#[ORM\\Entity]
class Pedido
{
    #[ORM\\Id] #[ORM\\Column] private int $id;
    #[ORM\\ManyToOne]
    #[ORM\\JoinColumn(name: 'id_cliente', referencedColumnName: 'id_usuario', nullable: false)]
    private ?Cliente $cliente = null;
    #[ORM\\ManyToOne(targetEntity: self::class)]
    private ?Pedido $anterior = null;
    #[ORM\\OneToOne]
    private ?Factura $factura = null;
}`], ['src/Entity/Factura.php', `<?php
#[ORM\\Entity]
class Factura { #[ORM\\Id] #[ORM\\Column] private int $id; }`], ['src/Service/Nada.php', '<?php class Nada { private int $id; }']];

test('saca las tablas de unas entidades de Doctrine, con lo que heredan y lo que une a unas con otras', () => {
  const l = tablas(PHP), de = (n) => l.find((t) => t.nombre === n), una = (t, c) => de(t).columnas.find((x) => x.nombre === c);
  assert.deepEqual(l.map((t) => t.nombre), ['usuario', 'cliente', 'etiqueta', 'pedido', 'factura', 'cliente_etiqueta']);
  assert.deepEqual(de('usuario').columnas.map((c) => `${c.nombre} ${c.tipo}`), ['id_usuario int', 'email varchar(180)', 'saldo_total decimal(8,2)', 'activo bool', 'tipo varchar(20)']);
  assert.equal(una('usuario', 'id_usuario').clave, true); assert.equal(una('usuario', 'email').unica, true); assert.equal(una('usuario', 'saldo_total').nula, true); assert.ok(!una('usuario', 'email').nula);
  // La hija tiene su tabla, con la misma clave que la madre
  assert.deepEqual(una('cliente', 'id_usuario'), { nombre: 'id_usuario', tipo: 'int', clave: true, unica: true, ajena: { tabla: 'usuario', columna: 'id_usuario' } });
  assert.equal(una('cliente', 'fecha_registro').tipo, 'datetime'); assert.equal(una('etiqueta', 'alta').tipo, 'date');
  assert.deepEqual(una('pedido', 'id_cliente').ajena, { tabla: 'cliente', columna: 'id_usuario' }); assert.ok(!una('pedido', 'id_cliente').nula);
  assert.deepEqual([una('pedido', 'anterior_id').ajena, una('pedido', 'anterior_id').nula], [{ tabla: 'pedido', columna: 'id' }, true]);
  assert.equal(una('pedido', 'factura_id').unica, true);
  assert.deepEqual(de('cliente_etiqueta').columnas.map((c) => [c.nombre, c.clave, c.ajena.tabla]), [['cliente_id', true, 'cliente'], ['etiqueta_id', true, 'etiqueta']]);
});

test('una clase que toma su clave de otra tiene tipo, y se puede dibujar', () => {
  const E = (nombre, dentro) => [`src/Entity/${nombre}.php`, `<?php\n#[ORM\\Entity]\nclass ${nombre} { ${dentro} }`], ID = '#[ORM\\Id] ';
  const l = tablas([E('Usuario', `${ID}#[ORM\\Column(type: 'guid')] private $id;`), E('Perfil', `${ID}#[ORM\\OneToOne] private Usuario $usuario;`), E('Foto', `${ID}#[ORM\\Column] private int $id; #[ORM\\ManyToOne] private Perfil $perfil;`)]);
  assert.deepEqual(l[2].columnas[1], { nombre: 'perfil_id', tipo: 'guid', nula: true, ajena: { tabla: 'perfil', columna: 'usuario_id' } }); assert.match(dibuja(l), /^<svg/);
  // Dos que se piden la clave una a la otra no se pueden crear, pero no se queda dando vueltas
  const vueltas = tablas([E('A', `${ID}#[ORM\\OneToOne] private B $b;`), E('B', `${ID}#[ORM\\OneToOne] private A $a;`)]); assert.deepEqual(vueltas.map((t) => t.columnas[0].tipo), ['int', 'int']); assert.match(dibuja(vueltas), /^<svg/);
});

test('un tipo que se llama como algo que traen todos los objetos es un tipo más', () => {
  const l = tablas([['A.php', "<?php\n#[ORM\\Entity]\nclass A { #[ORM\\Id] #[ORM\\Column(type: 'constructor')] private $id; #[ORM\\Column] private constructor $x; }"], ['B.java', '@Entity\npublic class B { @PrimaryKey public int id; public constructor c; }']]);
  assert.deepEqual(l.map((t) => t.columnas.map((c) => c.tipo)), [['constructor', 'varchar(255)'], ['INTEGER', 'constructor']]);
});

test('y de unas clases de Room', () => {
  const l = tablas([['app/src/main/java/a/Animal.java', `package a;
@Entity(tableName = "animales", foreignKeys = {@ForeignKey(entity = Raza.class, parentColumns = "id", childColumns = "raza_id", onDelete = ForeignKey.CASCADE)})
public class Animal implements Serializable {
    private static final long serialVersionUID = 1L;
    @PrimaryKey(autoGenerate = true)
    private int id;
    @ColumnInfo(name = "nombre_animal") @NonNull
    private String nombre = "a;b";
    private double peso;
    @ColumnInfo(name = "raza_id") private Integer raza;
    @Ignore private String aparte;
    public Animal(String nombre) { this.nombre = nombre; int x; }
}`], ['app/src/main/java/a/Raza.java', '@Entity\npublic class Raza { @PrimaryKey public int id; public String nombre; }']]);
  assert.deepEqual(l.map((t) => [t.nombre, t.columnas.map((c) => `${c.nombre} ${c.tipo}${c.clave ? ' clave' : ''}${c.nula ? ' nula' : ''}`)]), [['animales', ['id INTEGER clave', 'nombre_animal TEXT', 'peso REAL', 'raza_id INTEGER nula']], ['Raza', ['id INTEGER clave', 'nombre TEXT nula']]]);
  assert.deepEqual(l[0].columnas[3].ajena, { tabla: 'Raza', columna: 'id' });
});

/** Un dibujo vale si ninguna tabla pisa a otra, si cada línea va de borde a borde a la altura de su columna y si ninguna pasa por encima de una tabla. */
function repasa(l) {
  const d = coloca(l), caja = (n) => d.cajas.find((c) => c.nombre === n), entre = (v, a, b) => v > Math.min(a, b) + 0.5 && v < Math.max(a, b) - 0.5;
  for (const [i, a] of d.cajas.entries()) {
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= d.ancho && a.y + a.h <= d.alto, `${a.nombre} se sale`);
    for (const b of d.cajas.slice(i + 1)) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${a.nombre} pisa a ${b.nombre}`);
  }
  assert.ok(Math.min(...d.cajas.map((c) => c.y)) < 40 && Math.min(...d.cajas.map((c) => c.x)) < 40, 'empieza arriba a la izquierda');
  assert.equal(d.lineas.length, l.flatMap((t) => t.columnas.filter((c) => c.ajena)).length);
  for (const { hija, columna, madre, clave, puntos } of d.lineas) {
    const [p, q] = [puntos[0], puntos.at(-1)], toca = (t, c, [x, y]) => { const k = caja(t), i = l.find((z) => z.nombre === t).columnas.findIndex((z) => z.nombre === c); return (x === k.x || x === k.x + k.w) && Math.abs(y - d.altura(k, i)) < 0.01; };
    assert.ok((toca(madre, clave, p) && toca(hija, columna, q)) || (toca(hija, columna, p) && toca(madre, clave, q)), `${hija}.${columna} no llega a ${madre}.${clave}: ${JSON.stringify(puntos)}`);
    for (let i = 1; i < puntos.length; i++) {
      const [[x, y], [x2, y2]] = [puntos[i - 1], puntos[i]];
      assert.ok(x === x2 || y === y2, 'solo tramos rectos');
      for (const c of d.cajas) assert.ok(x === x2 ? !(x > c.x + 0.5 && x < c.x + c.w - 0.5 && (entre(c.y, y, y2) || entre(c.y + c.h, y, y2) || entre(y, c.y, c.y + c.h))) : !(y > c.y + 0.5 && y < c.y + c.h - 0.5 && (entre(c.x, x, x2) || entre(c.x + c.w, x, x2) || entre(x, c.x, c.x + c.w))), `la línea ${hija}.${columna} pasa por encima de ${c.nombre}`);
    }
  }
  return d;
}
test('dibuja las tablas sin que se pisen y las líneas sin que pasen por encima', () => {
  repasa(tablas(PHP));
  // Con vueltas (a necesita b y b necesita a), una suelta y una línea que salta por encima de varias
  const T = (nombre, ...ajenas) => ({ nombre, columnas: [{ nombre: 'id', tipo: 'int', clave: true }, ...ajenas.map((a) => ({ nombre: `${a}_id`, tipo: 'int', ajena: { tabla: a, columna: 'id' } })), { nombre: 'x', tipo: 'text' }] });
  const l = [T('a', 'b'), T('b', 'a'), T('c', 'b', 'a'), T('d', 'c', 'a', 'b'), T('e', 'd', 'a'), T('f', 'd', 'c', 'a'), T('g', 'a', 'g'), T('sola')];
  assert.deepEqual(repasa(l), repasa(l), 'siempre sale igual');
  const svg = dibuja(l);
  assert.match(svg, /^<svg [^>]*viewBox="0 0 \d+ \d+"/); assert.equal(svg.match(/class="tabla"/g).length, 8); assert.equal(svg.match(/class="linea/g).length, 14); assert.doesNotMatch(svg, /NaN|undefined/);
});

test('saca las rutas de un servidor de Symfony y quién puede entrar en cada una', () => {
  const l = rutas([['src/Controller/PedidoController.php', `<?php
#[Route('/api/pedidos', format: 'json')]
class PedidoController extends AbstractController
{
    public function __construct(private Cosa $em) { }

    /** GET /api/pedidos?page=1 — «Mis pedidos» */
    #[Route('', name: 'api_pedidos', methods: ['GET'])]
    public function listar(#[CurrentUser] Usuario $u): JsonResponse { return $this->json(['a' => "}"]); }

    #[Route('/{id}', name: 'uno', requirements: ['id' => '\\d+'], methods: ['PUT', 'DELETE'])]
    public function uno(int $id): JsonResponse { }
    private function nada(): void { }
}`], ['src/Controller/ResumenController.php', `<?php
class ResumenController {
    #[Route(path: '/gestion', name: 'resumen')]
    #[IsGranted('ROLE_ADMIN')]
    public function __invoke() { }
}`], ['config/routes.yaml', `controllers:
    resource: routing.controllers
api_login:
    path: /api/login
    methods: [POST]
`], ['config/packages/security.yaml', `security:
    access_control:
        - { path: ^/api/login$, roles: PUBLIC_ACCESS }
        # comentario
        - { path: ^/api/pedidos, roles: PUBLIC_ACCESS, methods: [GET] }
        - { path: ^/api, roles: IS_AUTHENTICATED_FULLY }
`]]);
  assert.deepEqual(l.map((r) => `${r.metodo} ${r.ruta} ${r.archivo}:${r.linea} ${r.entra}`), ['GET /api/pedidos src/Controller/PedidoController.php:9 cualquiera', 'PUT /api/pedidos/{id} src/Controller/PedidoController.php:12 con sesión', 'DELETE /api/pedidos/{id} src/Controller/PedidoController.php:12 con sesión', ' /gestion src/Controller/ResumenController.php:5 ROLE_ADMIN', 'POST /api/login config/routes.yaml:3 cualquiera']);
});

test('dice con qué está hecho: npm, Composer y Gradle, con la versión instalada', async () => {
  const d = await mkdtemp(join(tmpdir(), 'planos-')), pon = async (f, x) => { await mkdir(dirname(join(d, f)), { recursive: true }); await writeFile(join(d, f), typeof x === 'string' ? x : JSON.stringify(x)); };
  try {
    await pon('w/package.json', { dependencies: { '@angular/core': '^22.0.0', '@angular/router': '^22.0.0', react: '~19.1.0', 'react-dom': '19.1.0', tslib: '1' }, devDependencies: { vitest: '^4.0.0', '@types/node': '1' } });
    await pon('w/node_modules/@angular/core/package.json', { version: '22.2.3' });
    assert.deepEqual(tecnologias(join(d, 'w')), [{ nombre: '@angular', version: '22.2.3', paquetes: ['@angular/core', '@angular/router'] }, { nombre: 'react', version: '19.1.0', paquetes: ['react', 'react-dom'] }, { nombre: 'vitest', version: '4.0.0', paquetes: ['vitest'] }]);
    await pon('s/composer.json', { require: { php: '>=8.2', 'ext-ctype': '*', 'symfony/console': '7.4.*', 'symfony/framework-bundle': '7.4.*', 'doctrine/orm': '^3.7' } });
    await pon('s/composer.lock', { packages: [{ name: 'symfony/framework-bundle', version: 'v7.4.2' }, { name: 'doctrine/orm', version: '3.7.1' }] });
    assert.deepEqual(tecnologias(join(d, 's')).map((x) => `${x.nombre} ${x.version}`), ['php 8.2', 'symfony 7.4.2', 'doctrine 3.7.1']);
    await pon('a/app/build.gradle.kts', 'dependencies {\n    implementation(libs.retrofit.scalars)\n    implementation(libs.retrofit) // red\n    implementation("org.osmdroid:osmdroid-android:6.1.20")\n    testImplementation(libs.junit)\n}');
    await pon('a/gradle/libs.versions.toml', '[versions]\nretrofit = "2.11.0"\n[libraries]\nretrofit = { group = "com.squareup.retrofit2", name = "retrofit", version.ref = "retrofit" }\nretrofit-scalars = { group = "com.squareup.retrofit2", name = "converter-scalars", version.ref = "retrofit" }\njunit = { group = "junit", name = "junit", version = "4.13.2" }\n');
    assert.deepEqual(tecnologias(join(d, 'a')), [{ nombre: 'com.squareup.retrofit2', version: '2.11.0', paquetes: ['converter-scalars', 'retrofit'] }, { nombre: 'org.osmdroid', version: '6.1.20', paquetes: ['osmdroid-android'] }]);
  } finally { await rm(d, { recursive: true, force: true }); }
});

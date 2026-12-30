// planos.mjs contra planos/. Los proyectos son inventados: clases de Doctrine y de Room bien y mal escritas, y tablas sueltas para el dibujo.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { SUYO } from '../../ajustes.mjs';
import * as p from '../../planos.mjs';

export const funciones = { tablas: p.tablas, rutas: p.rutas, tecnologias: p.tecnologias, coloca: (l) => { const { altura, ...r } = p.coloca(l); return r; }, dibuja: (l, colores) => p.dibuja(l, (t) => colores[l.indexOf(t)]), estilo: () => p.PLANOS };
const falla = (l) => { try { p.rutas(l); return ''; } catch (e) { return e.message; } };
export const conocidas = [{ porque: 'los dos dicen que un permiso está mal escrito, cada uno a su manera', es: (f, [l]) => f === 'rutas' && falla(l).startsWith('Invalid regular expression') }];

const NOMBRES = ['Usuario', 'Cliente', 'PedidoLinea', 'ÁrbolRaro', 'X', 'Factura2Copia', 'IVA', 'aB', '_Uno'], PROPS = ['id', 'fechaRegistro', 'nombreÑ', 'saldoTotal2', 'IVA', 'a', 'URLde', 'x_y'];
/** Un archivo de PHP con su clase, sus columnas y lo que las une. */
function php({ elige, entero, uno, varias, texto }, n) {
  const quiza = (k, x) => (uno() < k ? x() : ''), otra = () => elige(NOMBRES), comillas = (t) => elige([`'${t}'`, `"${t}"`]), nombre = () => quiza(0.4, () => `name: ${comillas(elige(['uno', 'dos_tres', 'ñu', '', 'a b', "it\\'s"]))}`);
  const con = (l) => { const x = l.filter(Boolean); return x.length ? `(${x.join(elige([', ', ',', ',\n    ']))})` : elige(['', '()']); }, marca = (t) => elige([`#[ORM\\${t}]`, `#[ORM\\${t}]`, `#[ ORM\\${t} ]`, `/** @ORM\\${t} */`, `@ORM\\${t}`, `#[${t}]`]);
  const tipo = () => elige(['int', '?int', 'string', '?string', 'bool', 'float', 'array', '\\DateTimeImmutable', '?\\DateTimeInterface', 'Collection', `?${otra()}`, otra(), `App\\Entity\\${otra()}`, 'int|null', '', 'self', 'constructor']);
  const TIPOS = ['Types::DECIMAL', "'string'", '"integer"', 'Types::DATE_IMMUTABLE', "'datetime_mutable'", 'Types::JSON', "'boolean'", 'Types::FLOAT', "'constructor'", '\\Doctrine\\DBAL\\Types\\Types::TEXT', "''"];
  const columna = () => marca(`Column${con([nombre(), quiza(0.5, () => `type: ${elige(TIPOS)}`), quiza(0.3, () => `length: ${entero(0, 999)}`), quiza(0.3, () => 'precision: 8'), quiza(0.3, () => 'scale: 2'), quiza(0.3, () => elige(['nullable: true', 'nullable:false', 'nullable:  true'])), quiza(0.2, () => 'unique: true'), quiza(0.2, () => "options: ['default' => 'a)b(;{}']")])}`);
  const relacion = (r) => marca(`${r}${con([quiza(0.6, () => `targetEntity: ${elige([`${otra()}::class`, `'App\\Entity\\${otra()}'`, 'self::class', `\\App\\${otra()}::class`])}`), quiza(0.15, () => "mappedBy: 'x'")])}`);
  const prop = () => `${elige(['private', 'protected', 'public', 'private readonly', 'var', 'public static'])} ${tipo()} $${elige(PROPS)}${elige(['', '', ' = null', " = 'a;b'", ' = []'])};`;
  const RUIDO = ['// hola; { [', '# otra } cosa', '/* a ; { */', "#[Assert\\Regex(pattern: '/^[^\\]{};]+@.+$/', message: \"¿Y?\")]", '/* sin cerrar', "'"];
  const campo = () => [quiza(0.2, () => marca('Id')), quiza(0.7, columna), quiza(0.25, () => relacion(elige(['ManyToOne', 'OneToOne', 'ManyToMany', 'OneToMany']))), quiza(0.2, () => marca(`JoinColumn${con([nombre(), quiza(0.5, () => 'nullable: false')])}`)), quiza(0.1, () => marca(`JoinTable${con([nombre()])}`)), quiza(0.2, () => elige(RUIDO)), prop()].filter(Boolean).join(elige(['\n    ', ' ']));
  const cabeza = [quiza(0.9, () => marca(uno() < 0.85 ? `Entity${elige(['', '()', '(repositoryClass: Repo::class)'])}` : 'MappedSuperclass')), quiza(0.3, () => marca(`Table${con([nombre()])}`)), quiza(0.2, () => marca(`InheritanceType(${elige(["'SINGLE_TABLE'", '"JOINED"'])})`)), quiza(0.2, () => marca(`DiscriminatorColumn${con([nombre(), quiza(0.5, () => "type: 'string'"), quiza(0.5, () => 'length: 20')])}`))].filter(Boolean).join('\n');
  const t = `<?php\nnamespace App\\Entity;\n${quiza(0.3, () => 'use Doctrine\\ORM\\Mapping as ORM;\n')}${cabeza}\n${elige(['', 'abstract ', 'final '])}class ${n}${quiza(0.4, () => ` extends ${elige(['', '\\', 'App\\'])}${otra()}`)}${quiza(0.1, () => ' implements \\JsonSerializable')}\n{\n    ${varias(entero(0, 6), campo).join('\n\n    ')}\n${quiza(0.5, () => '    public function getId(): ?int { if ($this->id) { return $this->id; } return null; }\n')}}${quiza(0.05, () => texto(9))}`;
  return [`src/Entity/${n}.php`, uno() < 0.15 ? t.replaceAll('\n', '\r\n') : t];
}
/** Y uno de Java, de los de Room. */
function java({ elige, entero, uno, varias }, n) {
  const quiza = (k, x) => (uno() < k ? x() : ''), otra = () => elige(NOMBRES), COLS = ['id', 'raza_id', 'nombreÑ', 'x', 'raza'];
  const ajena = () => `@ForeignKey(entity = ${otra()}.class, parentColumns = "id"${quiza(0.9, () => `, childColumns = ${elige([`"${elige(COLS)}"`, `{"${elige(COLS)}"}`])}`)}${quiza(0.3, () => ', onDelete = ForeignKey.CASCADE')})`;
  const cab = `@Entity${quiza(0.7, () => `(${[quiza(0.6, () => `tableName = "${elige(['animales', 'razas', 'x y'])}"`), quiza(0.4, () => `foreignKeys = {${varias(entero(1, 3), ajena).join(', ')}}`), quiza(0.2, () => `primaryKeys = {"${elige(COLS)}", "${elige(COLS)}"}`)].filter(Boolean).join(', ')})`)}`;
  const TIPOS = ['int', 'long', 'Integer', 'String', 'double', 'Float', 'byte[]', 'Date', 'List<String>', 'boolean', 'Map<String, Integer>', 'constructor'];
  const campo = () => [quiza(0.2, () => elige(['@PrimaryKey', '@PrimaryKey(autoGenerate = true)'])), quiza(0.3, () => `@ColumnInfo(name = "${elige(COLS)}")`), quiza(0.1, () => '@Ignore'), quiza(0.2, () => elige(['@NonNull', '@NotNull', '@Nullable'])), `${elige(['private ', 'public ', 'protected final ', '', 'private static final ', 'transient '])}${elige(TIPOS)} ${elige(COLS)}${elige(['', '', ' = 3', ' = "a;b"', '\n= null'])};`].filter(Boolean).join(elige([' ', '\n    ']));
  return [`app/${n}.java`, `package a;\n${cab}\npublic class ${n} implements Serializable {\n    ${varias(entero(0, 6), campo).join('\n    ')}\n    public ${n}(String nombre) { this.nombre = nombre; int x; }\n}`];
}

/** Un servidor de Symfony: sus controladores, su `routes.yaml` y quién puede entrar. */
function symfony({ elige, entero, uno, varias, texto }) {
  const quiza = (k, x) => (uno() < k ? x() : ''), ruta = () => elige(['/', '/pan', '/pan/{id}', '/ñu', 'api', '', '/api/x']), METODOS = ["['GET']", "['GET', 'POST']", '["PUT"]', "'DELETE'", '[]', "['get']"], ROL = ['ROLE_ADMIN', 'PUBLIC_ACCESS', 'IS_AUTHENTICATED_FULLY', 'IS_AUTHENTICATED'];
  const atributo = () => `#[${elige(['', ' '])}Route(${elige(['', '', 'path: ', "name: 'x', path: "])}${elige([`'${ruta()}'`, `"${ruta()}"`])}${quiza(0.5, () => `, methods: ${elige(METODOS)}`)}${quiza(0.3, () => ", name: 'uno'")})]`;
  const pide = () => quiza(0.3, () => `#[IsGranted(${elige([`'${elige(ROL)}'`, `"${elige(ROL)}"`, 'Rol::UNO', "new Expression('a')"])})]\n`);
  const una = () => `    ${elige([atributo, atributo, atributo, () => '#[Route]', () => ''])()}\n    ${pide()}    public function ${elige(['uno', 'dos', 'ver'])}${elige(['(', ' (', ' /* a */ ('])}int $id): Response { return new Response("}"); }`;
  const control = () => [`src/Controller/${elige(['A', 'B'])}.${elige(['php', 'php', 'php', 'js'])}`, `<?php\n// arriba\n${quiza(0.4, atributo)}\n${pide()}${elige(['', 'final '])}class ${elige(['A', 'B'])}\n{\n${varias(entero(0, 4), una).join('\n\n')}\n}${quiza(0.1, () => texto(6))}`];
  const yaml = () => [elige(['config/routes.yaml', 'config/routes.yml', 'a/config/routes.yaml', 'aconfig/routes.yaml', 'config/routes.yaml.bak']), varias(entero(0, 4), () => `${elige(['uno', 'app.dos', '# no', 'ñ', 'uno'])}:\n    path: ${elige([ruta(), `'${ruta()}'`, `"${ruta()}"`])}\n${quiza(0.5, () => `    methods: ${elige(['GET', '[GET, POST]', '[]', 'get|POST'])}\n`)}`).join(elige(['', '\n', '\n# otra cosa\n']))];
  const PATRONES = ['^/api', '^/pan', '^/', '/x$', '^/(api|pan)', '\\\\d', '^/pan/\\\\{'], permiso = () => `        ${elige(['- ', '-  ', '# - '])}{ path: ${elige([elige(PATRONES), `'${elige(PATRONES)}'`])}, roles: ${elige([elige(ROL), `[${elige(ROL)}]`, `['${elige(ROL)}', ROLE_X]`])}${quiza(0.3, () => `, methods: [${elige(['GET', 'POST, PUT', ''])}]`)} }`;
  const l = [...varias(entero(0, 3), control), ...(uno() < 0.6 ? [yaml()] : []), ...(uno() < 0.7 ? [['config/packages/security.yaml', `security:\n    access_control:\n${varias(entero(0, 4), permiso).join('\n')}\n`]] : [])];
  return uno() < 0.15 ? l.map(([a, t]) => [a, t.replaceAll('\n', '\r\n')]) : l;
}
let van = 0;
/** Deja un proyecto en su carpeta y contesta dónde está. */
function proyecto(archivos) {
  const d = join(SUYO, 'planos', String(van++)); mkdirSync(d, { recursive: true });
  for (const [r, t] of Object.entries(archivos)) { mkdirSync(dirname(join(d, r)), { recursive: true }); writeFileSync(join(d, r), typeof t === 'string' ? t : JSON.stringify(t)); }
  return d;
}
/** Los archivos que dicen con qué está hecho un proyecto. */
function hechoCon({ elige, entero, uno, varias }) {
  const VERSIONES = ['^19.2.0', '~5.0', '7.4.*', 'latest', '', 'workspace:*', '>=8 <9', 5, null, '1.0.0-rc.1', 'v3.x', '^٣'], junta = (l) => Object.fromEntries(varias(entero(0, 6), () => [elige(l), elige(VERSIONES)])), a = {};
  const NPM = ['react', 'react-dom', '@angular/core', '@angular/common', 'tslib', '@types/node', 'vite', 'ñ', '-dom', '10', '2', 'typescript', 'eslint', '__proto__x', '@x'], PHP = ['php', 'ext-ctype', 'symfony/framework-bundle', 'symfony/yaml', 'doctrine/orm', 'doctrine/dbal', '7'];
  const cual = uno();
  if (cual < 0.4) { a['package.json'] = elige([{}, { dependencies: junta(NPM) }, { dependencies: junta(NPM), devDependencies: junta(NPM) }, { devDependencies: junta(NPM) }, { dependencies: null, devDependencies: null }]); for (const k of ['react', '@angular/core', 'vite']) if (uno() < 0.5) a[`node_modules/${k}/package.json`] = elige([{ version: '9.9.9' }, {}, { version: null }]); }
  else if (cual < 0.65) { a['composer.json'] = elige([{}, { require: junta(PHP) }, { require: junta(PHP) }]); if (uno() < 0.7) a['composer.lock'] = elige([{}, { packages: varias(entero(0, 5), () => ({ name: elige(PHP), ...(uno() < 0.8 && { version: elige(['v7.4.1', '3.x-dev', null]) }) })) }]); if (uno() < 0.2) a['package.json'] = 'null'; }
  if (cual > 0.6) {
    const V = ['room', 'agp', 'mi-lib', 'x_y'], L = ['androidx-room', 'androidx-room-ktx', 'material', 'a_b', 'sin-nada'];
    if (uno() < 0.8) a['gradle/libs.versions.toml'] = `[versions]\n${varias(entero(0, 4), () => `${elige(V)}${elige([' = ', '='])}"${elige(['2.6.1', '1', 'ñ'])}"`).join('\n')}\n[libraries]\n${varias(entero(0, 6), () => `${elige(L)} = { ${elige([`group = "androidx.room", name = "${elige(['core', 'room-ktx'])}"`, 'module = "com.google:material"', 'module = "suelto"', `name = 'x'`, ''])}, ${elige([`version.ref = "${elige([...V, 'no-está'])}"`, 'version = "3.1"', ''])} }`).join('\n')}`;
    const usa = () => `${elige(['    ', '', '//'])}${elige(['implementation', 'testImplementation'])}${elige(['(', ' ', '( '])}${elige([`libs.${elige(L).replaceAll('-', '.')}`, `"androidx.room:orm:${elige(['1.0', '2.+'])}"`, "'com.x:y-z:1.2.3'", 'platform(libs.x)', '"a:b"'])}${elige([')', ''])}`;
    if (uno() < 0.6) a['app/build.gradle.kts'] = varias(entero(0, 5), usa).join('\n'); if (uno() < 0.6) a['app/build.gradle'] = varias(entero(0, 5), usa).join('\r\n');
  }
  return a;
}

/** Unas tablas cualesquiera, que se nombran unas a otras o a sí mismas. A veces hay dos que se llaman igual. */
function esquema({ elige, entero, uno, varias, texto }) {
  const n = entero(0, uno() < 0.15 ? 25 : 8), une = uno() * 0.6, raro = uno() < 0.2, l = varias(n, (i) => (raro ? elige([`t ${i}`, 'ñandú', '<b>', `x"${i}`, texto(3).toWellFormed(), 'una'])  : `${elige(['pedido', 'cliente', 'x', 'usuario_de_la_tienda'])}_${i}`));
  return l.map((nombre) => ({ nombre, archivo: `${nombre}.php`, columnas: varias(entero(0, 9), (j) => ({ nombre: j ? `${elige(['a', 'nombre', 'fecha_de_alta', 'ñ', 'id'])}${elige(['', j])}` : 'id', tipo: elige(['int', 'varchar(255)', 'decimal(8,2)', '']), ...(!j && { clave: true }), ...(uno() < 0.1 && { clave: true }), ...(uno() < 0.2 && { nula: true }), ...(uno() < 0.1 && { unica: true }), ...(j && uno() < une && { ajena: { tabla: elige([...l, ...l, 'no-está']), columna: elige(['id', 'id', 'id', 'a', 'no']) } }) })) }));
}

export function* casos(z, cuantos) {
  const { elige, entero, varias, texto } = z, limpio = (t) => t.toWellFormed();
  for (const t of ['', '@Entity', '@Entity class', '@Entity class A', '@Entity class A{', '@Entity class A{int a;int b', 'class A { #[ORM\\Entity] class B {} }', '#[ORM\\Entity]\nclass A extends A { }', '#[ORM\\Entity]\nclass A extends A { #[ORM\\Column] #[ORM\\Id] int $a; }', '#[ORM\\Entity] class A { #[ORM\\ManyToOne] private $x; }', '#[ORM\\Entity] class A { #[ORM\\ManyToMany] private $x; }', '#[ORM\\Entity] class A { #[ORM\\Id] #[ORM\\OneToOne] private ?B $b; }\n']) yield ['tablas', [['a.php', t]]];
  yield ['tablas', []];
  // la clave de una es también la que apunta a otra
  yield ['tablas', [['A.php', '#[ORM\\Entity] class A { #[ORM\\Id] #[ORM\\OneToOne] private ?B $b; }'], ['B.php', '#[ORM\\Entity] class B { #[ORM\\Id] #[ORM\\Column] private int $id; }'], ['C.php', '#[ORM\\Entity] class C { #[ORM\\ManyToOne] private ?A $a; }']]];
  for (let i = 0; i < cuantos; i++) {
    const nombres = varias(entero(1, 6), () => elige(NOMBRES));
    yield ['tablas', nombres.map((n) => (i % 3 ? php : java)(z, n))];
    if (i % 5 === 0) yield ['tablas', [['r.php', `${elige(['#[ORM\\Entity]', '@Entity'])} class ${elige(NOMBRES)} {${limpio(texto(20))}`]]];
  }  for (const [a, t] of [['config/routes.yaml', 'uno:\n  path: /a'], ['config/routes.yaml', ''], ['a.php', '#[Route] class A { #[Route] function a() {} }'], ['a.php', "class A { #[Route('/x')] public function /* ñ */ a() {} }"], ['a.php', "class A { #[Route('/x')] public function /* ñ */ a() {} }😀"]]) yield ['rutas', [[a, t]]];
  for (const mal of ['(', '[', 'a{2,1}', '^/api(']) yield ['rutas', [['config/routes.yaml', 'uno:\n  path: /api'], ['security.yaml', `- { path: ${mal}, roles: X }`]]];
  yield ['estilo']; yield ['coloca', []]; yield ['dibuja', [], []];
  yield ['coloca', [{ nombre: 'a', archivo: '', columnas: [{ nombre: 'b_id' }] }]]; // sin tipo no se sabe lo que ocupa
  for (const c of ['id', 'b']) yield ['dibuja', [{ nombre: 'a', archivo: '', columnas: [{ nombre: 'id', tipo: 'int' }, { nombre: 'b', tipo: 'int', ajena: { tabla: 'a', columna: c } }] }], [3]];
  for (let i = 0; i < cuantos / 5; i++) { const l = esquema(z); yield i % 2 ? ['coloca', l] : ['dibuja', l, l.map(() => entero(0, 6))]; }
  yield ['tecnologias', join(SUYO, 'no-está')];
  for (let i = 0; i < cuantos; i++) { yield ['rutas', symfony(z)]; if (i % 5 === 0) yield ['tecnologias', proyecto(hechoCon(z))]; }
}

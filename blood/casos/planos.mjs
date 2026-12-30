// planos.mjs contra planos/. Los proyectos son inventados: clases de Doctrine y de Room bien y mal escritas, y tablas sueltas para el dibujo.
import * as p from '../../planos.mjs';

export const funciones = { tablas: p.tablas };

const NOMBRES = ['Usuario', 'Cliente', 'PedidoLinea', 'ÁrbolRaro', 'X', 'Factura2Copia', 'IVA', 'aB', '_Uno'], PROPS = ['id', 'fechaRegistro', 'nombreÑ', 'saldoTotal2', 'IVA', 'a', 'URLde', 'x_y'];
/** Un archivo de PHP con su clase, sus columnas y lo que las une. */
function php({ elige, entero, uno, varias, texto }, n) {
  const quiza = (k, x) => (uno() < k ? x() : ''), otra = () => elige(NOMBRES), comillas = (t) => elige([`'${t}'`, `"${t}"`]), nombre = () => quiza(0.4, () => `name: ${comillas(elige(['uno', 'dos_tres', 'ñu', '', 'a b', "it\\'s"]))}`);
  const con = (l) => { const x = l.filter(Boolean); return x.length ? `(${x.join(elige([', ', ',', ',\n    ']))})` : elige(['', '()']); }, marca = (t) => elige([`#[ORM\\${t}]`, `#[ORM\\${t}]`, `#[ ORM\\${t} ]`, `/** @ORM\\${t} */`, `@ORM\\${t}`, `#[${t}]`]);
  const tipo = () => elige(['int', '?int', 'string', '?string', 'bool', 'float', 'array', '\\DateTimeImmutable', '?\\DateTimeInterface', 'Collection', `?${otra()}`, otra(), `App\\Entity\\${otra()}`, 'int|null', '', 'self']);
  const TIPOS = ['Types::DECIMAL', "'string'", '"integer"', 'Types::DATE_IMMUTABLE', "'datetime_mutable'", 'Types::JSON', "'boolean'", 'Types::FLOAT', '\\Doctrine\\DBAL\\Types\\Types::TEXT', "''"];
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
  const TIPOS = ['int', 'long', 'Integer', 'String', 'double', 'Float', 'byte[]', 'Date', 'List<String>', 'boolean', 'Map<String, Integer>'];
  const campo = () => [quiza(0.2, () => elige(['@PrimaryKey', '@PrimaryKey(autoGenerate = true)'])), quiza(0.3, () => `@ColumnInfo(name = "${elige(COLS)}")`), quiza(0.1, () => '@Ignore'), quiza(0.2, () => elige(['@NonNull', '@NotNull', '@Nullable'])), `${elige(['private ', 'public ', 'protected final ', '', 'private static final ', 'transient '])}${elige(TIPOS)} ${elige(COLS)}${elige(['', '', ' = 3', ' = "a;b"', '\n= null'])};`].filter(Boolean).join(elige([' ', '\n    ']));
  return [`app/${n}.java`, `package a;\n${cab}\npublic class ${n} implements Serializable {\n    ${varias(entero(0, 6), campo).join('\n    ')}\n    public ${n}(String nombre) { this.nombre = nombre; int x; }\n}`];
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
  }
}

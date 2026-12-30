// Los planos de un proyecto, sacados de su código sin IA: las tablas de su base de datos (de Doctrine o de Room) y el dibujo de cómo se unen.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { seguro } from './informe.mjs';

/** Lo que declara un archivo de PHP o de Java en sus dos primeros niveles (la clase y lo de dentro), cada cosa con los atributos que lleva delante. Lo que hay dentro de las funciones se salta. */
function declaraciones(t) {
  const l = [];
  let dentro = 0, llaves = 0, dice = '';
  for (const [x] of t.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|#(?!\[)[^\n]*|'(?:\\[\s\S]|[^'\\])*'|"(?:\\[\s\S]|[^"\\])*"|[^'"/#[\](){};]+|[\s\S]/g)) {
    if (/^(\/[/*]|#$|#[^[])/.test(x) && x !== '#') continue; // comentarios
    if (dentro ? '([{'.includes(x) : '(['.includes(x)) dentro++;
    else if (dentro && ')]}'.includes(x)) dentro--;
    else if (!dentro && '{};'.includes(x)) {
      if (x !== '}' && llaves < 2) l.push([llaves, dice.trim()]);
      llaves += { '{': 1, '}': -1, ';': 0 }[x]; dice = '';
      continue;
    }
    if (llaves < 2) dice += x;
  }
  return l;
}
const PARENTESIS = String.raw`(?:\s*\(((?:'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|[^()'"]|\((?:'[^']*'|"[^"]*"|[^()'"])*\))*)\))?`;
/** Lo que lleva entre paréntesis ese atributo o anotación; '' si no lleva nada, y undefined si no está. */
const marca = (t, nombre) => { const m = new RegExp(`(?:ORM\\\\|@|#\\[\\s*)${nombre}\\b${PARENTESIS}`, 's').exec(t); return m ? m[1] ?? '' : undefined; };
const dato = (t = '', k) => new RegExp(`\\b${k}\\s*[:=]\\s*(?:'([^']*)'|"([^"]*)"|\\{?\\s*"([^"]*)"|\\\\?((?:[\\w]+\\\\)*[\\w.]+(?:::\\w+)?))`).exec(t)?.slice(1).find((x) => x !== undefined);
const clase = (t) => t?.replace(/(::|\.)class$/, '').split('\\').at(-1);
const serpiente = (t) => t.replace(/(?<=[a-z0-9])(?=[A-Z])/g, '_').toLowerCase(); // como nombra Symfony las columnas

const PHP = { __proto__: null, int: 'int', bool: 'bool', float: 'double', array: 'json', string: 'varchar' }, JAVA = { __proto__: null, int: 'INTEGER', long: 'INTEGER', short: 'INTEGER', boolean: 'INTEGER', integer: 'INTEGER', string: 'TEXT', double: 'REAL', float: 'REAL', 'byte[]': 'BLOB' };
const cifra = (t = '') => ({ __proto__: null, integer: 'int', string: 'varchar', boolean: 'bool', float: 'double' })[t] ?? t;
function tipoPHP(c, suyo = '') {
  const t = cifra((dato(c, 'type') ?? '').replace(/^.*::/, '').toLowerCase().replace(/_(im)?mutable$/, '')) || PHP[suyo] || (/DateTime/.test(suyo) ? 'datetime' : 'varchar');
  return t === 'varchar' ? `varchar(${dato(c, 'length') ?? 255})` : t === 'decimal' ? `decimal(${dato(c, 'precision') ?? 10},${dato(c, 'scale') ?? 0})` : t;
}

function doctrine(cab, campos, archivo) {
  const [, nombre, , padre] = /class\s+(\w+)(\s+extends\s+\\?(?:\w+\\)*(\w+))?/.exec(cab), distingue = marca(cab, 'DiscriminatorColumn');
  const props = campos.flatMap((t) => { const m = /(?:^|[\s\]])(?:private|protected|public)\s+(?:readonly\s+)?(?:\??([\w\\|]+)\s+)?\$(\w+)/.exec(t); return m ? [{ t, tipo: clase(m[1]), prop: m[2] }] : []; });
  const relacion = (p) => ['ManyToOne', 'OneToOne'].flatMap((r) => { const a = marca(p.t, r), j = marca(p.t, 'JoinColumn'); return a === undefined || dato(a, 'mappedBy') ? [] : [{ a: (clase(dato(a, 'targetEntity')) ?? p.tipo).replace(/^(self|static)$/, nombre), nombre: dato(j, 'name') ?? `${serpiente(p.prop)}_id`, nula: !/nullable:\s*false/.test(j ?? ''), unica: r === 'OneToOne' }]; })[0];
  return {
    nombre, padre, archivo, tabla: dato(marca(cab, 'Table'), 'name') ?? serpiente(nombre), solo: marca(cab, 'Entity') === undefined, junta: /SINGLE_TABLE/.test(marca(cab, 'InheritanceType') ?? ''),
    columnas: [...props.flatMap((p) => {
      const c = marca(p.t, 'Column'), r = c === undefined && relacion(p), clave = marca(p.t, 'Id') !== undefined;
      if (r) return [{ nombre: r.nombre, clave, nula: r.nula && !clave, unica: r.unica, a: r.a }];
      return c === undefined ? [] : [{ nombre: dato(c, 'name') ?? serpiente(p.prop), tipo: tipoPHP(c, p.tipo), clave, nula: /nullable:\s*true/.test(c), unica: /unique:\s*true/.test(c) }];
    }), ...(distingue === undefined ? [] : [{ nombre: dato(distingue, 'name') ?? 'dtype', tipo: tipoPHP(distingue) }])],
    cruces: props.flatMap((p) => { const m = marca(p.t, 'ManyToMany'), a = clase(dato(m, 'targetEntity')); return m === undefined || dato(m, 'mappedBy') ? [] : [{ a, tabla: dato(marca(p.t, 'JoinTable'), 'name') ?? `${serpiente(nombre)}_${serpiente(a)}` }]; }),
  };
}

function room(cab, campos, archivo) {
  const nombre = /class\s+(\w+)/.exec(cab)[1], ajenas = new Map([...cab.matchAll(new RegExp(`@ForeignKey${PARENTESIS}`, 'gs'))].map(([, f]) => [dato(f, 'childColumns'), clase(dato(f, 'entity'))])), juntas = /primaryKeys\s*=\s*\{([^}]*)\}/.exec(cab)?.[1] ?? '';
  return {
    nombre, archivo, cruces: [], tabla: dato(marca(cab, 'Entity'), 'tableName') ?? nombre,
    columnas: campos.flatMap((t) => {
      const m = /(?:^|[\s)])(?:(?:private|protected|public|final)\s+)*([\w[\]<>,.]+)\s+(\w+)\s*(?:=[\s\S]*)?$/.exec(t);
      if (!m || /\bstatic\b|\btransient\b/.test(t) || marca(t, 'Ignore') !== undefined) return [];
      const suya = dato(marca(t, 'ColumnInfo'), 'name') ?? m[2], clave = marca(t, 'PrimaryKey') !== undefined || juntas.includes(`"${suya}"`);
      return [{ nombre: suya, tipo: JAVA[m[1].toLowerCase()] ?? m[1], clave, nula: !clave && !/^(int|long|short|boolean|double|float)$/.test(m[1]) && !/@(NonNull|NotNull)\b/.test(t), unica: false, a: ajenas.get(suya) }];
    }),
  };
}

/** Las tablas que salen de esos archivos ([ruta, texto]): { nombre, archivo, columnas: [{ nombre, tipo, clave, nula, unica, ajena: { tabla, columna } }] }. */
export function tablas(archivos) {
  const clases = new Map(archivos.flatMap(([archivo, texto]) => {
    if (!/ORM\\(Entity|MappedSuperclass)\b|@Entity\b/.test(texto)) return [];
    const l = declaraciones(texto.replaceAll('\r\n', '\n')), cab = l.find(([n, t]) => !n && /(ORM\\(Entity|MappedSuperclass)|@Entity)\b[\s\S]*\bclass\s+\w/.test(t))?.[1];
    return cab ? [(/ORM\\/.test(cab) ? doctrine : room)(cab, l.filter(([n]) => n === 1).map(([, t]) => t), archivo)] : [];
  }).map((c) => [c.nombre, c]));
  const madre = (c) => clases.get(c.padre), clave = (c) => c.columnas.find((x) => x.clave) ?? (madre(c) && clave(madre(c))) ?? { nombre: 'id', tipo: 'int' };
  /** De qué tipo es su clave. Si la toma de otra clase, el de aquella; `ya` son las que se han mirado, por si se la piden una a la otra. */
  const tipoClave = (c, ya = []) => { const k = clave(c), o = !ya.includes(c) && clases.get(k.a); return o ? tipoClave(o, [...ya, c]) : k.tipo ?? 'int'; };
  const suTabla = (c) => (madre(c)?.junta ? suTabla(madre(c)) : c.tabla), copia = (c) => (madre(c)?.solo ? [...copia(madre(c)), ...madre(c).columnas] : []); // lo que hereda sin tener tabla propia
  const ajena = (c) => ({ tabla: suTabla(c), columna: clave(c).nombre }), l = [], cruces = [];
  for (const c of clases.values()) {
    if (c.solo) continue;
    const suyas = [...copia(c), ...c.columnas].map(({ a, ...x }) => { const o = a && clases.get(a); return { nombre: x.nombre, tipo: o ? tipoClave(o) : x.tipo ?? 'int', ...(x.clave && { clave: true }), ...(x.nula && { nula: true }), ...(x.unica && { unica: true }), ...(o && { ajena: ajena(o) }) }; });
    for (const { a, tabla } of c.cruces) if (clases.has(a)) cruces.push({ nombre: tabla, archivo: c.archivo, columnas: [c, clases.get(a)].map((x) => ({ nombre: `${serpiente(x.nombre)}_id`, tipo: tipoClave(x), clave: true, ajena: ajena(x) })) });
    const m = madre(c);
    if (m && !m.solo && m.junta) { l.find((t) => t.nombre === suTabla(c))?.columnas.push(...suyas.map((x) => ({ ...x, nula: true }))); continue; }
    const hereda = m && !m.solo ? [{ nombre: clave(m).nombre, tipo: tipoClave(m), clave: true, unica: true, ajena: ajena(m) }] : [];
    l.push({ nombre: c.tabla, archivo: c.archivo, columnas: [...hereda, ...suyas] });
  }
  return [...l, ...cruces];
}

/** Las rutas de un servidor de Symfony: { metodo, ruta, archivo, linea, entra }. Quién puede entrar lo dicen su atributo o el primer access_control que encaja. */
export function rutas(archivos) {
  const reglas = [...(archivos.find(([a]) => /security\.ya?ml$/.test(a))?.[1].matchAll(/^\s*-\s*\{\s*path:\s*['"]?([^,'"]+)['"]?,\s*roles:\s*\[?['"]?(\w+)[^}\n]*?(?:methods:\s*\[([^\]]*)\])?\s*\}/gm) ?? [])];
  const dice = (rol) => (!rol || rol === 'PUBLIC_ACCESS' ? 'cualquiera' : /^IS_AUTHENTICATED/.test(rol) ? 'con sesión' : rol), quien = (metodo, ruta) => dice(reglas.find(([, r, , m]) => new RegExp(r).test(ruta) && (!m || !metodo || m.includes(metodo)))?.[2]);
  const lista = (t) => t?.split(',').map((x) => x.replace(/[^A-Z]/g, '')).filter(Boolean) ?? [], cada = (metodos, ruta, mas, rol) => (metodos.length ? metodos : ['']).map((metodo) => ({ metodo, ruta, ...mas, entra: rol ? dice(rol) : quien(metodo, ruta) }));
  return archivos.flatMap(([archivo, crudo]) => {
    const texto = crudo.replaceAll('\r\n', '\n'), linea = (que) => texto.slice(0, texto.indexOf(que)).split('\n').length;
    if (/(^|\/)config\/routes\.ya?ml$/.test(archivo)) return [...texto.matchAll(/^\w[\w.]*:\n(?:[ \t]+.*\n?)*/gm)].flatMap(([t]) => { const ruta = /^\s+path:\s*['"]?([^\s'"]+)/m.exec(t)?.[1]; return ruta ? cada(lista(/^\s+methods:\s*(.*)$/m.exec(t)?.[1]), ruta, { archivo, linea: linea(t) }) : []; });
    if (!/\.php$/.test(archivo) || !/#\[\s*Route\b/.test(texto)) return [];
    const l = declaraciones(texto), cab = l.find(([n, t]) => !n && /\bclass\s+\w/.test(t))?.[1] ?? '', camino = (a = '') => /^\s*(?:path:\s*)?['"]([^'"]*)['"]/.exec(a)?.[1] ?? dato(a, 'path') ?? '', rol = (t) => /['"](\w+)['"]/.exec(marca(t, 'IsGranted') ?? '')?.[1];
    return l.filter(([n, t]) => n === 1 && marca(t, 'Route') !== undefined && /\bfunction\s+\w/.test(t)).flatMap(([, t]) => { const a = marca(t, 'Route'); return cada(lista(/methods:\s*(\[[^\]]*\]|'[^']*')/.exec(a)?.[1]), camino(marca(cab, 'Route')) + camino(a) || '/', { archivo, linea: linea(/\bfunction\s+\w+\s*\(/.exec(t)[0]) }, rol(t) ?? rol(cab)); });
  });
}

const JSONDE = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : undefined), limpia = (v = '') => /\d[\w.]*/.exec(v)?.[0].replace(/\.\*$/, '') ?? '';
/** Con qué está hecho: [{ nombre, version, paquetes }]. Los paquetes de la misma familia van juntos. La versión es la instalada, si se sabe. */
export function tecnologias(carpeta) {
  const lee = (f) => (existsSync(join(carpeta, f)) ? readFileSync(join(carpeta, f), 'utf8') : ''), npm = JSONDE(join(carpeta, 'package.json')), php = JSONDE(join(carpeta, 'composer.json'));
  const junta = (l) => [...Map.groupBy(l, (x) => x[0])].map(([nombre, x]) => ({ nombre, version: (x.find(([, p]) => /\/(core|framework-bundle|orm)$/.test(p)) ?? x[0])[2], paquetes: x.map(([, p]) => p) }));
  if (npm) return junta(Object.entries({ ...npm.dependencies, ...Object.fromEntries(Object.entries(npm.devDependencies ?? {}).filter(([k]) => /^(typescript|vite|vitest|jest|tailwindcss|@playwright\/test|eslint)$/.test(k))) }).filter(([k]) => !/^(tslib|@types\/.*)$/.test(k)).map(([k, v]) => [k.startsWith('@') ? k.split('/')[0] : k.replace(/-dom$/, ''), k, JSONDE(join(carpeta, 'node_modules', k, 'package.json'))?.version ?? limpia(v)]));
  if (php) { const l = JSONDE(join(carpeta, 'composer.lock'))?.packages ?? []; return junta(Object.entries(php.require ?? {}).filter(([k]) => !k.startsWith('ext-')).map(([k, v]) => [k.split('/')[0], k, limpia(l.find((p) => p.name === k)?.version ?? v)])); }
  const toml = lee('gradle/libs.versions.toml'), versiones = new Map([...toml.matchAll(/^([\w-]+)\s*=\s*"([^"]+)"/gm)].map((m) => m.slice(1))), libs = new Map([...toml.matchAll(/^([\w-]+)\s*=\s*\{(.*)\}/gm)].map(([, k, x]) => [k.replaceAll('-', '.'), [dato(x, 'group') ?? dato(x, 'module')?.split(':')[0], dato(x, 'name') ?? dato(x, 'module')?.split(':')[1], versiones.get(/version\.ref\s*=\s*"([^"]+)"/.exec(x)?.[1]) ?? /version\s*=\s*"([^"]+)"/.exec(x)?.[1] ?? '']]));
  return junta([...(lee('app/build.gradle.kts') || lee('app/build.gradle')).matchAll(/^\s*implementation[\s(]+(?:libs\.([\w.]+)|["']([\w.-]+):([\w.-]+):([\w.-]+)["'])/gm)].flatMap(([, lib, g, n, v]) => (lib ? [libs.get(lib)].filter(Boolean) : [[g, n, v]])));
}

const FILA = 22, CABEZA = 36, PIE = 8, LETRA = 6.7, AIRE = 30, ORILLA = 26, VIA = 13; // en píxeles; LETRA es lo que ocupa cada una en Consolas de 12
const altura = (caja, i) => caja.y + CABEZA + FILA * (i + 0.5);
/** Dónde va cada tabla y por dónde pasa cada línea. A la izquierda, las que no necesitan a nadie; cada una, a la derecha de las que nombra. */
export function coloca(l) {
  const caja = new Map(l.map((t) => [t.nombre, { nombre: t.nombre, t, h: CABEZA + FILA * t.columnas.length + PIE }])), alto = (n, c) => CABEZA + FILA * (l.find((t) => t.nombre === n).columnas.findIndex((x) => x.nombre === c) + 0.5);
  const todas = l.flatMap((t) => t.columnas.filter((c) => caja.has(c.ajena?.tabla)).map((c) => ({ hija: t.nombre, columna: c.nombre, madre: c.ajena.tabla, clave: c.ajena.columna, una: !!c.unica || (!!c.clave && t.columnas.filter((x) => x.clave).length === 1), nula: !!c.nula })));
  // En qué fila de tablas va cada una. Si dos se necesitan la una a la otra, una de las líneas va al revés
  const nivel = new Map(), mirando = new Set(), vuelta = new Set();
  const mide = (n) => {
    if (nivel.has(n)) return nivel.get(n);
    mirando.add(n);
    let v = 0;
    for (const r of todas) if (r.hija === n && r.madre !== n) { if (mirando.has(r.madre)) vuelta.add(r); else v = Math.max(v, mide(r.madre) + 1); }
    mirando.delete(n); nivel.set(n, v);
    return v;
  };
  l.forEach((t) => mide(t.nombre));
  const arcos = todas.filter((r) => r.hija !== r.madre).map((r) => { const m = [r.madre, alto(r.madre, r.clave)], h = [r.hija, alto(r.hija, r.columna)], [a, b] = vuelta.has(r) ? [h, m] : [m, h]; return { r, izq: a[0], pi: a[1], der: b[0], pd: b[1] }; });
  for (const n of [...nivel.keys()].sort((a, b) => nivel.get(b) - nivel.get(a))) { // pegada a las que la usan, si así no aleja a las suyas
    const [suyas, usan] = [arcos.filter((a) => a.der === n), arcos.filter((a) => a.izq === n)];
    if (usan.length > suyas.length) nivel.set(n, Math.min(...usan.map((a) => nivel.get(a.der))) - 1);
  }
  const filas = Array.from({ length: Math.max(0, ...nivel.values()) + 1 }, () => []), sueltas = l.filter((t) => !todas.some((r) => r.hija === t.nombre || r.madre === t.nombre));
  for (const t of l) if (!sueltas.includes(t)) filas[nivel.get(t.nombre)].push(caja.get(t.nombre));
  // Las líneas que salen de la misma columna van juntas; al cruzar una fila de tablas ocupan un hueco en ella
  const redes = [...Map.groupBy(arcos, (a) => `${a.izq} ${a.pi}`).values()], tramos = filas.map(() => []), pasos = new Map();
  for (const [i, red] of redes.entries()) {
    const de = nivel.get(red[0].izq), hasta = Math.max(...red.map((a) => nivel.get(a.der)));
    let sale = [caja.get(red[0].izq), red[0].pi];
    for (let k = de; k < hasta; k++) {
      const llega = red.filter((a) => nivel.get(a.der) === k + 1).map((a) => [caja.get(a.der), a.pd]), hueco = k + 1 < hasta && { h: 0 };
      if (hueco) { filas[k + 1].push(hueco); pasos.set(`${i} ${k + 1}`, hueco); llega.push([hueco, 0]); }
      tramos[k].push({ i, sale, llega }); sale = [hueco, 0];
    }
  }
  const lados = new Map(filas.flat().map((c) => [c, []]));
  tramos.flat().forEach(({ sale, llega }) => llega.forEach((d) => { lados.get(sale[0]).push([d, sale[1]]); lados.get(d[0]).push([sale, d[1]]); }));
  const aire = (a, b) => (a.h && b.h ? AIRE : AIRE / 2), apila = (f) => { let y = 0; f.forEach((c, i) => { y += i ? aire(f[i - 1], c) : 0; c.y = y; y += c.h; }); }, media = (v) => v.reduce((s, x) => s + x, 0) / v.length;
  const cruza = () => tramos.reduce((s, t) => { const p = t.flatMap(({ i, sale, llega }) => llega.map(([c, d]) => [i, sale[0].y + sale[1], c.y + d])); return s + p.reduce((n, [i, a, b], k) => n + p.slice(k + 1).filter(([j, c, d]) => i !== j && (a - c) * (b - d) < 0).length, 0); }, 0);
  const ordena = (k, vecina) => { const f = filas[k], donde = new Map(f.map((c) => { const v = lados.get(c).filter(([[d]]) => !vecina || vecina.includes(d)).map(([[d, p], q]) => d.y + p - q); return [c, v.length ? media(v) : c.y]; })); f.sort((a, b) => donde.get(a) - donde.get(b)); apila(f); };
  // Se prueban muchos órdenes y se queda el que menos líneas cruza
  let mejor = [Infinity], azar = 7;
  const baraja = (f) => { for (let i = f.length - 1; i > 0; i--) { azar = (azar * 48271) % 2147483647; const j = azar % (i + 1); [f[i], f[j]] = [f[j], f[i]]; } };
  for (let vez = 0; vez < 60 && mejor[0]; vez++) {
    if (vez) filas.forEach(baraja);
    filas.forEach(apila);
    for (let i = 0; i < 8; i++) {
      for (let k = 1; k < filas.length; k++) ordena(k, filas[k - 1]);
      for (let k = filas.length - 2; k >= 0; k--) ordena(k, filas[k + 1]);
      const n = cruza();
      if (n < mejor[0]) mejor = [n, filas.map((f) => [...f])];
    }
  }
  mejor[1]?.forEach((f, k) => { filas[k] = f; apila(f); });
  // Cada una, a la altura de las suyas: lo más cerca que se pueda sin pisarse ni cambiar el orden
  const asienta = (f) => {
    const bloques = [], base = [];
    let suma = 0;
    f.forEach((c, i) => {
      suma += i ? f[i - 1].h + aire(f[i - 1], c) : 0; base.push(suma);
      const v = lados.get(c).map(([[d, p], q]) => d.y + p - q), peso = c.h ? 1 : 4;
      bloques.push({ v: (v.length ? media(v) : c.y) - suma, peso, n: 1 });
      while (bloques.length > 1 && bloques.at(-2).v > bloques.at(-1).v) { const b = bloques.pop(), a = bloques.at(-1); a.v = (a.v * a.peso + b.v * b.peso) / (a.peso + b.peso); a.peso += b.peso; a.n += b.n; }
    });
    bloques.flatMap(({ v, n }) => Array(n).fill(v)).forEach((v, i) => { f[i].y = v + base[i]; });
  };
  for (let i = 0; i < 40; i++) (i % 2 ? filas.toReversed() : filas).forEach(asienta);
  const arriba = Math.min(...filas.flat().map((c) => c.y));
  filas.flat().forEach((c) => { c.y = Math.round(c.y - arriba) + ORILLA; });
  // Entre fila y fila, una vía para cada línea, en el orden en que menos se crucen
  const ancho = (f) => Math.ceil(Math.max(120, ...f.filter((c) => c.t).map(({ t }) => Math.max(t.nombre.length * 8.4 + 28, ...t.columnas.map((c) => (c.nombre.length + c.tipo.length) * LETRA + 62)))));
  const vias = tramos.map((t) => {
    const l = t.map(({ i, sale, llega }) => { const de = sale[0].y + sale[1], a = llega.map(([c, d]) => c.y + d); return { i, de, a, min: Math.min(de, ...a), max: Math.max(de, ...a) }; }).filter((x) => x.min !== x.max);
    const coste = (a, b) => a.a.filter((y) => y > b.min && y < b.max).length + (b.de > a.min && b.de < a.max ? 1 : 0) + 9 * a.a.filter((y) => Math.abs(y - b.de) < 4).length, total = () => l.reduce((s, a, i) => s + l.slice(i + 1).reduce((n, b) => n + coste(a, b), 0), 0);
    for (let cambia = true, n = 0; cambia && n < 30; n++) { cambia = false; for (let i = 0; i < l.length; i++) for (let j = 0; j < l.length; j++) if (i !== j) { const antes = total(), [x] = l.splice(i, 1); l.splice(j, 0, x); if (total() < antes) cambia = true; else l.splice(i, 0, ...l.splice(j, 1)); } }
    return l.map((x) => x.i);
  });
  let x = ORILLA;
  const izquierda = filas.map((f, k) => { const w = ancho(f), suyo = x; f.forEach((c) => { c.x = suyo; c.w = w; }); x += w + (k < filas.length - 1 ? 52 + VIA * Math.max(0, vias[k].length - 1) : 0); return suyo; }), derecha = (k) => izquierda[k] + ancho(filas[k]);
  let abajo = Math.max(ORILLA, ...filas.flat().map((c) => c.y + c.h)), sx = ORILLA, fila = 0;
  for (const t of sueltas) { // las que no se unen con nadie, debajo
    const c = caja.get(t.nombre), w = ancho([c]);
    if (!fila || sx + w > Math.max(x, 900)) { abajo += fila + (abajo > ORILLA ? AIRE : 0); sx = ORILLA; fila = 0; }
    Object.assign(c, { x: sx, y: abajo, w }); sx += w + AIRE; fila = Math.max(fila, c.h); x = Math.max(x, c.x + w);
  }
  const lineas = todas.map((r) => {
    if (r.hija === r.madre) { const c = caja.get(r.hija), a = c.y + alto(r.madre, r.clave), b = c.y + alto(r.hija, r.columna), d = c.x + c.w; x = Math.max(x, d + 22); return { ...r, puntos: [[d, a], [d + 20, a], [d + 20, b], [d, b]] }; }
    const i = redes.findIndex((red) => red.some((a) => a.r === r)), arco = redes[i].find((a) => a.r === r), de = nivel.get(arco.izq), hasta = nivel.get(arco.der), puntos = [];
    let y = caja.get(arco.izq).y + arco.pi;
    puntos.push([derecha(de), y]);
    for (let k = de; k < hasta; k++) {
      const va = k + 1 < hasta ? pasos.get(`${i} ${k + 1}`).y : caja.get(arco.der).y + arco.pd;
      if (va !== y) { const via = derecha(k) + 24 + VIA * vias[k].indexOf(i); puntos.push([via, y], [via, va]); y = va; }
    }
    return { ...r, puntos: [...puntos, [izquierda[hasta], y]] };
  });
  return { ancho: Math.ceil(x + ORILLA), alto: Math.ceil(abajo + fila + ORILLA), cajas: l.map((t) => { const { nombre, x, y, w, h } = caja.get(t.nombre); return { nombre, x, y, w, h }; }), lineas, altura };
}

const redonda = (p) => p.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`;
  if (i === p.length - 1) return `L${x} ${y}`;
  const [a, b] = [p[i - 1], p[i + 1]].map(([u, v]) => { const d = Math.hypot(u - x, v - y), r = Math.min(7, d / 2); return [x + ((u - x) / d) * r, y + ((v - y) / d) * r]; });
  return `L${a[0]} ${a[1]}Q${x} ${y} ${b[0]} ${b[1]}`;
}).join('');
/** Las tablas en un SVG. `de` dice de qué color va cada una (del 1 al 6): las que tratan de lo mismo, del mismo. */
export function dibuja(l, de = () => 0) {
  const { ancho, alto, cajas, lineas } = coloca(l);
  const pata = ([x, y], [x2], muchas) => { const d = Math.sign(x2 - x); return muchas ? `M${x} ${y - 6}L${x + d * 12} ${y}L${x} ${y + 6}` : `M${x + d * 9} ${y - 6}V${y + 6}`; };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" width="${ancho}" height="${alto}" class="planos" role="img" aria-label="Diagrama de la base de datos: ${l.length} tablas y ${lineas.length} relaciones">
${lineas.map((r) => { const p = r.puntos, alDerecho = l.find((t) => t.nombre === r.hija) && p.at(-1)[1] !== undefined, c = cajas.find((k) => k.nombre === r.hija), fin = (Math.abs(p.at(-1)[1] - altura(c, l.find((t) => t.nombre === r.hija).columnas.findIndex((x) => x.nombre === r.columna))) < 0.01 && (p.at(-1)[0] === c.x || r.hija === r.madre)) && alDerecho, [h, hv, m, mv] = fin ? [p.at(-1), p.at(-2), p[0], p[1]] : [p[0], p[1], p.at(-1), p.at(-2)];
    return `<g class="linea${r.nula ? ' nula' : ''}" data-de="${seguro(r.hija)}" data-a="${seguro(r.madre)}"><title>${seguro(`${r.hija}.${r.columna} → ${r.madre}.${r.clave}`)}</title><path d="${redonda(p)}"/><path class="pata" d="${pata(h, hv, !r.una)}${pata(m, mv, false)}"/></g>`; }).join('\n')}
${cajas.map((c, i) => `<g class="tabla" data-tabla="${seguro(c.nombre)}" data-color="${de(l[i])}"><rect class="caja" x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="7"/><path class="cabeza" d="M${c.x} ${c.y + CABEZA - 6}V${c.y + 7}a7 7 0 0 1 7 -7H${c.x + c.w - 7}a7 7 0 0 1 7 7V${c.y + CABEZA - 6}z"/><text class="nombre" x="${c.x + 12}" y="${c.y + 20}">${seguro(c.nombre)}</text>
${l[i].columnas.map((k, j) => { const y = altura(c, j) + 4; return `<text class="${k.clave ? 'clave' : k.ajena ? 'ajena' : 'normal'}" x="${c.x + 12}" y="${y}">${k.clave ? 'PK' : k.ajena ? 'FK' : ''}</text><text class="columna${k.clave ? ' clave' : ''}" x="${c.x + 36}" y="${y}">${seguro(k.nombre)}</text><text class="tipo" x="${c.x + c.w - 12}" y="${y}">${seguro(k.tipo)}</text>`; }).join('')}</g>`).join('\n')}
</svg>`;
}
/** Los colores y las letras del dibujo, para la página o para un SVG suelto. */
export const PLANOS = `.planos{display:block;max-width:100%;height:auto;--papel:light-dark(#fff,#191b20);--raya:light-dark(#c9cdd6,#3b404c);--linea:light-dark(#6b7280,#9aa1b0);--letra:light-dark(#1b1e25,#eceef2);--suave:light-dark(#5c6270,#a4aab8)}
.planos text{font:12px Consolas,"Cascadia Mono",monospace;fill:var(--letra)}.planos .nombre{font:600 14px "Segoe UI",system-ui,sans-serif}.planos .tipo{text-anchor:end;fill:var(--suave)}.planos .columna.clave{font-weight:700}
.planos .clave,.planos .ajena{font-weight:700}.planos text.ajena,.planos text.clave:not(.columna){font-size:9.5px;fill:var(--suave)}
.planos .caja{fill:var(--papel);stroke:var(--raya)}.planos .cabeza{fill:color-mix(in oklab,var(--c,#8a90a0) 22%,var(--papel));stroke:color-mix(in oklab,var(--c,#8a90a0) 60%,var(--raya))}
.planos .linea path{fill:none;stroke:var(--linea);stroke-width:1.4}.planos .linea.nula path:first-of-type{stroke-dasharray:5 4}
${['#257de0,#338ced', '#f47230,#e76624', '#00b894,#00a888', '#f2a600,#d28e05', '#ee7fac,#e24d8b', '#6a4ce2,#9887ef'].map((c, i) => `[data-color="${i + 1}"]{--c:light-dark(${c})}`).join('')}`;

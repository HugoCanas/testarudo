# Prueba de concepto: dadas dos consultas, busca los datos más pequeños con los que no dan lo mismo.
import random, sys, time, datetime
from collections import Counter
import duckdb, sqlglot
from sqlglot import exp

def tablas(ddl, dialecto):
    t = {}
    for c in sqlglot.parse(ddl, read=dialecto):
        if not isinstance(c, exp.Create): continue
        nombre, cols, claves, ajenas = c.this.this.name.lower(), {}, [], {}
        for x in c.this.expressions:
            if isinstance(x, exp.ColumnDef):
                k = [y.kind for y in x.constraints]; cols[x.name.lower()] = dict(tipo=x.kind.this.name, obliga=any(isinstance(y, (exp.NotNullColumnConstraint, exp.PrimaryKeyColumnConstraint)) for y in k))
                if any(isinstance(y, exp.PrimaryKeyColumnConstraint) for y in k): claves = [x.name.lower()]
                for y in k:
                    if isinstance(y, exp.Reference): ajenas[x.name.lower()] = y.this.this.name.lower()
            for pk in x.find_all(exp.PrimaryKey): claves = [y.name.lower() for y in pk.expressions]
            for fk in x.find_all(exp.ForeignKey): ajenas[fk.expressions[0].name.lower()] = fk.args['reference'].this.this.name.lower()
        for k in claves: cols[k]['obliga'] = True
        t[nombre] = dict(cols=cols, claves=claves, ajenas=ajenas)
    return t

def inventa(t, sabidos, azar):
    datos = {}
    for n in sorted(t, key=lambda x: len([y for y in t[x]['ajenas'].values() if y != x])):
        filas, vistas = [], set()
        for i in range(azar.randint(0, 5)):
            f = {}
            for c, d in t[n]['cols'].items():
                padre = t[n]['ajenas'].get(c)
                if not d['obliga'] and azar.random() < .2: v = None
                elif padre: l = [x[t[padre]['claves'][0]] for x in (filas if padre == n else datos.get(padre, []))]; v = azar.choice(l) if l else None
                elif [c] == t[n]['claves']: v = i + 1
                elif 'CHAR' in d['tipo'] or d['tipo'] == 'TEXT': v = azar.choice(sabidos['t'] + ['Ana', 'Luis', 'Eva'])
                elif 'DATE' in d['tipo'] or 'TIMESTAMP' in d['tipo']: v = datetime.date(2026, azar.randint(1, 12), azar.randint(1, 28))
                else: v = azar.choice([y + azar.choice([-1, 0, 0, 1]) for y in sabidos['n']] or [1, 2, 3])
                f[c] = v
            if any(f[c] is None for c, d in t[n]['cols'].items() if d['obliga']): continue
            k = tuple(f[c] for c in t[n]['claves'])
            if k and k in vistas: continue
            vistas.add(k); filas.append(f)
        datos[n] = filas
    return datos

def sin_rownum(a):
    """ROWNUM corta antes de ordenar: es un LIMIT dentro, no fuera."""
    for s in list(a.find_all(exp.Select)):
        w = s.args.get('where')
        if not w: continue
        partes = list(w.this.flatten()) if isinstance(w.this, exp.And) else [w.this]
        for c in partes:
            if isinstance(c, (exp.EQ, exp.LTE, exp.LT)) and c.this.sql().upper() == 'ROWNUM':
                n = int(c.expression.this) - (1 if isinstance(c, exp.LT) else 0); resto = [x for x in partes if x is not c]
                f = s.args.get('from') or s.args.get('from_'); fuente = f.this; dentro = exp.select('*').from_(fuente.copy())
                if resto: dentro = dentro.where(*[x.copy() for x in resto])
                dentro = dentro.limit(n); alias = fuente.alias_or_name or 'x'
                fuente.replace(dentro.subquery(alias)); s.set('where', None); break
    return a

def busca(ddl, buena, suya, dialecto='oracle', veces=600, semilla=1):
    t, azar, base = tablas(ddl, dialecto), random.Random(semilla), duckdb.connect()
    for n, d in t.items(): base.execute(f"create table {n} ({', '.join(c + ' ' + ('varchar' if 'CHAR' in x['tipo'] or x['tipo'] == 'TEXT' else 'date' if 'DATE' in x['tipo'] or 'TIMESTAMP' in x['tipo'] else 'double') for c, x in d['cols'].items())})")
    arboles = [sin_rownum(sqlglot.parse_one(q, read=dialecto)) for q in (buena, suya)]
    sabidos = dict(t=sorted({x.this for a in arboles for x in a.find_all(exp.Literal) if x.is_string}), n=sorted({float(x.this) for a in arboles for x in a.find_all(exp.Literal) if not x.is_string and float(x.this) > 1}))
    qs = [a.sql(dialect='duckdb') for a in arboles]
    def corre(datos):
        for n in t:
            base.execute(f'delete from {n}')
            if datos[n]: base.execute(f"insert into {n} values {', '.join('(' + ', '.join(['?'] * len(t[n]['cols'])) + ')' for _ in datos[n])}", [v for f in datos[n] for v in f.values()])
        return [base.execute(q).fetchall() for q in qs]
    ordena = bool(arboles[0].args.get('order'))
    def distintas(datos):
        try: a, b = corre(datos)
        except duckdb.Error as e: raise RuntimeError(f'{str(e)[:160]} · {qs}')
        return (a != b if ordena else Counter(a) != Counter(b))
    for i in range(veces):
        d = inventa(t, sabidos, azar)
        if not distintas(d): continue
        cambia = True
        while cambia: # quita filas mientras sigan dando distinto
            cambia = False
            for n in t:
                for j in range(len(d[n]) - 1, -1, -1):
                    e = {**d, n: d[n][:j] + d[n][j + 1:]}
                    huerfana = any(f[c] is not None and p == n and not any(g[t[p]['claves'][0]] == f[c] for g in e[p]) for m in t for c, p in t[m]['ajenas'].items() for f in e[m])
                    if not huerfana and distintas(e): d = e; cambia = True
        return i + 1, d, corre(d), qs
    return veces, None, None, qs

DDL = """
CREATE TABLE departamento (id NUMBER(4) PRIMARY KEY, nombre VARCHAR2(30) NOT NULL, ciudad VARCHAR2(30));
CREATE TABLE empleado (id NUMBER(4) PRIMARY KEY, nombre VARCHAR2(30) NOT NULL, salario NUMBER(8,2), comision NUMBER(8,2), alta DATE, dep_id NUMBER(4) REFERENCES departamento(id), jefe NUMBER(4) REFERENCES empleado(id));
"""
CASOS = [
 ('Cuántos empleados hay en cada departamento (todos)', "SELECT d.nombre, COUNT(e.id) FROM departamento d LEFT JOIN empleado e ON e.dep_id = d.id GROUP BY d.id, d.nombre", "SELECT d.nombre, COUNT(*) FROM departamento d JOIN empleado e ON e.dep_id = d.id GROUP BY d.id, d.nombre"),
 ('Los que no son jefes de nadie', "SELECT nombre FROM empleado e WHERE NOT EXISTS (SELECT 1 FROM empleado x WHERE x.jefe = e.id)", "SELECT nombre FROM empleado WHERE id NOT IN (SELECT jefe FROM empleado)"),
 ('El que más cobra', "SELECT nombre FROM empleado WHERE salario = (SELECT MAX(salario) FROM empleado)", "SELECT nombre FROM (SELECT nombre FROM empleado ORDER BY salario DESC) WHERE ROWNUM = 1"),
 ('Los 3 que más cobran', "SELECT nombre, salario FROM (SELECT nombre, salario FROM empleado ORDER BY salario DESC NULLS LAST, id) WHERE ROWNUM <= 3", "SELECT nombre, salario FROM empleado WHERE ROWNUM <= 3 ORDER BY salario DESC NULLS LAST, id"),
 ('Salario más comisión', "SELECT nombre, salario + NVL(comision, 0) FROM empleado", "SELECT nombre, salario + comision FROM empleado"),
 ('De Bilbao o Vitoria y que cobren más de 2000', "SELECT e.nombre FROM empleado e JOIN departamento d ON d.id = e.dep_id WHERE (d.ciudad = 'Bilbao' OR d.ciudad = 'Vitoria') AND e.salario > 2000", "SELECT e.nombre FROM empleado e JOIN departamento d ON d.id = e.dep_id WHERE d.ciudad = 'Bilbao' OR d.ciudad = 'Vitoria' AND e.salario > 2000"),
 ('Departamentos con media de 2000 o más', "SELECT dep_id FROM empleado WHERE dep_id IS NOT NULL GROUP BY dep_id HAVING AVG(salario) >= 2000", "SELECT DISTINCT dep_id FROM empleado WHERE salario >= 2000 AND dep_id IS NOT NULL"),
 ('Bien hecha de otra manera (IN / EXISTS)', "SELECT nombre FROM departamento WHERE id IN (SELECT dep_id FROM empleado)", "SELECT nombre FROM departamento d WHERE EXISTS (SELECT 1 FROM empleado e WHERE e.dep_id = d.id)"),
 ('Con el (+) de Oracle', "SELECT e.nombre, d.nombre FROM empleado e LEFT JOIN departamento d ON d.id = e.dep_id", "SELECT e.nombre, d.nombre FROM empleado e, departamento d WHERE e.dep_id = d.id(+)"),
]
if __name__ == '__main__':
    for titulo, buena, suya in CASOS:
        a = time.time()
        try: n, d, r, qs = busca(DDL, buena, suya)
        except Exception as e: print(f'\n■ {titulo}\n   NO SE HA PODIDO: {type(e).__name__}: {str(e)[:300]}'); continue
        print(f'\n■ {titulo}  ({n} bases de datos, {time.time() - a:.1f} s)')
        if not d: print('   No encuentro ninguna diferencia'); continue
        for t, l in d.items():
            if l: print(f'   {t}: ' + ' | '.join(', '.join(f'{k}={v}' for k, v in f.items() if v is not None or k in ('comision', 'jefe', 'dep_id', 'salario')) for f in l))
        print(f'   la buena da {r[0]}\n   la tuya da  {r[1]}')

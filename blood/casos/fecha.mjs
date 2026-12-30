// js/fecha.blood contra Date, en sitios con cambios de hora distintos y sobre todo cerca de esos cambios.
const SITIOS = ['Europe/Madrid', 'Atlantic/Canary', 'UTC', 'America/New_York', 'Australia/Lord_Howe', 'Asia/Kolkata', 'America/Santiago'];

/** Hace algo con el reloj de otro sitio y vuelve a dejar el que había. */
const en = (f) => (sitio, ...args) => {
  const antes = process.env.TZ;
  process.env.TZ = sitio;
  try { return f(...args); } finally { process.env.TZ = antes; }
};

export const funciones = {
  partes: en((t) => { const d = new Date(t); return [d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds(), d.getDay()]; }),
  momento: en((...a) => new Date(...a).getTime()),
  iso: en((t) => new Date(t).toISOString()),
};

export function* casos({ elige, entero }, cuantos) {
  // Cada media hora de los días de 2026 y 2027 en los que alguno de esos sitios cambia la hora
  for (const z of SITIOS) for (const [a, m, d] of [[2026, 2, 8], [2026, 2, 29], [2026, 3, 5], [2026, 9, 4], [2026, 9, 25], [2026, 10, 1], [2027, 2, 28], [2026, 8, 6]]) {
    for (let media = -4; media < 52; media++) { yield ['momento', z, a, m, d, 0, media * 30, 0, 0]; yield ['partes', z, Date.UTC(a, m, d, 0, media * 30)]; }
  }
  for (const t of [0, -1, 1, 951782400000, 253402300799999, -62167219200000]) for (const f of ['partes', 'iso']) yield [f, 'UTC', t];
  for (let i = 0; i < cuantos; i++) {
    const z = elige(SITIOS), t = entero(Date.UTC(1975, 0), Date.UTC(2100, 0));
    yield ['partes', z, t];
    yield ['iso', z, t];
    yield ['momento', z, entero(1975, 2100), entero(-15, 30), entero(-40, 70), entero(-30, 50), entero(-70, 130), entero(-70, 130), entero(-1500, 2500)];
  }
}

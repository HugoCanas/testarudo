// aduana.mjs contra aduana/: direcciones de todas las redes, sus bordes y cosas que no son direcciones.
import { deQuien } from '../../aduana.mjs';
import { TEXTOS } from '../azar.mjs';

export const funciones = { deQuien };

const BORDES = ['0.0.0.0', '0.255.255.255', '1.0.0.0', '10.0.0.0', '11.0.0.0', '100.63.255.255', '100.64.0.0', '100.127.255.255', '100.128.0.0', '127.0.0.1', '128.0.0.1', '169.253.1.1', '169.254.1.1', '172.15.255.255', '172.16.0.0', '172.31.255.255', '172.32.0.0', '192.0.0.1', '192.0.1.1', '192.168.1.1', '192.169.0.0', '223.255.255.255', '224.0.0.1', '240.0.0.1', '255.255.255.255', '8.8.8.8',
  '::', '::1', '::2', 'fc00::1', 'fdff::1', 'fe00::1', 'fe80::1', 'febf::1', 'fec0::1', 'feff::1', 'ff02::1', 'fbff::1', '2001:db8::1', '::ffff:192.168.1.1', '::ffff:127.0.0.1', '::ffff:8.8.8.8', '::ffff:0:0', '::ffff:a00:1', '64:ff9b::c0a8:101', '64:ff9b::808:808', '64:ff9b::1.2.3.4', '64:ff9b:1::7f00:1', '2002:c0a8:101::', '2002:7f00:1::1', '2002:808:808::', '2002::', '::192.168.1.1', '1:2:3:4:5:6:7:8', 'FE80::ABCD',
  '01.2.3.4', '1.2.3', '1.2.3.4.5', '256.1.1.1', ' 1.2.3.4', '1.2.3.4 ', '[::1]', '[127.0.0.1]', 'fe80::1%eth0', '[fe80::1%25eth0]', '127.1', '0x7f.0.0.1', 'localhost', '::1::', '1::2::3', ':::', '12345::', '[]', '', '%', '::1]', 'a.com'];

export function* casos({ elige, entero, uno }, cuantos) {
  for (const x of [...BORDES, ...TEXTOS]) { yield ['deQuien', x]; yield ['deQuien', `[${x}]`]; yield ['deQuien', `${x}%1`]; }
  const cuatro = () => [elige([0, 10, 100, 127, 169, 172, 192, 224, 240, entero(0, 255)]), elige([0, 16, 31, 64, 127, 168, 254, entero(0, 255)]), entero(0, 255), entero(0, 255)].join('.');
  const trozo = () => elige(['0', '0', 'ffff', '64', 'ff9b', '2002', 'fc00', 'fe80', 'fec0', 'ff00', 'c0a8', '7f00', entero(0, 65535).toString(16), '00001']);
  for (let i = 0; i < cuantos; i++) {
    if (uno() < 0.3) { yield ['deQuien', cuatro()]; continue; }
    const l = Array.from({ length: entero(1, 8) }, trozo);
    if (l.length < 8) l.splice(entero(0, l.length), 0, '');
    let x = l.join(':');
    if (x.startsWith(':')) x = `:${x}`; if (x.endsWith(':')) x = `${x}:`;
    if (uno() < 0.15) x = `${x.replace(/:?[^:]*$/, '')}:${cuatro()}`;
    yield ['deQuien', uno() < 0.2 ? `${elige(['64:ff9b::', '::ffff:'])}${cuatro()}` : x];
  }
}

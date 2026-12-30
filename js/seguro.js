// Nicks ofensivos y marcas imposibles. Lo ajeno se comprueba aquí al llegar; las reglas de Firebase paran lo demás.
const base = v => String(v ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[013457@$!|]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '|': 'i' })[c]), junta = v => v.replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
// en cualquier parte del nick
const DENTRO = 'hijoputa hijodeputa filldeputa hijaputa putamadre gilipolla gilipoya mierda maricon marica bujarra pajillero follar follada follador cabron malparit malparid chupapolla comepolla chupapija chocho conazo mamada porno violador violacion pedofil pederast hitler esvastica subnormal retrasado mongolic negrata sudaca panchito moromierda fuck motherf bitch nigger nigga faggot retard pussy whore penis vagina hentai blowjob dildo suicid terroris splashjet moderador'.split(' ').map(junta);
// solo como palabra entera: dentro de otras son normales (disputa, vehículo, ampolla)
const SOLA = new Set('nazi nazis puta puto putas putos putita putero polla pollas pollon coño cono culo culos teta tetas pene penes verga pija zorra guarra joder jodete follo folla semen caca pedo moro panchi ano anal sida isis cum ass sex sexo dick cock tits slut shit kkk rape rapist porn xxx admin oficial staff collons merda cony puton marikon maricona tonto idiota imbecil'.split(' ').map(x => junta(base(x))));
export const feo = v => { const b = base(v), j = junta(b); return DENTRO.some(x => j.includes(x)) || SOLA.has(j) || b.split(/[^a-z]+/).some(x => x && SOLA.has(junta(x))); };
export const sano = v => feo(v) ? '' : v;
// ni con la moto a tope toda la vuelta se baja de aquí (segundos). Los mismos números están en reglas-firebase.json
export const MINIMO = { bruma: 55, coliseo: 60, selva: 62, parque: 68, venecia: 62 };
const METROS = { bruma: 2052, coliseo: 2129, selva: 2269, parque: 2433, venecia: 2157 };
// ¿la sombra es una vuelta de verdad? doce puntos por segundo, de meta a meta y sin saltos
export function creible(c, t, d) {
  if (!(t >= MINIMO[c]) || Math.abs(d.length - t * 12) > 15 || d[0][6] > 60 || d.at(-1)[6] < METROS[c] - 60) return false; let m = 0, raro = 0;
  for (let i = 1; i < d.length; i++) { const a = d[i - 1], b = d[i], q = Math.hypot(b[0] - a[0], b[2] - a[2]); m += q; if (q > 5) raro++; if (b[6] - a[6] > 80 && a[6] > 60) raro += 3; } return raro <= 12 && m / t < 44;
}

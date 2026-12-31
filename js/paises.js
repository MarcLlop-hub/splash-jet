// Países del nick: código ISO, nombre en español y bandera (emoji: no hay que bajar ninguna imagen).
const COD = 'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BM BN BO BQ BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');
const nombre = (() => { try { const d = new Intl.DisplayNames(['es'], { type: 'region' }); return c => d.of(c) || c; } catch { return c => c; } })();
export const PAISES = Object.fromEntries(COD.map(c => [c, nombre(c)]).sort((a, b) => a[1].localeCompare(b[1], 'es')));
export const paisDe = v => typeof v === 'string' && Object.hasOwn(PAISES, v) ? v : '';
export const bandera = c => paisDe(c) ? String.fromCodePoint(...[...c].map(l => 127397 + l.charCodeAt(0))) : '';
// el del idioma del móvil sale arriba de la lista, para no tener que buscarlo; no se pone solo
export const cercano = () => { try { for (const l of navigator.languages || [navigator.language]) { const c = paisDe(new Intl.Locale(l).region); if (c) return c; } } catch {} return ''; };

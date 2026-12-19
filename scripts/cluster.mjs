// Slår den samme historie på forskellige sprog sammen til én hændelse.
// Ingen oversættelse: sammenligner navne, tal og nøgleord, der først normaliseres
// til fælles stammer (dansk, svensk, norsk, engelsk, tysk).

// Synonymer -> fælles nøgle. Et ord matcher, hvis det starter med en af stammerne,
// eller (ved sammensatte ord, fx "hovedstyrker") ender med en af dem.
const SYN = {
  warn: ['warn', 'advar', 'varna', 'varsl', 'warnt'],
  block: ['block', 'blok', 'blockad', 'isolat', 'isoler'],
  troops: ['troop', 'soldier', 'soldat', 'tropp', 'trupp', 'forces', 'styrke', 'styrkor', 'army', 'armé', 'hær'],
  lifeline: ['lifeline', 'livslinj', 'livlina', 'livlin'],
  logistics: ['logist'],
  buildup: ['buildup', 'build-up', 'oprust', 'upprust', 'opprust', 'reinforc', 'forstærk', 'förstärk', 'forsterk', 'fortif', 'militariz', 'aufrüst'],
  nuclear: ['nuclear', 'nukle', 'atom', 'kärnvap', 'kernevåb', 'atomvåp', 'icbm', 'yars'],
  border: ['border', 'grænse', 'gräns', 'grense', 'grenz', 'frontier'],
  move: ['transfer', 'move', 'flytt', 'redeploy', 'deploy', 'overført', 'förflytt'],
  lack: ['lack', 'mangl', 'sakna', 'mangel'],
  war: ['war', 'krig', 'krieg'],
  drone: ['drone', 'drönar', 'dron'],
  plan: ['plan'],
  general: ['general', 'gerasimov'],
  confront: ['confront', 'konfront'],
  britain: ['brit', 'storbritann', 'england', 'uk'],
  france: ['french', 'fransk', 'france', 'frankrig', 'frankrike'],
  germany: ['german', 'tysk', 'deutsch', 'germany'],
  lithuania: ['lithuan', 'litau', 'litauen', 'lietuv'],
  latvia: ['latvi', 'letland', 'lettland'],
  estonia: ['estoni', 'estland', 'eesti'],
  poland: ['poland', 'polish', 'polen', 'polsk'],
  sweden: ['sweden', 'swedish', 'sverige', 'svensk'],
  finland: ['finland', 'finnish', 'finsk'],
  denmark: ['denmark', 'danish', 'danmark', 'dansk'],
  ukraine: ['ukrain'],
  africa: ['africa', 'afrika'],
  sabotage: ['sabota'],
  cable: ['cable', 'kabel', 'kabl'],
  jamming: ['jamming', 'jammer', 'gps', 'störning', 'forstyrr'],
  tanker: ['tanker', 'tankskib', 'tankfartyg', 'tankskip'],
  shadowfleet: ['shadow', 'skyggefl', 'skuggflott', 'schattenflott', 'skyggefl'],
  board: ['board', 'bordning', 'bording', 'entern'],
  ceasefire: ['ceasefire', 'cease-fire', 'truce', 'våbenhvil', 'vapenvil', 'våpenhvil', 'waffenruh'],
  talks: ['talk', 'negotiat', 'forhandl', 'förhandl'],
  missile: ['missil', 'rakett', 'raket', 'iskander'],
  aircraft: ['aircraft', 'plane', 'fly', 'flyg', 'flugzeug'],
  intel: ['intel', 'efterretn', 'underrättels', 'etterretn', 'spion', 'espion'],
  exercise: ['exercis', 'drill', 'øvelse', 'övning', 'øving'],
  submarine: ['submarin', 'ubåd', 'ubåt', 'u-boot'],
  warship: ['warship', 'krigsskib', 'örlogsfartyg', 'krigsskip', 'frigat', 'corvet', 'korvet'],
  explosion: ['explo', 'eksplo', 'spräng'],
  arrest: ['arrest', 'anholdt', 'gripen', 'pågrebet', 'detain'],
  recruit: ['recruit', 'rekrut', 'rekryt', 'verv'],
  pm: ['prime minister', 'pm', 'premierminister', 'statsminister'],
};
// Ord, der går igen i næsten alle artikler og derfor ikke siger noget om historien.
const COMMON = new Set(['russia', 'russian', 'russisk', 'rusland', 'ryssland', 'rysk', 'russland', 'russere', 'russerne', 'russiske', 'nato', 'natos', 'kaliningrad', 'kaliningrads', 'baltic', 'baltikum', 'østersøen', 'östersjön', 'putin', 'putins', 'kremlin', 'kreml', 'moscow', 'moskva', 'europe', 'europa', 'eu', 'says', 'said', 'siger', 'säger', 'sier', 'new', 'nye', 'ny', 'nya', 'will', 'can', 'kan', 'could', 'may', 'would', 'skal', 'ska', 'vil', 'the', 'and', 'for', 'with', 'from', 'into', 'over', 'after', 'about', 'than', 'that', 'this', 'its', 'their', 'what', 'why', 'how', 'are', 'is', 'was', 'has', 'have', 'been', 'not', 'but', 'more', 'som', 'det', 'den', 'der', 'til', 'med', 'och', 'att', 'och', 'på', 'af', 'av', 'er', 'är', 'om', 'en', 'et', 'ett', 'i', 'og', 'at', 'de', 'ved', 'vid', 'mod', 'mot', 'efter', 'etter', 'fra', 'från', 'har', 'hvad', 'hva', 'vad', 'watch', 'video', 'live', 'news', 'nyheder', 'analysis', 'analyse', 'them', 'some', 'where', 'near', 'within', 'ways', 'needs', 'taken', 'says', 'claims', 'claim', 'up', 'down', 'out', 'also', 'just', 'still', 'only', 'very', 'meget', 'mere', 'flere', 'nu', 'now', 'today', 'idag', 'opinion', 'region', 'regionen', 'military', 'militær', 'militär', 'militære', 'threat', 'trussel', 'hot']);

const deacc = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
const KEYS = Object.entries(SYN).flatMap(([k, arr]) => arr.map(a => [deacc(a.toLowerCase()), k]));

function tokens(title) {
  const t = deacc((title || '').toLowerCase())
    .replace(/(\d)[ .,'](?=\d{3}\b)/g, '$1') // 300,000 / 300.000 / 300 000 -> 300000
    .replace(/\s[-–|]\s[^-–|]{2,40}$/, ''); // " - Medie" til sidst
  const out = new Set();
  for (const w of t.split(/[^a-z0-9æøå]+/).filter(Boolean)) {
    if (/^\d+$/.test(w)) { if (w.length >= 2) out.add('#' + w); continue; }
    if (w.length < 3 || COMMON.has(w)) continue;
    const hit = KEYS.find(([s]) => (s.length < 4 ? w === s : w.startsWith(s)) || (w.length > s.length + 3 && s.length >= 5 && w.endsWith(s)) || (w.length > s.length + 3 && s.length >= 5 && w.includes(s)));
    if (hit) { out.add(hit[1]); continue; }
    if (w.length < 4) continue;
    out.add(w.replace(/c/g, 'k').slice(0, 6));
  }
  return out;
}

// Brede nøgler, der ikke alene beviser, at to artikler handler om det samme.
const GENERIC = new Set(['warn', 'troops', 'move', 'war', 'plan', 'border', 'lack', 'nuclear', 'buildup', 'drone', 'intel', 'aircraft', 'talks', 'missile', 'block', 'pm',
  'britain', 'france', 'germany', 'lithuania', 'latvia', 'estonia', 'poland', 'sweden', 'finland', 'denmark']);

function similar(a, b) {
  const dt = Math.abs(Date.parse(a.ts) - Date.parse(b.ts)) / 36e5;
  if (dt > 36) return false;
  if (a.zone && b.zone && a.zone !== b.zone) return false;
  const A = a._t, B = b._t; let n = 0, strong = 0;
  for (const x of A) if (B.has(x)) { n++; if (!GENERIC.has(x)) strong++; }
  const min = Math.min(A.size, B.size);
  if (!n || !min) return false;
  const near = a.zone && a.zone === b.zone && dt <= 12;
  const ok = (strong >= 1 && n >= 2 && n / min >= 0.4) // fx tal, navne, "livslinje"
    || (strong >= 1 && min === 1 && near)            // korte titler: én stærk fælles nøgle
    || (n >= 2 && n / min >= 0.5 && near);           // samme område, samme halve døgn
  return ok ? strong * 2 + n + n / min : 0;
}

const isDa = e => /[æøå]/i.test(e.titel) && !/(\boch\b|\bför\b|\bhva\b|\så\s|\bikke\b)/i.test(e.titel);
const score = e => (e.sikkerhed === 'bekræftet' ? 10 : 0) + (e.type === 'mil' ? 3 : 0) + (e.type === 'tg' ? -3 : 0) + (isDa(e) ? 4 : 0) + (e.resume ? 2 : 0) + (/^https:/.test(e.url || '') ? 1 : 0);

// Tager en flad liste og returnerer hændelser med `ogsaa` (andre kilder om samme historie).
export function cluster(flat) {
  const items = flat.map(e => ({ ...e, _t: tokens(e.titel) })).sort((a, b) => Date.parse(a.ts) - Date.parse(b.ts));
  const groups = [];
  for (const e of items) {
    // Vælg den gruppe, artiklen ligner mest, ikke bare den første, der passer.
    let best = null, bs = 0;
    for (const g of groups) for (const m of g) { const s = similar(m, e); if (s > bs) { bs = s; best = g; } }
    best ? best.push(e) : groups.push([e]);
  }
  return groups.map(g => {
    const rep = [...g].sort((a, b) => score(b) - score(a) || Date.parse(a.ts) - Date.parse(b.ts))[0];
    const others = g.filter(m => m !== rep);
    const strip = ({ _t, ogsaa, ...r }) => r;
    return {
      ...strip(rep),
      ts: g.reduce((m, x) => (Date.parse(x.ts) < Date.parse(m) ? x.ts : m), rep.ts),
      zone: rep.zone || g.find(m => m.zone)?.zone || '',
      ind: rep.ind || g.find(m => m.ind)?.ind || '',
      scen: [...new Set(g.flatMap(m => m.scen || []))].sort(),
      ogsaa: others.map(strip),
    };
  });
}

// Pakker tidligere sammenlagte hændelser ud igen, så de kan grupperes på ny.
export const flatten = events => events.flatMap(({ ogsaa, ...e }) => [e, ...(ogsaa || [])]);
export const _tokens = tokens;

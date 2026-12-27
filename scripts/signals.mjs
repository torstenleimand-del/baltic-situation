// Målte signaler (ikke nyheder): GPS-jamming fra gpsjam.org og navigationsadvarsler (NAVTEX) for Østersøen.
// Skriver data/signals.json og returnerer hændelser til nyhedslisten, når noget nyt og markant sker.
import fs from 'node:fs';
import { ais, aisEvents, sanctionList, flagOf, ISO } from './ais.mjs';
import { dma, dmaEvents } from './dma.mjs';

const OUT = new URL('../data/signals.json', import.meta.url);
const CELLS = JSON.parse(fs.readFileSync(new URL('../data/h3cells.json', import.meta.url), 'utf8')); // H3-celle -> [lon, lat]
const NAVTEX_URL = 'https://navvarn.sjofartsverket.se/en/Navigationsvarningar/Navtex';
const UA = { 'user-agent': 'baltic-situation-bot/1.0 (+github actions)' };
const log = (...a) => console.log(...a);

// Områdernes midtpunkter [lat, lon] (samme som kortet).
const ZP = { bornholm: [55.13, 14.92], gedser: [54.55, 11.7], straeder: [55.75, 11.0], gotland: [57.45, 18.5], kaliningrad: [54.75, 21.0], baltijsk: [54.65, 19.85], suwalki: [54.1, 23.2], riga: [57.55, 23.6], finske: [59.85, 25.4], finland: [60.3, 23.4], narva: [59.38, 28.19], ostersoen: [56.2, 17.3] };
const ZN = { bornholm: 'Bornholm', gedser: 'Gedser/Femern', straeder: 'De danske stræder', gotland: 'Gotland', kaliningrad: 'Kaliningrad', baltijsk: 'Baltijsk', suwalki: 'Suwałki', riga: 'Rigabugten', finske: 'Den Finske Bugt', finland: 'Finland', narva: 'Narva', ostersoen: 'Østersøen' };
const km = ([la1, lo1], [la2, lo2]) => { const r = Math.PI / 180, a = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); };
const nearest = ll => { let best = ['ostersoen', 1e9]; for (const [k, p] of Object.entries(ZP)) { const d = km(ll, p); if (d < best[1]) best = [k, d]; } return best[1] < 250 ? best[0] : 'ostersoen'; };

async function get(url) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
}

// ---------- GPS-jamming (gpsjam.org, dagligt, bygger på fly der melder dårlig GPS-præcision) ----------
const JAM_ZONES = ['bornholm', 'gotland', 'kaliningrad', 'suwalki', 'riga', 'finske', 'narva', 'gedser'];
async function gpsjam(prev) {
  const manifest = (await get('https://gpsjam.org/data/manifest.csv')).trim().split('\n').slice(1).map(l => l.split(',')[0]).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d));
  const hist = { ...(prev?.hist || {}) };
  // Første gang hentes en uge bagud, så vi har noget at sammenligne med.
  const want = manifest.slice(Object.keys(hist).length ? -2 : -8);
  let cells = prev?.cells || [], date = prev?.date;
  for (const d of want) {
    if (hist[d] && d !== manifest.at(-1)) continue;
    const csv = await get(`https://gpsjam.org/data/merged/${d}-h3_4.csv`);
    const rows = [];
    for (const line of csv.split('\n')) {
      const [hex, good, bad] = line.split(',');
      const ll = CELLS[hex]; if (!ll) continue;
      const g = +good, b = +bad, n = g + b; if (!(n >= 5)) continue;
      rows.push([ll[0], ll[1], b / n, b, n]);
    }
    const z = {};
    for (const k of JAM_ZONES) {
      let b = 0, n = 0;
      for (const [lo, la, , bb, nn] of rows) if (km([la, lo], ZP[k]) < 120) { b += bb; n += nn; }
      z[k] = n >= 20 ? Math.round(1000 * b / n) / 10 : null;
    }
    hist[d] = z;
    if (d === manifest.at(-1)) { date = d; cells = rows.filter(r => r[2] >= 0.02).map(([lo, la, p]) => [lo, la, Math.round(p * 1000) / 10]); }
  }
  for (const d of Object.keys(hist).sort().slice(0, -14)) delete hist[d];
  log('GPSJAM', date, cells.length, 'celler');
  return { date, cells, hist };
}

// Hændelse når et område får markant mere jamming end ugen før (rapportens indikator i11).
function jamEvents(g) {
  const days = Object.keys(g.hist).sort(); const d = days.at(-1); if (!d || days.length < 4) return [];
  const out = [];
  for (const k of JAM_ZONES) {
    const p = g.hist[d][k]; if (p == null || p < 10) continue;
    const before = days.slice(-8, -1).map(x => g.hist[x][k]).filter(v => v != null);
    const avg = before.reduce((a, c) => a + c, 0) / Math.max(1, before.length);
    if (p < 2 * Math.max(avg, 3)) continue;
    out.push({ ts: `${d}T23:00:00.000Z`, titel: `Markant stigning i GPS-forstyrrelser ved ${ZN[k]}: ${p} % af flyene ramt`, resume: `Gennemsnittet de foregående dage var ${avg.toFixed(1)} %. Kilde: gpsjam.org, der bygger på flys egne meldinger om GPS-præcision (døgnet ${d}).`, kilde: 'gpsjam.org (måling)', url: `https://gpsjam.org/?lat=${ZP[k][0]}&lon=${ZP[k][1]}&z=6&date=${d}#${k}`, zone: k, ind: 'i11', scen: ['A', 'B'], via: 'GPS-data', type: 'data' });
  }
  return out;
}

// ---------- Navigationsadvarsler (NAVTEX) via Sjöfartsverket ----------
const MON = { JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5, JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11 };
const dtg = (s, now) => { // "251035 UTC NOV" -> Date (året gættes)
  const m = s.match(/(\d{2})(\d{2})(\d{2})\s*UTC\s*([A-Z]{3})(?:\s*(\d{2,4}))?/); if (!m || MON[m[4]] == null) return null;
  let y = m[5] ? (m[5].length === 2 ? 2000 + +m[5] : +m[5]) : new Date(now).getUTCFullYear();
  let t = Date.UTC(y, MON[m[4]], +m[1], +m[2], +m[3]);
  if (!m[5] && t - now > 200 * 864e5) t = Date.UTC(y - 1, MON[m[4]], +m[1], +m[2], +m[3]);
  if (!m[5] && now - t > 200 * 864e5) t = Date.UTC(y + 1, MON[m[4]], +m[1], +m[2], +m[3]);
  return new Date(t);
};
const ent = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
const FROM = [[/KALININGRAD/, 'Rusland (Kaliningrad)', 'ru'], [/PETERSBURG|RUSSIAN/, 'Rusland (Sankt Petersborg)', 'ru'], [/POLISH/, 'Polen'], [/LITHUANIAN/, 'Litauen'], [/LATVIAN/, 'Letland'], [/ESTONIAN/, 'Estland'], [/FINNISH/, 'Finland'], [/SWEDISH/, 'Sverige'], [/DANISH/, 'Danmark'], [/GERMAN/, 'Tyskland'], [/BALTIC SEA/, 'Fælles for Østersøen']];
const KIND = [[/GNSS|GPS|INTERFERENCE|JAMMING/, 'GPS-forstyrrelser'], [/FIRING|GUNNERY|ROCKET|MISSILE|ARTILLERY/, 'skydeøvelser'], [/SHIPS? EXERCISE/, 'flådeøvelser'], [/SUBMARINE/, 'ubådsaktivitet'], [/MILITARY|NAVAL|EXERCISE/, 'militærøvelse'], [/\bMINES?\b|UNEXPLODED|EXPLOSIVE/, 'miner/ueksploderet ammunition']];

async function navtex(now) {
  const html = await get(NAVTEX_URL);
  const seen = new Map();
  for (const [, p] of html.matchAll(/<p>\s*([\s\S]*?)<\/p>/g)) {
    const head = p.match(/^([^<]*)<br\s*\/?>\s*<b>\s*([\s\S]*?)<\/b>\s*<span[^>]*>([\s\S]*?)<\/span>/); if (!head) continue;
    const issued = dtg(head[1], now); const id = head[2].replace(/\s+/g, ' ').trim(); const text = ent(head[3]).replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n\s*/g, '\n').trim();
    if (!issued || seen.has(id)) continue;
    const kind = (KIND.find(([re]) => re.test(text)) || [])[1]; if (!kind) continue; // kun militært relevante
    const f = FROM.find(([re]) => re.test(id)) || [null, id.replace(/\s*NAV WARN.*/, ''), ''];
    const coords = [...text.matchAll(/(\d{2})-(\d{2}(?:[.,]\d+)?)\s*N\s+0?(\d{2,3})-(\d{2}(?:[.,]\d+)?)\s*E/g)].map(m => [+(+m[3] + parseFloat(m[4].replace(',', '.')) / 60).toFixed(3), +(+m[1] + parseFloat(m[2].replace(',', '.')) / 60).toFixed(3)]);
    const cancel = text.match(/CANCEL (?:THIS MSG|MESSAGE|MSG)\s+(\d{6}\s*UTC\s*[A-Z]{3}(?:\s*\d{2,4})?)/);
    const until = cancel ? dtg(cancel[1], now) : null;
    if (until && until < now) continue;
    const area = (text.match(/AREA[^\n]*?\b([A-Z]{1,3}-\d{1,4})\b/) || [])[1] || '';
    const c = coords.length ? [coords.reduce((a, p) => a + p[1], 0) / coords.length, coords.reduce((a, p) => a + p[0], 0) / coords.length] : null;
    seen.set(id, { id, fra: f[1], ru: f[2] === 'ru', type: kind, area, udstedt: issued.toISOString(), til: until ? until.toISOString() : null, zone: c ? nearest(c) : 'ostersoen', coords, tekst: text.slice(0, 900) });
  }
  const list = [...seen.values()].sort((a, b) => (b.ru - a.ru) || b.udstedt.localeCompare(a.udstedt));
  log('NAVTEX', list.length, 'militære advarsler');
  return list;
}

const dkDate = iso => new Date(iso).toLocaleDateString('da-DK', { day: 'numeric', month: 'short', timeZone: 'UTC' });
function navEvents(list, now) {
  return list.filter(w => now - Date.parse(w.udstedt) < 2 * 864e5).map(w => ({
    ts: w.udstedt,
    titel: `${w.fra} varsler ${w.type}${w.area ? ` i område ${w.area}` : ''}${w.til ? ` til ${dkDate(w.til)}` : ''}`,
    resume: w.tekst.replace(/\n/g, ' ').slice(0, 300),
    kilde: `Navigationsvarsel ${w.id}`, url: `${NAVTEX_URL}#${encodeURIComponent(w.id)}`,
    zone: w.zone, ind: w.type === 'GPS-forstyrrelser' ? 'i11' : '', scen: w.type === 'GPS-forstyrrelser' ? ['A', 'B'] : [], via: 'NAVTEX', type: 'data',
  }));
}

export async function signals() {
  const now = Date.now();
  const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  const out = { opdateret: new Date(now).toISOString(), gpsjam: prev.gpsjam || null, navtex: prev.navtex || [], ais: prev.ais || null, dma: prev.dma ? { ...prev.dma, ny: false } : null };
  const events = [];
  try { out.gpsjam = await gpsjam(prev.gpsjam); events.push(...jamEvents(out.gpsjam)); } catch (e) { log('GPSJAM fejl', e.message); }
  try { out.navtex = await navtex(now); events.push(...navEvents(out.navtex, now)); } catch (e) { log('NAVTEX fejl', e.message); }
  try { out.ais = await ais(prev.ais); events.push(...aisEvents(out.ais)); } catch (e) { log('AIS fejl', e.message); out.ais = prev.ais || null; }
  try { out.dma = await dma(out.dma, await sanctionList(), flagOf, ISO); events.push(...dmaEvents(out.dma)); } catch (e) { log('DMA fejl', e.message); }
  fs.writeFileSync(OUT, JSON.stringify(out));
  return events;
}

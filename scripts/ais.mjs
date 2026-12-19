// Skyggeflåden via AIS: skibspositioner krydstjekket mod OpenSanctions' liste over sanktionerede
// og mistænkte skyggeflåde-skibe (maritime-datasættet, gratis til ikke-kommerciel brug).
// Kilder: Digitraffic (Finland, gratis, uden nøgle: nordlige Østersø og Den Finske Bugt)
// og, hvis miljøvariablen AISSTREAM_KEY er sat, aisstream.io for hele Østersøen.
import fs from 'node:fs';

const LIST = new URL('../data/sanctioned_vessels.json', import.meta.url);
const CACHE = new URL('../data/ais_cache.json', import.meta.url);
const UA = { 'user-agent': 'baltic-situation-bot/1.0', 'Digitraffic-User': 'baltic-situation' };
const log = (...a) => console.log(...a);
const BBOX = { s: 53.3, w: 9.3, n: 60.9, e: 31.2 }; // kortets udsnit
const inBox = (lat, lon) => lat >= BBOX.s && lat <= BBOX.n && lon >= BBOX.w && lon <= BBOX.e;

async function get(url, json = true) {
  const r = await fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return json ? r.json() : r.text();
}

// ---------- Sanktionsliste (hentes højst én gang i døgnet) ----------
const LISTS = [[/^eu_/, 'EU'], [/^us_/, 'USA'], [/^gb_/, 'UK'], [/^ua_/, 'Ukraine'], [/^ch_/, 'Schweiz'], [/^ca_/, 'Canada'], [/^au_/, 'Australien'], [/^nz_/, 'New Zealand'], [/^jp_/, 'Japan']];
function csvRows(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
async function sanctionList() {
  const old = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : null;
  if (old && Date.now() - Date.parse(old.opdateret) < 864e5) return old;
  try {
    const idx = await get('https://data.opensanctions.org/datasets/latest/maritime/index.json');
    const url = idx.resources.find(r => r.name === 'maritime.csv').url;
    const [head, ...rows] = csvRows(await get(url, false));
    const col = Object.fromEntries(head.map((h, i) => [h, i]));
    const imo = {};
    for (const r of rows) {
      if (r[col.type] !== 'VESSEL') continue;
      const risk = r[col.risk] || ''; const n = +(r[col.imo] || '').replace(/\D/g, '');
      const s = /sanction/.test(risk), x = /mare\.shadow/.test(risk);
      if (!n || (!s && !x)) continue;
      const lists = [...new Set((r[col.datasets] || '').split(';').map(d => (LISTS.find(([re]) => re.test(d)) || [])[1]).filter(Boolean))];
      imo[n] = [r[col.caption], s ? 's' : 'x', lists.join(', '), (r[col.flag] || '').split(';')[0], (r[col.id] || '')];
    }
    log('Sanktionsliste', Object.keys(imo).length, 'skibe');
    const out = { opdateret: new Date().toISOString(), kilde: 'OpenSanctions maritime (CC BY-NC 4.0)', imo };
    fs.writeFileSync(LIST, JSON.stringify(out));
    return out;
  } catch (e) { log('Sanktionsliste fejl', e.message); return old || { imo: {} }; }
}

// ---------- Flag ud fra MMSI (de første tre cifre) ----------
const MID = { 273: 'Rusland', 626: 'Gabon', 613: 'Cameroun', 616: 'Comorerne', 620: 'Comorerne', 667: 'Sierra Leone', 518: 'Cookøerne', 511: 'Palau', 572: 'Tuvalu', 576: 'Vanuatu', 577: 'Vanuatu',
  341: 'Saint Kitts og Nevis', 312: 'Belize', 314: 'Barbados', 375: 'Saint Vincent', 376: 'Saint Vincent', 377: 'Saint Vincent', 671: 'Togo', 457: 'Mongoliet', 621: 'Djibouti', 674: 'Tanzania', 677: 'Tanzania', 610: 'Benin', 422: 'Iran', 657: 'Nigeria', 636: 'Liberia', 637: 'Liberia',
  538: 'Marshalløerne', 351: 'Panama', 352: 'Panama', 353: 'Panama', 354: 'Panama', 355: 'Panama', 356: 'Panama', 357: 'Panama', 370: 'Panama', 371: 'Panama', 372: 'Panama', 373: 'Panama', 374: 'Panama',
  209: 'Cypern', 210: 'Cypern', 212: 'Cypern', 215: 'Malta', 229: 'Malta', 248: 'Malta', 249: 'Malta', 256: 'Malta', 237: 'Grækenland', 239: 'Grækenland', 240: 'Grækenland', 241: 'Grækenland', 271: 'Tyrkiet',
  477: 'Hongkong', 563: 'Singapore', 564: 'Singapore', 565: 'Singapore', 566: 'Singapore', 304: 'Antigua og Barbuda', 305: 'Antigua og Barbuda', 230: 'Finland', 276: 'Estland', 275: 'Letland', 277: 'Litauen',
  211: 'Tyskland', 218: 'Tyskland', 219: 'Danmark', 220: 'Danmark', 265: 'Sverige', 266: 'Sverige', 257: 'Norge', 258: 'Norge', 259: 'Norge', 261: 'Polen', 244: 'Holland', 245: 'Holland', 246: 'Holland',
  232: 'Storbritannien', 233: 'Storbritannien', 234: 'Storbritannien', 235: 'Storbritannien', 412: 'Kina', 413: 'Kina', 414: 'Kina', 470: 'Emiraterne', 471: 'Emiraterne', 419: 'Indien', 525: 'Indonesien', 533: 'Malaysia', 548: 'Filippinerne', 574: 'Vietnam', 403: 'Saudi-Arabien', 466: 'Qatar', 408: 'Bahrain', 461: 'Oman' };
const ISO = { ru: 'Rusland', ga: 'Gabon', cm: 'Cameroun', km: 'Comorerne', sl: 'Sierra Leone', ck: 'Cookøerne', pw: 'Palau', tv: 'Tuvalu', vu: 'Vanuatu', kn: 'Saint Kitts og Nevis', bz: 'Belize', bb: 'Barbados', vc: 'Saint Vincent', tg: 'Togo', mn: 'Mongoliet', dj: 'Djibouti', tz: 'Tanzania', bj: 'Benin', ir: 'Iran', lr: 'Liberia', mh: 'Marshalløerne', pa: 'Panama', cy: 'Cypern', mt: 'Malta', gr: 'Grækenland', hk: 'Hongkong', sg: 'Singapore', ag: 'Antigua og Barbuda', st: 'São Tomé', gq: 'Ækvatorialguinea', gm: 'Gambia', mw: 'Malawi', bo: 'Bolivia', sz: 'Eswatini', ae: 'Emiraterne', in: 'Indien', cn: 'Kina', tr: 'Tyrkiet', gn: 'Guinea', gw: 'Guinea-Bissau', ht: 'Haiti', hn: 'Honduras', kh: 'Cambodja', kp: 'Nordkorea', sy: 'Syrien', ve: 'Venezuela', cu: 'Cuba', mv: 'Maldiverne', ws: 'Samoa', to: 'Tonga', ki: 'Kiribati', fj: 'Fiji' };
const flagOf = mmsi => MID[String(mmsi).slice(0, 3)] || '';

// ---------- Digitraffic (Finland) ----------
async function digitraffic() {
  const [loc, meta] = await Promise.all([get('https://meri.digitraffic.fi/api/ais/v1/locations'), get('https://meri.digitraffic.fi/api/ais/v1/vessels')]);
  const m = new Map(meta.map(v => [v.mmsi, v]));
  const out = [];
  for (const f of loc.features || []) {
    const [lon, lat] = f.geometry.coordinates; const p = f.properties; const v = m.get(f.mmsi) || {};
    if (!inBox(lat, lon) || Date.now() - p.timestampExternal > 6 * 36e5) continue;
    out.push({ mmsi: f.mmsi, imo: v.imo || 0, navn: (v.name || '').trim(), type: v.shipType || 0, dest: (v.destination || '').trim(), lat, lon, sog: p.sog, cog: p.cog, nav: p.navStat, ts: new Date(p.timestampExternal).toISOString(), via: 'Digitraffic' });
  }
  log('AIS Digitraffic', out.length, 'skibe');
  return out;
}

// ---------- aisstream.io (valgfri, kræver gratis nøgle i GitHub-secret AISSTREAM_KEY) ----------
async function aisstream(cache, seconds = 75) {
  const key = process.env.AISSTREAM_KEY; if (!key) return [];
  if (typeof WebSocket === 'undefined') { log('aisstream: Node mangler WebSocket (brug Node 22)'); return []; }
  const pos = new Map();
  await new Promise(resolve => {
    const ws = new WebSocket('wss://stream.aisstream.io/v0/stream');
    const stop = setTimeout(() => { try { ws.close(); } catch {} resolve(); }, seconds * 1000);
    ws.onopen = () => ws.send(JSON.stringify({ APIKey: key, BoundingBoxes: [[[BBOX.s, BBOX.w], [BBOX.n, BBOX.e]]], FilterMessageTypes: ['PositionReport', 'ShipStaticData'] }));
    ws.onerror = e => { log('aisstream fejl', e.message || 'forbindelse'); clearTimeout(stop); resolve(); };
    ws.onclose = () => { clearTimeout(stop); resolve(); };
    ws.onmessage = async ev => {
      try {
        const txt = typeof ev.data === 'string' ? ev.data : await new Response(ev.data).text();
        const j = JSON.parse(txt); const md = j.MetaData || {}; const mmsi = md.MMSI;
        if (j.MessageType === 'ShipStaticData') { const s = j.Message.ShipStaticData; cache[mmsi] = { imo: s.ImoNumber || 0, navn: (s.Name || '').trim(), type: s.Type || 0, dest: (s.Destination || '').trim() }; }
        else if (j.MessageType === 'PositionReport') { const p = j.Message.PositionReport; pos.set(mmsi, { mmsi, lat: md.latitude, lon: md.longitude, sog: p.Sog, cog: p.Cog, nav: p.NavigationalStatus, ts: new Date().toISOString(), via: 'aisstream' }); }
      } catch {}
    };
  });
  const out = [...pos.values()].map(p => ({ imo: 0, navn: '', type: 0, dest: '', ...(cache[p.mmsi] || {}), ...p }));
  log('AIS aisstream', out.length, 'skibe');
  return out;
}

const ZP = { bornholm: [55.13, 14.92], kabel: [55.32, 14.4] };
const km = ([la1, lo1], [la2, lo2]) => { const r = Math.PI / 180, a = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); };
const AREAS = [['Den Finske Bugt', (la, lo) => la > 59.2 && lo > 22.5], ['Bornholm', (la, lo) => km([la, lo], ZP.bornholm) < 60], ['Danske farvande', (la, lo) => lo < 13 && la > 54.3], ['Kaliningrad', (la, lo) => la < 55.6 && lo > 19 && lo < 22]];

export async function ais(prev) {
  const list = await sanctionList();
  const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
  let ships = [];
  try { ships.push(...await digitraffic()); } catch (e) { log('AIS Digitraffic fejl', e.message); }
  try { ships.push(...await aisstream(cache)); } catch (e) { log('AIS aisstream fejl', e.message); }
  // Behold MMSI -> IMO/navn fra aisstream, så næste kørsel kan genkende skibe uden statiske data.
  const keep = Object.entries(cache).slice(-20000); fs.writeFileSync(CACHE, JSON.stringify(Object.fromEntries(keep)));
  const byMmsi = new Map(); for (const s of ships) { const o = byMmsi.get(s.mmsi); if (!o || s.ts > o.ts) byMmsi.set(s.mmsi, { ...o, ...s, imo: s.imo || o?.imo || 0, navn: s.navn || o?.navn || '' }); }
  const tankers = [...byMmsi.values()].filter(s => s.type >= 80 && s.type <= 89).length;
  const flagged = [];
  for (const s of byMmsi.values()) {
    const hit = list.imo[s.imo]; if (!hit) continue;
    flagged.push({ mmsi: s.mmsi, imo: s.imo, navn: s.navn || hit[0], status: hit[1] === 's' ? 'sanktioneret' : 'skyggeflåde', lister: hit[2], flag: flagOf(s.mmsi) || ISO[hit[3]] || (hit[3] || '').toUpperCase(), tanker: s.type >= 80 && s.type <= 89,
      lat: +s.lat.toFixed(4), lon: +s.lon.toFixed(4), sog: s.sog != null && s.sog < 40 ? s.sog : null, cog: s.cog, nav: s.nav, dest: s.dest, ts: s.ts, via: s.via, os: hit[4] ? `https://www.opensanctions.org/entities/${hit[4]}/` : '' });
  }
  flagged.sort((a, b) => (b.status === 'sanktioneret') - (a.status === 'sanktioneret') || a.navn.localeCompare(b.navn));
  const omr = Object.fromEntries(AREAS.map(([n, f]) => [n, flagged.filter(s => f(s.lat, s.lon)).length]));
  const day = new Date().toISOString().slice(0, 10);
  const hist = { ...(prev?.hist || {}) }; hist[day] = Math.max(hist[day] || 0, flagged.length);
  for (const d of Object.keys(hist).sort().slice(0, -30)) delete hist[d];
  const kilder = [...new Set(ships.map(s => s.via))];
  log('AIS flaget', flagged.length, 'af', byMmsi.size, 'skibe');
  return { opdateret: new Date().toISOString(), kilder, dækning: kilder.includes('aisstream') ? 'hele Østersøen' : 'nordlige Østersø og Den Finske Bugt', skibe: byMmsi.size, tankskibe: tankers, omraader: omr, hist, flagged };
}

// Hændelser: flaget skib tæt på Bornholm eller strømkablet (rapportens fokus), højst én pr. skib pr. døgn.
export function aisEvents(a) {
  const day = new Date().toISOString().slice(0, 10);
  return (a.flagged || []).filter(s => km([s.lat, s.lon], ZP.bornholm) < 40 || km([s.lat, s.lon], ZP.kabel) < 15).map(s => ({
    ts: s.ts, titel: `${s.status === 'sanktioneret' ? 'Sanktioneret' : 'Mistænkt skyggeflåde-'}skib ${s.navn} ved Bornholm (${s.sog ?? '?'} knob)`,
    resume: `${s.flag ? 'Flag: ' + s.flag + '. ' : ''}${s.lister ? 'På sanktionslister: ' + s.lister + '. ' : ''}Destination: ${s.dest || 'ukendt'}. Position fra AIS (${s.via}).`,
    kilde: 'AIS-position (måling)', url: `${s.os || 'https://www.opensanctions.org/'}#${s.mmsi}-${day}`, zone: km([s.lat, s.lon], ZP.kabel) < 15 ? 'kabel' : 'bornholm', ind: 'i9', scen: ['A', 'E'], via: 'AIS', type: 'data',
  }));
}

// Skyggeflåden i danske farvande ud fra Søfartsstyrelsens AIS-data.
// Søfartsstyrelsen lægger én zip-fil pr. døgn ud (ca. 550 MB, ca. 3 døgn forsinket) på aisdata.ais.dk.
// Vi henter kun den nyeste fil, når den er ny, læser den som strøm (curl | funzip) og gemmer kun skibe fra listerne.
import { spawn } from 'node:child_process';
import readline from 'node:readline';

const BUCKET = 'http://aisdata.ais.dk.s3.eu-central-1.amazonaws.com';
const log = (...a) => console.log(...a);
const BORNHOLM = [55.13, 14.92], KABEL = [55.32, 14.4];
const km = ([la1, lo1], [la2, lo2]) => { const r = Math.PI / 180, a = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); };

async function newestFile(after) {
  const r = await fetch(`${BUCKET}/?list-type=2&start-after=aisdk-${after}`, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const keys = [...(await r.text()).matchAll(/<Key>(aisdk-(\d{4}-\d{2}-\d{2})\.zip)<\/Key>/g)].map(m => [m[1], m[2]]);
  return keys.sort((a, b) => a[1].localeCompare(b[1])).at(-1) || null;
}

// "24/12/2026 13:05:00" -> ISO
const iso = s => { const [d, t] = s.split(' '); const [dd, mm, yy] = d.split('/'); return `${yy}-${mm}-${dd}T${t}Z`; };

async function scan(file, list) {
  const pos = new Map(), meta = new Map(); let rows = 0;
  const sh = spawn('bash', ['-o', 'pipefail', '-c', `curl -sf --max-time 900 "${BUCKET}/${file}" | funzip`]);
  const rl = readline.createInterface({ input: sh.stdout, crlfDelay: Infinity });
  for await (const line of rl) {
    rows++;
    if (line[0] === '#') continue;
    const c = line.split(',');
    const mmsi = c[2], lat = +c[3], lon = +c[4];
    if (c[10] && c[10] !== 'Unknown') { const imo = +c[10].replace(/\D/g, ''); if (imo) { const m = meta.get(mmsi) || {}; m.imo = imo; if (c[12]) m.navn = c[12]; if (c[13] && c[13] !== 'Undefined') m.type = c[13]; if (c[19] && c[19] !== 'Unknown') m.dest = c[19]; meta.set(mmsi, m); } }
    if (!lat || !lon || Math.abs(lat) > 90 || lat < 53 || lat > 59) continue;
    // Højst ét punkt pr. skib pr. 10 minutter.
    const t = c[0].slice(11, 15); // "HH:M"
    let p = pos.get(mmsi); if (!p) pos.set(mmsi, p = new Map());
    if (!p.has(t)) p.set(t, [lat, lon, c[7] === '' ? null : +c[7], iso(c[0])]);
  }
  const code = await new Promise(r => sh.on('close', r));
  if (code) throw new Error('download/unzip fejl ' + code);
  log('DMA', file, rows, 'linjer', pos.size, 'skibe');
  const flagged = [];
  for (const [mmsi, m] of meta) {
    const hit = list.imo[m.imo]; const p = pos.get(mmsi); if (!hit || !p) continue;
    const pts = [...p.values()].sort((a, b) => a[3].localeCompare(b[3]));
    let minB = Infinity, minK = Infinity, stilleKabel = 0, nearTs = null;
    for (const [la, lo, sog, ts] of pts) {
      const b = km([la, lo], BORNHOLM), k = km([la, lo], KABEL);
      if (b < minB) { minB = b; nearTs = ts; } if (k < minK) minK = k;
      if (k < 15 && sog != null && sog < 1) stilleKabel += 10;
    }
    const last = pts.at(-1);
    flagged.push({ mmsi: +mmsi, imo: m.imo, navn: m.navn || hit[0], status: hit[1] === 's' ? 'sanktioneret' : 'skyggeflåde', lister: hit[2], flagIso: hit[3] || '', tanker: /tanker/i.test(m.type || ''), dest: m.dest || '',
      spor: pts.filter((_, i) => i % 3 === 0 || i === pts.length - 1).map(([la, lo]) => [+la.toFixed(3), +lo.toFixed(3)]),
      sidst: { lat: last[0], lon: last[1], sog: last[2] != null && last[2] < 40 ? last[2] : null, ts: last[3] },
      kmBornholm: Math.round(minB), kmKabel: Math.round(minK), tidBornholm: nearTs, minStilleVedKabel: stilleKabel, os: hit[4] ? `https://www.opensanctions.org/entities/${hit[4]}/` : '' });
  }
  flagged.sort((a, b) => a.kmBornholm - b.kmBornholm);
  return { skibe: pos.size, flagged };
}

// Kører kun, når der ligger en nyere døgnfil end den, vi har.
export async function dma(prev, list, flagOf, ISO) {
  const have = prev?.dato || '2000-01-01';
  const f = await newestFile(have);
  if (!f || f[1] <= have) return prev;
  const r = await scan(f[0], list);
  for (const s of r.flagged) { s.flag = flagOf(s.mmsi) || ISO[s.flagIso] || s.flagIso.toUpperCase(); delete s.flagIso; }
  const hist = { ...(prev?.hist || {}) }; hist[f[1]] = { i_alt: r.flagged.length, bornholm: r.flagged.filter(s => s.kmBornholm < 40).length };
  for (const d of Object.keys(hist).sort().slice(0, -30)) delete hist[d];
  log('DMA flaget', r.flagged.length, 'heraf ved Bornholm', hist[f[1]].bornholm);
  return { dato: f[1], hentet: new Date().toISOString(), kilde: 'Søfartsstyrelsen (aisdata.ais.dk)', skibe: r.skibe, hist, flagged: r.flagged, ny: true };
}

// Hændelser: ét samlet indlæg pr. døgn om skibe fra listerne ved Bornholm (rutinepassager),
// og et særskilt indlæg for hvert skib, der lå stille inden for 15 km af strømkablet.
const art = s => s.status === 'sanktioneret' ? 'sanktioneret skib' : 'mistænkt skyggeflådeskib';
export function dmaEvents(d) {
  if (!d?.flagged) return []; // samme titel genbruges, så gentagne kørsler ikke giver dubletter
  const dag = new Date(d.dato).toLocaleDateString('da-DK', { day: 'numeric', month: 'long' });
  const near = d.flagged.filter(s => s.kmBornholm < 40);
  const url = s => `${s.os || 'https://www.opensanctions.org/'}#dma-${s.mmsi}-${d.dato}`;
  const ev = [];
  if (near.length) ev.push({
    ts: `${d.dato}T22:59:00Z`,
    titel: `${near.length} ${near.length === 1 ? art(near[0]) : 'skibe fra skyggeflåden eller sanktionslisterne'} passerede Bornholm ${dag}`,
    resume: near.map(s => `${s.navn} (${s.flag || 'ukendt flag'}, ${s.kmBornholm} km fra øen, mod ${s.dest || 'ukendt'})`).join('; ') + `. I alt ${d.flagged.length} skibe fra listerne i danske farvande. Fra Søfartsstyrelsens AIS-data, ca. 3 døgn forsinket.`,
    kilde: 'Søfartsstyrelsen AIS (måling)', url: `https://www.opensanctions.org/#dma-bornholm-${d.dato}`,
    zone: 'bornholm', ind: 'i9', scen: ['A', 'E'], via: 'AIS', type: 'data',
  });
  for (const s of d.flagged.filter(s => s.minStilleVedKabel >= 30)) ev.push({
    ts: s.tidBornholm || `${d.dato}T12:00:00Z`,
    titel: `${art(s)[0].toUpperCase() + art(s).slice(1)} ${s.navn} lå stille ved strømkablet til Bornholm ${dag}`,
    resume: `Lå stille i ca. ${s.minStilleVedKabel} minutter inden for 15 km af kablet. ${s.flag ? 'Flag: ' + s.flag + '. ' : ''}${s.lister ? 'På sanktionslister: ' + s.lister + '. ' : ''}Destination: ${s.dest || 'ukendt'}. Fra Søfartsstyrelsens AIS-data, ca. 3 døgn forsinket.`,
    kilde: 'Søfartsstyrelsen AIS (måling)', url: url(s), zone: 'kabel', ind: 'i9', scen: ['A', 'E'], via: 'AIS', type: 'data',
  });
  return ev;
}

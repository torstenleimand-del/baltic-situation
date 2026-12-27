// Henter nyheder fra Google News RSS, GDELT og direkte RSS, sorterer dem efter
// områder og indikatorer og skriver data/events.json. Kræver Node 20+, ingen pakker.
import fs from 'node:fs';
import { cluster, flatten } from './cluster.mjs';
import { signals } from './signals.mjs';
import { GOOGLE_NEWS, GN_QUERIES, GDELT_QUERY, RSS, MIL_RSS, MIL_SITES, TELEGRAM, TG_CHANNELS, TRANSLATE, ZONES, INDICATORS, GLOBAL_OK, AIRSPACE, NOISE, SECURITY, KEEP_DAYS } from './config.mjs';

const OUT = new URL('../data/events.json', import.meta.url);
const MANUAL = new URL('../data/manual.json', import.meta.url);
const UA = { 'user-agent': 'baltic-situation-bot/1.0 (+github actions)' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(...a);

const decode = s => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
const strip = s => decode(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i')); return m ? m[1] : ''; };

async function get(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(20000) });
      if (r.status === 429) { await sleep(6000 * (i + 1)); continue; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text();
    } catch (e) { if (i === tries - 1) throw e; await sleep(2000); }
  }
  throw new Error('rate limited');
}

function parseRss(xml, source) {
  return [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)].map(([it]) => {
    let title = strip(tag(it, 'title'));
    let kilde = strip(tag(it, 'source')) || source;
    // Google News: "Overskrift - Medie"
    if (source === 'Google News') { const m = title.match(/^(.*) - ([^-]{2,60})$/); if (m) { title = m[1]; kilde = kilde === source ? m[2] : kilde; } }
    const desc = source === 'Google News' ? '' : strip(tag(it, 'description')).slice(0, 400);
    const ts = new Date(strip(tag(it, 'pubDate')) || strip(tag(it, 'dc:date')) || Date.now());
    return { titel: title, resume: desc, kilde, url: strip(tag(it, 'link')), ts: isNaN(ts) ? new Date().toISOString() : ts.toISOString(), via: source };
  });
}

async function googleNews() {
  if (!GOOGLE_NEWS) return [];
  const out = [];
  const loc = { fi: 'hl=fi&gl=FI&ceid=FI:fi', en: 'hl=en-US&gl=US&ceid=US:en', da: 'hl=da&gl=DK&ceid=DK:da', sv: 'hl=sv&gl=SE&ceid=SE:sv' };
  for (const [q, l] of GN_QUERIES) {
    try {
      const xml = await get(`https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:' + (process.env.GN_WINDOW || '1d'))}&${loc[l]}`);
      const items = parseRss(xml, 'Google News'); out.push(...items); log('GN', q, items.length);
    } catch (e) { log('GN fejl', q, e.message); }
    await sleep(1200);
  }
  return out;
}

async function gdelt() {
  try {
    const u = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(GDELT_QUERY)}&mode=artlist&format=json&timespan=24h&maxrecords=100&sort=datedesc`;
    const j = JSON.parse(await get(u, 4));
    const items = (j.articles || []).map(a => {
      const s = a.seendate || ''; const ts = s ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}Z` : new Date().toISOString();
      return { titel: a.title || '', resume: '', kilde: a.domain || 'GDELT', url: a.url, ts, via: 'GDELT' };
    });
    log('GDELT', items.length); return items;
  } catch (e) { log('GDELT fejl', e.message); return []; }
}

async function rss() {
  const out = [];
  for (const [name, url] of RSS) {
    try { const items = parseRss(await get(url), name); out.push(...items); log('RSS', name, items.length); }
    catch (e) { log('RSS fejl', name, e.message); }
  }
  return out;
}

// Officielle militære kilder: direkte RSS + Google News afgrænset til myndighedens domæne.
async function military() {
  const out = [];
  for (const [name, url] of MIL_RSS) {
    try { const items = parseRss(await get(url), name).map(e => ({ ...e, type: 'mil' })); out.push(...items); log('MIL', name, items.length); }
    catch (e) { log('MIL fejl', name, e.message); }
  }
  const loc = { fi: 'hl=fi&gl=FI&ceid=FI:fi', en: 'hl=en-US&gl=US&ceid=US:en', da: 'hl=da&gl=DK&ceid=DK:da', sv: 'hl=sv&gl=SE&ceid=SE:sv' };
  for (const [name, site, l, type = 'mil'] of MIL_SITES) {
    try {
      const xml = await get(`https://news.google.com/rss/search?q=${encodeURIComponent(`site:${site} when:1d`)}&${loc[l]}`);
      const items = parseRss(xml, 'Google News').map(e => ({ ...e, kilde: name, type, via: type === 'mil' ? 'Militær kilde' : 'Analyse' }));
      out.push(...items); log('MIL', name, items.length);
    } catch (e) { log('MIL fejl', name, e.message); }
    await sleep(1200);
  }
  return out;
}

// Offentlige Telegram-kanaler via webvisningen t.me/s/<kanal> (de ca. 20 seneste beskeder).
async function telegram() {
  if (!TELEGRAM) return [];
  const out = [];
  for (const [ch, name, kind] of TG_CHANNELS) {
    try {
      const html = await get(`https://t.me/s/${ch}`);
      const posts = html.split('data-post="').slice(1).map(part => {
        const id = part.slice(0, part.indexOf('"'));
        const tm = part.match(/<time[^>]*datetime="([^"]+)"/);
        const tx = part.match(/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/);
        if (!tm || !tx || !/^[\w]+\/\d+$/.test(id)) return null;
        const text = strip(tx[1].replace(/<br\s*\/?>/gi, '. '));
        if (text.length < 25) return null;
        // Første sætning som overskrift.
        const first = (text.match(/^(.{25,220}?[.!?])(\s|$)/) || [, text.slice(0, 200)])[1].replace(/\.\s*\.$/, '.').trim();
        return { titel: first, resume: text.slice(0, 400), full: text.slice(0, 3000), orig: first, kilde: `${name} (Telegram)`, kildetype: kind, url: `https://t.me/${id}`, ts: new Date(tm[1]).toISOString(), via: 'Telegram', type: 'tg' };
      }).filter(Boolean);
      out.push(...posts); log('TG', ch, posts.length);
    } catch (e) { log('TG fejl', ch, e.message); }
    await sleep(800);
  }
  return out;
}

// Oversætter korte tekster til dansk. Returnerer null, hvis kvoten er brugt eller noget fejler.
async function translate(text) {
  const src = /[іїєґ]/i.test(text) ? 'uk' : /[а-яё]/i.test(text) ? 'ru' : null;
  if (!TRANSLATE || !src) return null;
  try {
    const j = JSON.parse(await get(`https://api.mymemory.translated.net/get?langpair=${src}|da&q=${encodeURIComponent(text.slice(0, 450))}`, 1));
    const t = j?.responseData?.translatedText;
    if (j.quotaFinished || j.responseStatus !== 200 || !t || /MYMEMORY WARNING|QUERY LENGTH/i.test(t)) return null;
    return decode(t).replace(/\s+([,.!?:;])/g, '$1').replace(/([«„])\s+/g, '$1').replace(/\s{2,}/g, ' ').trim();
  } catch { return null; }
}

function classify(e) {
  const text = e.full || `${e.titel} ${e.resume}`;
  if (!e.titel || NOISE.test(text)) return null;
  const zone = (ZONES.find(([, re]) => re.test(text)) || [''])[0];
  const hits = INDICATORS.filter(([, re]) => re.test(text));
  const ind = hits[0]?.[0] || '';
  if (!zone && !hits.some(([id]) => GLOBAL_OK.includes(id)) && !AIRSPACE.test(text)) return null;
  // Uden område skal artiklen handle om Rusland/Ukraine/Nato (ellers fanges fx våbenhviler i Mellemøsten).
  if (!zone && !/ukrain|russ|rusland|ryssland|kreml|putin|zelensk|moskva|moscow|nato|eston|estland|eesti|latvi|letland|lettland|lithuan|litau|liettu|balti|finland|finnish|finsk|suomi|sverige|sweden|swedish|svensk|danmark|denmark|danish|dansk|poland|polen|polish|polsk|россi|росси|украин|україн|кремл|путин/iu.test(text)) return null;
  if (zone && !hits.length && !SECURITY.test(text)) return null;
  if (e.type === 'tg' && !zone) return null; // Telegram: kun beskeder om vores område
  const scen = [...new Set(hits.flatMap(h => h[2]))].sort();
  return { ...e, zone, ind, scen };
}

const norm = s => (s || '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 70);
const idOf = e => e.ts.slice(0, 10).replace(/-/g, '') + '-' + norm(e.titel).replace(/ /g, '-').slice(0, 50);

async function main() {
  const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { events: [] };
  const manual = fs.existsSync(MANUAL) ? JSON.parse(fs.readFileSync(MANUAL, 'utf8')) : [];
  const fetched = [...await googleNews(), ...await gdelt(), ...await rss(), ...await military(), ...await telegram(), ...await signals()];
  const now = Date.now(), cutoff = now - KEEP_DAYS * 864e5;

  const seen = new Map();
  // Gamle hændelser køres gennem filteret igen, så rettelser i søgeordene også fjerner tidligere fejlfund.
  let dropped = 0;
  for (const e of flatten(old.events || [])) {
    if (!e.type && e.via !== 'Claude' && e.sikkerhed !== 'bekræftet' && !classify(e)) { dropped++; continue; }
    seen.set(norm(e.titel), e);
  }
  if (dropped) log('Fjernet ved genkontrol', dropped);
  let added = 0;
  for (const raw of fetched) {
    const t = Date.parse(raw.ts); if (!(t > now - 864e5 * (raw.type === 'data' ? 7 : 2)) || t > now + 36e5) continue; // kun friske (målinger må være op til en uge gamle, fx Søfartsstyrelsens forsinkede AIS)
    const e = raw.type === 'data' ? raw : classify(raw); if (!e) continue; // målte data er allerede sorteret
    const k = norm(e.titel); if (seen.has(k)) continue;
    if ([...seen.values()].some(x => x.url && x.url === e.url)) continue;
    seen.set(k, { id: idOf(e), ts: e.ts, titel: e.titel, resume: e.resume, kilde: e.kilde, url: /^https:\/\//.test(e.url) ? e.url : '', zone: e.zone, scen: e.scen, ind: e.ind, sikkerhed: 'ubekræftet', via: e.via, tilfoejet: new Date().toISOString(),
      ...(e.type ? { type: e.type } : {}), ...(e.kildetype ? { kildetype: e.kildetype } : {}), ...(e.orig ? { orig: e.orig } : /[а-яё]/i.test(e.titel) ? { orig: e.titel } : {}) });
    added++;
  }
  // Oversæt Telegram-beskeder, der endnu ikke er oversat (højst 15 pr. kørsel for at spare kvoten).
  let tr = 0;
  for (const e of seen.values()) {
    if (tr >= 15) break;
    if (!e.orig && /[а-яёіїєґ]/i.test(e.titel || '')) e.orig = e.titel;
    if (e.oversat || !e.orig || !/[а-яёіїєґ]/i.test(e.orig) || Date.parse(e.ts) < now - 864e5 * 2) continue;
    tr++; const t = await translate(e.orig);
    if (t) { e.titel = t; if (e.type === 'tg') e.resume = ''; e.oversat = true; }
    await sleep(500);
  }
  if (tr) log('Oversat', tr);
  // Manuelle hændelser (data/manual.json) vinder altid og slettes ikke automatisk.
  for (const m of manual) seen.set(norm(m.titel), { sikkerhed: 'bekræftet', ...m });
  // Samme historie på flere sprog/medier -> én hændelse med de øvrige under `ogsaa`.
  const events = cluster([...seen.values()].filter(e => e.sikkerhed === 'bekræftet' || Date.parse(e.ts) >= cutoff))
    .sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts));
  const kilder = [...new Set(fetched.map(e => e.via))];
  fs.writeFileSync(OUT, JSON.stringify({ opdateret: new Date().toISOString(), kilder, note: `${added} nye hændelser`, events }, null, 1));
  log(`Hentet ${fetched.length}, nye ${added}, i alt ${events.length}`);
}
main().catch(e => { console.error(e); process.exit(1); });

// Kilder og søgeord. Ret her for at tilføje kilder eller justere sorteringen.

// Google News RSS-søgninger (alle medier). Bemærk Googles vilkår: personlig, ikke-kommerciel brug.
export const GOOGLE_NEWS = true;
export const GN_QUERIES = [
  ['"Baltic Sea" Russia', 'en'],
  ['Kaliningrad', 'en'],
  ['Narva Estonia Russia', 'en'],
  ['Gotland military', 'en'],
  ['"shadow fleet" Baltic', 'en'],
  ['Baltic undersea cable', 'en'],
  ['GPS jamming Baltic', 'en'],
  ['Bornholm', 'en'],
  ['Bornholm forsvar OR beredskab OR russisk', 'da'],
  ['Østersøen russisk OR skyggeflåde OR søkabel', 'da'],
  ['Östersjön rysk OR skuggflottan OR Gotland', 'sv'],
];

// GDELT: global nyhedsovervågning, gratis, uden nøgle.
export const GDELT_QUERY = '(Kaliningrad OR Bornholm OR Narva OR Gotland OR "shadow fleet" OR "Baltic Sea" OR Suwalki)';

// Direkte RSS. Kun artikler, der matcher et område eller en indikator, kommer med.
export const RSS = [
  ['DR Indland', 'https://www.dr.dk/nyheder/service/feeds/indland'],
  ['DR Udland', 'https://www.dr.dk/nyheder/service/feeds/udland'],
  ['TV2 Bornholm', 'https://www.tv2bornholm.dk/rss'],
  ['ERR News', 'https://news.err.ee/rss'],
  ['LRT English', 'https://www.lrt.lt/en/news-in-english?rss'],
  ['SVT Nyheter', 'https://www.svt.se/nyheter/rss.xml'],
];

// Områder på kortet. Første match vinder, så de mest specifikke står først.
export const ZONES = [
  ['kabel', /bornholm.{0,80}(kabel|cable|strøm|elforsyning|blackout)|(kabel|cable|strømafbrud|blackout).{0,80}bornholm/i],
  ['bornholm', /bornholm|rønne|nexø|almegård/i],
  ['baltijsk', /baltiysk|baltijsk|baltijsk/i],
  ['kaliningrad', /kaliningrad|königsberg|karaliau/i],
  ['suwalki', /suwa[lł]ki/i],
  ['narva', /narva|ida-viru/i],
  ['gotland', /gotland|visby/i],
  ['gedser', /gedser|femern|fehmarn|lolland|falster|rostock/i],
  ['straeder', /storebælt|great belt|øresund|öresund|oresund|danish straits|danske stræder|kattegat|skagen/i],
  ['finske', /gulf of finland|finske bugt|finska viken|soomelaht/i],
  ['riga', /\briga\b|latvia|letland|lettland/i],
  ['ostersoen', /baltic sea|østersø|östersjö|ostsee|itämer/i],
];

// Indikatorer fra rapportens afsnit 6.2: [id, regex, scenarier]
export const INDICATORS = [
  ['i11', /gps.{0,40}(jam|interfer|forstyr|stör|spoof)|jamming|spoofing/i, ['A', 'B']],
  ['i10', /(board|bordede|bording|seiz|beslaglag|tilbageholdt|bordat|detain).{0,80}(tanker|tankskib|shadow fleet|skyggeflåde|skuggflott|vessel)|(shadow fleet|skyggeflåde|tanker|tankskib).{0,80}(board|bordet|seiz|beslaglag|detain)/i, ['E']],
  ['i9', /shadow fleet|skyggeflåde|skuggflott|schattenflotte|escort|eskorte|close encounter|nærkontakt/i, ['A', 'E']],
  ['i8', /sabotage|cyber.?attack|cyberangreb|cyberattack|arson|brandattentat|cable.{0,30}(damag|cut|sever)|kabel.{0,30}(skad|brud|over)/i, ['A', 'B']],
  ['i7', /nuclear|iskander|atomvåben|kernevåben|atomtrus|kärnvapen/i, ['B']],
  ['i6', /kaliningrad.{0,80}(transit|blockad)|transit.{0,80}(kaliningrad|lithuania)/i, ['D', 'E']],
  ['i5', /narva.{0,100}(protect|russian.?speak|people'?s republic|folkerepublik|compatriot)/i, ['B']],
  ['i4', /(us|u\.s\.|american|amerikanske|pentagon).{0,60}(troops|soldiers|soldater|forces).{0,60}(withdraw|pull|cut|reduc|træk)/i, ['B', 'D']],
  ['i3', /ceasefire|cease-fire|truce|våbenhvile|vapenvila|peace (deal|talks|agreement)|fredsaftale|fredsforhandling/i, ['C', 'D', 'F']],
  ['i2', /mobili[sz]ation|mobilisering|conscription|indkaldelse|reservist/i, ['B', 'C']],
  ['i1', /(kaliningrad|narva|pskov).{0,120}(buildup|build-up|reinforc|troops|brigade|division|forces|redeploy|deploy|transport aircraft|opbygning|styrker|forstærk|militariz)|(buildup|build-up|reinforc|troops|opbygning|forstærk).{0,120}(kaliningrad|narva|pskov)/i, ['B', 'C']],
  ['i12', /(defen[cs]e|military) budget.{0,40}(cut|reduc)|nedskæring.{0,40}forsvar/i, ['F']],
];

// Skal mindst matche et af disse for at komme med, når intet område matcher.
export const GLOBAL_OK = ['i2', 'i3', 'i4', 'i7'];
// Støj, der altid filtreres fra.
export const NOISE = /flight schedule|flyplan|football|fodbold|fotboll|hockey|cruise holiday|recipe|opskrift|battle of narva|charles xii|1700|weather forecast|vejrudsigt/i;

// Når et område matcher uden indikator, skal artiklen også handle om sikkerhed.
export const SECURITY = /milit|forsvar|försvar|defen[cs]|russ|rysk|nato|navy|naval|marine|krigsskib|warship|örlog|drone|troop|soldat|army|\bhær(en)?\b|armé|hybrid|sabotage|cable|kabel|jamming|tanker|tankskib|border|grænse|gräns|threat|trussel|hot mot|beredskab|beredskap|security|sikkerhed|säkerhet|missil|intelligence|efterretning|underrättelse|blockad|fleet|flåde|flott|submarine|ubåd|fighter|jagerfly|kampfly|stridsflyg|airspace|luftrum|espionage|spionage|spion|war\b|krig/i;

export const KEEP_DAYS = 14;

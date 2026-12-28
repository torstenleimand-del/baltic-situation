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
  ['Finland Russia airspace OR missile OR drone OR border', 'en'],
  ['Venäjä ilmatila OR ohjus OR drooni OR rajavartiolaitos', 'fi'],
  ['Russia airspace violation Estonia OR Latvia OR Lithuania OR Poland OR Sweden OR Denmark', 'en'],
  ['site:news.err.ee', 'en'], // ERR blokerer GitHubs servere, så vi henter via Google News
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

// Officielle militære kilder. Direkte RSS hvor den findes, ellers Google News søgning på myndighedens eget domæne.
export const MIL_RSS = [
  ['Estlands forsvar', 'https://mil.ee/en/feed/'],
];
export const MIL_SITES = [
  ['Estlands forsvar', 'mil.ee', 'en'], // mil.ee blokerer GitHubs servere direkte
  ['Forsvaret', 'forsvaret.dk', 'da'],
  ['Forsvarsministeriet', 'fmn.dk', 'da'],
  ['Försvarsmakten', 'forsvarsmakten.se', 'sv'],
  ['Finlands forsvar', 'puolustusvoimat.fi', 'en'],
  ['Litauens forsvarsministerium', 'kam.lt', 'en'],
  ['Letlands forsvar', 'mil.lv', 'en'],
  ['Natos luftkommando', 'ac.nato.int', 'en'],
  ['Nato', 'nato.int', 'en'],
  ['ISW (amerikansk tænketank)', 'understandingwar.org', 'en', 'analyse'],
];

// Offentlige Telegram-kanaler (læses via t.me/s/<kanal>, kræver ingen konto).
// [kanal, visningsnavn, type]. Typen vises på siden, så læseren ved hvem der taler.
export const TELEGRAM = false; // slås til, når kanallisten er godkendt
export const TG_CHANNELS = [
  ['rugrad', 'RUGRAD', 'Kaliningrad, lokale nyheder'],
  ['klops_news', 'Klops', 'Kaliningrad, lokale nyheder'],
  ['kaliningradfirst', 'Jantarnyj kraj', 'Kaliningrad, regional-tv'],
  ['baltnews', 'Baltnews', 'Russisk statsstøttet medie'],
  ['rybar', 'Rybar', 'Russisk militærblogger'],
  ['wargonzo', 'WarGonzo', 'Russisk militærblogger'],
  ['milinfolive', 'Voennyj Osvedomitel', 'Russisk militærblogger'],
  ['sotaproject', 'SOTA', 'Uafhængigt russisk medie'],
  ['meduzalive', 'Meduza', 'Uafhængigt russisk medie'],
  ['agentstvonews', 'Agentstvo', 'Uafhængigt russisk medie'],
  ['severrealii', 'Sever.Realii', 'Radio Free Europe, Nordvestrusland'],
  ['yle_novosti', 'Yle Novosti', 'Finsk public service på russisk'],
  ['DIUkraine', 'HUR', 'Ukraines militære efterretning'],
];
// Gratis oversættelse til dansk (MyMemory, ca. 5.000 tegn pr. dag uden nøgle). false = vis originalteksten.
export const TRANSLATE = true;

// Områder på kortet. Første match vinder, så de mest specifikke står først.
export const ZONES = [
  ['kabel', /bornholm.{0,80}(kabel|cable|strøm|elforsyning|blackout)|(kabel|cable|strømafbrud|blackout).{0,80}bornholm/i],
  ['bornholm', /bornholm|rønne(?!bær)|nexø|almegård|борнхольм/iu],
  ['baltijsk', /baltiysk|baltijsk|балтийск(?:е|а|у)?(?!\p{L})|балтійськ(?:у|а)?(?!\p{L})/iu],
  ['kaliningrad', /kaliningrad|königsberg|karaliau|калининград|калінінград|кёнигсберг/iu],
  ['suwalki', /suwa[lł]ki|сувалк/iu],
  ['narva', /narva|ida-viru|нарв[аеуы](?!\p{L})|ивангород/iu],
  ['gotland', /gotland|visby|готланд/iu],
  ['gedser', /gedser|femern|fehmarn|lolland|falster|rostock/i],
  ['straeder', /storebælt|great belt|øresund|öresund|oresund|danish straits|danske stræder|kattegat|skagen/i],
  ['finske', /gulf of finland|finske bugt|finska viken|soomelaht|финск(?:ий|ого|ом) залив|фінськ(?:а|ій) заток/iu],
  ['riga', /\briga\b|latvia|letland|lettland|рижск(?:ий|ом) залив|латви/iu],
  ['ostersoen', /baltic sea|østersø|östersjö|ostsee|itämer|балтийск(?:ое|ом|ого) мор|балтійськ(?:е|ому|ого) мор|балтфлот|балтийск(?:ий|ого|ом) флот/iu],
  ['finland', /finland|finnish|finsk|suomi|suomen|helsinki|helsingfors|ilmavoimat|puolustusvoimat|pyhäjärv|haapajärv|parikkala|финлянд|фінлянд/iu],
];

// Indikatorer fra rapportens afsnit 6.2: [id, regex, scenarier]
export const INDICATORS = [
  ['i11', /gps.{0,40}(jam|interfer|forstyr|stör|spoof)|jamming|spoofing|глушени|подавлени.{0,20}gps|спуфинг|рэб/iu, ['A', 'B']],
  ['i10', /(board|bordede|bording|seiz|beslaglag|tilbageholdt|bordat|detain).{0,80}(tanker|tankskib|shadow fleet|skyggeflåde|skuggflott|vessel)|(shadow fleet|skyggeflåde|tanker|tankskib).{0,80}(board|bordet|seiz|beslaglag|detain)|задержа.{0,60}танкер|танкер.{0,60}задерж|абордаж|захват.{0,40}танкер/iu, ['E']],
  ['i9', /shadow fleet|skyggeflåde|skuggflott|schattenflotte|escort|eskorte|close encounter|nærkontakt|тенево(?:й|го|м) флот|тіньов(?:ий|ого) флот|сопровожд.{0,40}танкер/iu, ['A', 'E']],
  ['i8', /sabotage|cyber.?attack|cyberangreb|cyberattack|arson|brandattentat|cable.{0,30}(damag|cut|sever)|kabel.{0,30}(skad|brud|over)|диверси|саботаж|кибератак|поврежд.{0,30}кабел|кабел.{0,30}поврежд/iu, ['A', 'B']],
  ['i7', /nuclear|iskander|atomvåben|kernevåben|atomtrus|kärnvapen|ядерн|искандер|орешник|ядерн/iu, ['B']],
  ['i6', /kaliningrad.{0,80}(transit|blockad)|transit.{0,80}(kaliningrad|lithuania)|транзит.{0,60}калининград|калининград.{0,80}(?:транзит|блокад)/iu, ['D', 'E']],
  ['i5', /narva.{0,100}(protect|russian.?speak|people'?s republic|folkerepublik|compatriot)|нарв.{0,100}(?:соотечественник|русскоязычн|защит)/iu, ['B']],
  ['i4', /(us|u\.s\.|american|amerikanske|pentagon).{0,60}(troops|soldiers|soldater|forces).{0,60}(withdraw|pull|cut|reduc|træk)|(?:сша|американск).{0,60}(?:вывод|сокращ).{0,40}(?:войск|контингент)/iu, ['B', 'D']],
  ['i3', /ceasefire|cease-fire|truce|våbenhvile|vapenvila|peace (deal|talks|agreement)|fredsaftale|fredsforhandling|перемири|прекращени.{0,10}огня|мирн(?:ые|ых|ое|ого) (?:переговор|соглашени)/iu, ['C', 'D', 'F']],
  ['i2', /mobili[sz]ation|mobilisering|conscription|indkaldelse|reservist|мобилизац|мобілізац/iu, ['B', 'C']],
  ['i1', /(kaliningrad|narva|pskov).{0,120}(buildup|build-up|reinforc|troops|brigade|division|forces|redeploy|deploy|transport aircraft|opbygning|styrker|forstærk|militariz)|(buildup|build-up|reinforc|troops|opbygning|forstærk).{0,120}(kaliningrad|narva|pskov)|(?:калининград|псков|нарв).{0,120}(?:переброс|усилени|дивизи|бригад|группировк)|(?:переброс|усилени|группировк).{0,120}(?:калининград|псков)/iu, ['B', 'C']],
  ['i12', /(defen[cs]e|military) budget.{0,40}(cut|reduc)|nedskæring.{0,40}forsvar|сокращени.{0,30}оборонн.{0,20}бюджет/iu, ['F']],
];

// Skal mindst matche et af disse for at komme med, når intet område matcher.
export const GLOBAL_OK = ['i2', 'i3', 'i4', 'i7'];
// Luftrumskrænkelser og nedskydninger i nabolandene kommer med, selvom de sker uden for kortets områder.
export const AIRSPACE = /airspace|luftrum|ilmatila|õhuruum|gaisa telp|oro erdv|przestrze[nń] powietrzn|shot down|skudt ned|sköts ned|ammuttiin alas|intercept|opsnappe|kh-101|cruise missile|krydsermissil|воздушн\p{L}* пространств|сбит/iu;
// Støj, der altid filtreres fra.
export const NOISE = /flight schedule|flyplan|football|fodbold|fotboll|hockey|cruise holiday|recipe|opskrift|battle of narva|charles xii|1700|weather forecast|vejrudsigt|футбол|хоккей|погода|рецепт|розыгрыш|скидк|дорожного движения|главные новости|обзор мероприятий|дайджест/iu;

// Når et område matcher uden indikator, skal artiklen også handle om sikkerhed.
export const SECURITY = /milit|forsvar|försvar|defen[cs]|rus(?:sisk|sia|sian|land|ser|sere|serne)|ryss|rysk|nato|navy|naval|marine(?!re)|krigsskib|warship|örlog|drone|troop|soldat|army|\bhær(en)?\b|armé|hybrid(?:e)?\s?(?:krig|angreb|trus|hot|warfare|threat|attack)|sabotage|cable|kabel(?!-?tv)|jamming|oil tanker|tankers\b|tankskib|border|landegrænse|grænse(?:kontrol|lukning|overgang|vagt|politi)|grænsen (?:til|mod)|gräns(?:bevakning|kontroll|stängning|en mot|en till)|threat|trussel|hot mot|beredskab|beredskap|security|sikkerhed|säkerhet|missil|intelligence|efterretning|underrättelse|blockad|fleet|flåde|(?<!\p{L})flott(?:a|an|or|orna|ans)(?!\p{L})|skuggflott|submarine|ubåd|fighter|jagerfly|kampfly|stridsflyg|airspace|luftrum|espionage|spionage|spion|war\b|krig|воен|військ|войск|армия|флот|дрон|беспилот|ракет|границ|угроз|корабл|подлодк|истребител|шпион|диверс|минобороны|(?:национальн|обеспечени|угроз)\p{L}* безопасност|безопасност\p{L}* (?:россии|калининград|страны|региона|границ)|оборон|фронт|(?<!\p{L})(?:нато|вмф|бпла|пво|вкс|зсу|учени[яйе])(?!\p{L})/iu;

export const KEEP_DAYS = 14;

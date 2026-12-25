/**
 * Looks for the usual signs of a scam in a pasted message. Everything happens on the
 * device. It can point at warning signs; it never says that a message is safe.
 */
export const FLAGS = [
  'lookalike', 'hidden', 'short', 'secret', 'silence', 'safe', 'remote', 'giftcard',
  'newnumber', 'newdetails', 'payfirst', 'profit', 'prize', 'threat', 'rush', 'nocall', 'cheapaddress', 'link',
] as const;
export type Flag = (typeof FLAGS)[number];
export interface Found { flag: Flag; quote: string }
export interface Report { found: Found[]; level: 0 | 1 | 2; empty: boolean }

/** One of these is enough to stop. The others count in pairs. */
const STRONG: readonly Flag[] = ['lookalike', 'hidden', 'secret', 'silence', 'safe', 'remote', 'giftcard'];

/** Letters that end a word stem in any of our alphabets. */
const W = '[\\p{L}]*';
/** `[^.!?\\n]` stops at the end of a sentence, but the point in 2.000 does not end one. */
const any = (...parts: string[]): RegExp =>
  new RegExp(`(?<![\\p{L}\\p{N}])(?:${parts.join('|')})`.replaceAll('[^.!?\\n]', '(?:[^.!?\\n]|\\.(?=\\d))'), 'iu');

const PATTERNS: readonly [Flag, RegExp][] = [
  ['secret', any(
    `(?:sign|log) in with[^.!?\\n]{0,40}password`, `card number`, `(?:entra|accede) con[^.!?\\n]{0,40}contrase[nñ]a`, `l[eé][ae]me[^.!?\\n]{0,30}c[oó]digo`, `kart numara${W}`, `картас?ы?ң?ы?з?д?ы?ң? нөмір${W}`,
    `(?:send|tell|read|share|forward|give|enter|confirm|text)[^.!?\\n]{0,40}(?:codes?|pin|password|digits|cvv|cvc)(?![\\p{L}])`,
    `(?:enter|type|confirm|send)[^.!?\\n]{0,40}(?:secret|recovery|seed) (?:words?|phrase)`, `(?:enter|confirm)[^.!?\\n]{0,20}(?:your )?card(?: details| number)?(?![\\p{L}])`,
    `ask for (?:your )?[^.!?\\n]{0,30}code`, `codes?[^.!?\\n]{0,40}(?:send|read|tell|forward|share) (?:it|them|me)`,
    `(?:назов|продикт|сообщ|скаж|пришл|перешл|отправ|введ|подтверд)${W}[^.!?\\n]{0,40}(?:код|парол|пин|цифр|cvv|секретн|карт)${W}`, `(?:номер|данные) карты`, `попрос${W}[^.!?\\n]{0,30}код`, `код${W}[^.!?\\n]{0,30}(?:пришл|перешл|отправ|назов|продикт|скаж)${W}`,
    `(?:env[ií]|dime|dec[ií]r?me|dinos|l[eé]eme|comparte|reenv[ií]|introduc|ingres|confirm|escrib)${W}[^.!?\\n]{0,40}(?:c[oó]digo|contrase[nñ]a|pin|cvv|d[ií]gitos|tarjeta|palabras secretas)${W}`, `pedir[aá][^.!?\\n]{0,30}c[oó]digo`, `c[oó]digo[^.!?\\n]{0,30}(?:env[ií]|mand|dime|reenv)${W}`,
    `(?:kod|şifre|parola|haneli|gizli kelime|kart bilgi|kartınız)${W}[^.!?\\n]{0,40}(?:söyle(?!me)|gönder(?!me)|paylaş(?!ma)|gir|oku|ilet|onayla|doğrula|yaz|isteyecek|istiyor|ister)(?!me|ma)${W}`,
    `(?:код|құпиясөз|құпия сөз|пин|картаңыз|карта)${W}[^.!?\\n]{0,40}(?<![\\p{L}])(?:айт(?!па)|жібер(?!ме)|жаз(?!ба)|енгіз|оқы|раста|сұрайды|сұрап)${W}`,
  )],
  ['silence', any(
    `не (?:говори|рассказывай)${W} (?:об этом )?(?:коллег|друзь|им|жен|муж|детям|сем)${W}`, `пусть будет сюрприз`, `(?:arkadaşlarına|onlara|ailene|eşine) (?:söyle|anlat)me${W}`, `(?:әріптестеріңізге|оларға|достарыңызға|отбасыңызға) айтпа${W}`, `это конфиденциально`, `(?:it's|this is) confidential`, `es confidencial`,
    `(?:don'?t|do not|never|must not) (?:tell|discuss|hang up)`, `(?:stays?|keep (?:it|this)) between us`, `without telling`, `stay on the line`,
    `никому не (?:говор|рассказ|сообщ)${W}`, `не (?:говори|рассказывай|клад|вешай)${W}[^.!?\\n]{0,20}(?:пап|мам|никому|трубк|родн|банк)${W}`, `(?:останется|только) между нами`, `оставайтесь на линии`, `нельзя (?:никому )?(?:говорить|рассказывать)`,
    `no (?:se )?(?:lo |le )?(?:digas?|cuentes?|cuelgue|cuelgues|hable|comente)${W}`, `(?:queda|quede) entre nosotros`, `no puede (?:contar|hablar)`, `(?:siga|quédese|manténgase) en (?:la )?línea`,
    `(?:kimseye|babana|annene) (?:söyle|anlat|bahset)${W}`, `aramızda kals${W}`, `hatta kal${W}`, `telefonu kapatma${W}`,
    `ешкімге айт${W}`, `(?:әкеме|әкеңе|анаңа|папама) айтпа${W}`, `арамызда қалсын`, `тұтқаны қойма${W}`, `желіде қал${W}`,
  )],
  ['safe', any(
    `safe account`, `secure account`, `(?:move|transfer)[^.!?\\n]{0,30}to (?:a )?(?:safe|secure|reserve)`,
    `безопасн${W} сч[её]т`, `(?:резервн|страхов|защищ[её]нн)${W} сч[её]т`, `cuenta segura`, `güvenli hesa${W}`, `қауіпсіз (?:шот|есепшот)${W}`,
  )],
  ['remote', any(
    `install (?:the |a )?new version`, `установи${W} нов${W} верси${W}`, `instal${W} (?:aquí )?la nueva versión`, `yeni sürüm${W}[^.!?\\n]{0,25}(?:yükle|kur)${W}`, `жаңа нұсқа${W}[^.!?\\n]{0,25}(?:орнат|жүкте)${W}`,
    `anydesk`, `teamviewer`, `rustdesk`, `quicksupport`, `see your screen`, `install (?:a |this |our )?(?:small )?(?:app|program)`,
    `(?:установ|скача)${W}[^.!?\\n]{0,25}(?:программ|приложен)${W}`, `(?:увижу|видеть|виден) ваш экран`, `instal${W}[^.!?\\n]{0,25}(?:programa|aplicaci[oó]n)`, `ver su pantalla`,
    `(?:program|uygulama)${W}[^.!?\\n]{0,20}(?:kur|yükle)${W}`, `ekranınızı gör${W}`, `(?:бағдарлама|қосымша)${W}[^.!?\\n]{0,20}(?:орнат|жүкте)${W}`, `экраныңызды көр${W}`,
  )],
  ['giftcard', any(
    `gift cards?`, `crypto(?:currency)? wallet`, `(?:bitcoin|usdt|btc)(?![\\p{L}])`,
    `подарочн${W} (?:карт|сертификат)${W}`, `крипто-?кошел${W}`, `tarjetas? (?:de )?regalo`, `(?:billetera|monedero|cartera) (?:de )?cripto${W}`, `hediye kart${W}`, `kripto cüzdan${W}`, `сыйлық карт${W}`, `крипто-?әмиян${W}`,
  )],
  ['newnumber', any(
    `(?:this is )?my new number`, `new phone number`, `phone (?:fell|broke|is broken|got broken|died)`,
    `(?:мой|это) нов${W} номер`, `телефон (?:сломал|разбил|утонул|упал|умер)${W}`, `mi (?:nuevo número|número nuevo)`, `(?:se me )?(?:rompió|cayó)[^.!?\\n]{0,20}(?:teléfono|móvil|celular)`, `(?:teléfono|móvil|celular) (?:se )?(?:me )?(?:rompió|cayó|está roto)`,
    `yeni numara${W}`, `telefonum (?:bozul|kırıl|düş|suya)${W}`, `жаңа нөмір${W}`, `телефоным (?:сын|суға|құла|бұзыл)${W}`,
  )],
  ['newdetails', any(
    `(?:bank )?(?:account|details) (?:has|have) changed`, `new (?:bank|account|payment) (?:details|account)`, `нов${W} (?:реквизит|банковск)${W}`, `сменил${W} (?:банковск${W} )?(?:сч[её]т|реквизит)${W}`,
    `nuev[oa]s datos bancarios`, `cuenta bancaria ha cambiado`, `yeni (?:banka|hesap) bilgi${W}`, `banka hesabımız değişti`, `жаңа деректеме${W}`, `шотымыз өзгерді`,
  )],
  ['payfirst', any(
    `transfers? only`, `(?:you|please) (?:transfer|pay|send)[^.!?\\n]{0,12} first`, `(?:pay|paying)[^.!?\\n]{0,30}(?:shipping|transport|insurance|uniform|medicine)`, `\\$ ?\\d+ (?:fee|deposit)`, `by mistake i[^.!?\\n]{0,12}(?:sent|transferred)`, `send (?:me )?back`, `transfer \\$? ?\\d`,
    `только перевод${W}`, `сначала (?:перев|плат|вы)${W}`, `(?:оплат|оплач)${W}[^.!?\\n]{0,40}(?:перевозк|страховк|форм|лекарств)${W}`, `залог (?:\\$|\\d)`, `(?:случайно|по ошибке) перев${W}`, `верните мне`, `перевед${W} \\$? ?\\d`,
    `solo transferencia`, `primero (?:transfier|pag|env[ií])${W}`, `pag${W}[^.!?\\n]{0,30}(?:transporte|seguro|uniforme|medicina)`, `por error transfer${W}`, `(?:me puedes|puede) devolver`, `transfier${W} \\$? ?\\d`,
    `sadece havale`, `önce sen (?:gönder|öde)${W}`, `(?:nakliye|sigorta|üniforma)${W}[^.!?\\n]{0,30}öde${W}`, `yanlışlıkla[^.!?\\n]{0,40}(?:havale|gönder)${W}`, `geri gönder${W}`, `\\d TL gönder${W}`,
    `тек аударым`, `алдымен сіз (?:аудар|төле)${W}`, `(?:тасымал|сақтандыру|киім)${W}[^.!?\\n]{0,30}төле${W}`, `қателесіп[^.!?\\n]{0,40}аудар${W}`, `қайтарып жібер${W}`, `теңге (?:аудар|кепіл)${W}`,
    `(?:pay|send|transfer)[^.!?\\n]{0,40}(?:fee|deposit|delivery|duty|visa|\\$ ?\\d|card)`, `(?:processing|redelivery|customs) (?:fee|duty)`, `lend me`, `could you pay`, `send me \\$?\\d`, `to this card`,
    `(?:оплат|перевед|переведи|скин|внес)${W}[^.!?\\n]{0,40}(?:пошлин|доставк|депозит|залог|комисси|сбор|карт|предоплат|виз|тысяч|задаток)${W}`, `(?:одолж|займ)${W}`, `на эту карту`, `предоплат${W}`, `небольш${W} (?:депозит|взнос)`,
    `(?:pag|env[ií]|transfer|deposit)${W}[^.!?\\n]{0,40}(?:tasa|dep[oó]sito|env[ií]o|entrega|arancel|comisi[oó]n|visado|visa|tarjeta|fianza|tramitaci[oó]n)`, `(?:me )?prest(?:as|ar|arme)`, `a esta tarjeta`,
    `(?:ücret|kapora|depozito|teslimat|gümrük|vize|masraf|komisyon)${W}[^.!?\\n]{0,40}(?:öde|gönder|yatır)${W}`, `borç ver${W}`, `bu karta`,
    `(?:ақы|алым|кепіл|депозит|жеткізу|баж|виза|алдын ала төлем)${W}[^.!?\\n]{0,40}(?:төле|аудар|жібер|сал)${W}`, `қарыз${W} (?:бер|тұр)${W}`, `(?:осы|мына) картаға`,
  )],
  ['profit', any(
    `(?:ten|five|three)fold`, `в (?:десять|пять|три) раз`, `(?:diez|cinco|tres) veces`, `(?:on|beş|üç) katına`, `(?:он|бес|үш) есе`,
    `guaranteed`, `(?:earn|make) \\$?\\d`, `passive income`, `doubled?(?![\\p{L}])`, `\\+?\\d{2,3} ?% (?:a|per|this) (?:day|week|month)`, `turned? into`,
    `гарантирован${W}`, `заработ${W}[^.!?\\n]{0,20}\\d`, `пассивн${W} доход`, `удво${W}`, `garantizad${W}`, `gana(?:r)?[^.!?\\n]{0,20}\\d`, `ingresos pasivos`, `se duplica`, `garantili`, `(?:günde|ayda|haftada)[^.!?\\n]{0,45}(?:kazan|gelir)${W}`, `iki kat${W}`,
    `кепілд${W}`, `(?:күніне|айына)[^.!?\\n]{0,45}табы${W}`, `екі еселен${W}`,
  )],
  ['prize', any(
    `congratulations`, `you(?:'ve| have)? won`, `(?:you are|you're) (?:a |the |our )?(?:lucky )?winner`, `have been chosen`, `(?:owed|entitled to)[^.!?\\n]{0,20}(?:refund|\\$)`, `claim (?:your )?(?:refund|prize)`, `money has been found`,
    `поздравля${W}`, `вы (?:выиграли|победи|стали победи)${W}`, `вам (?:положен|полагается|одобрен)${W}`, `(?:возврат|компенсаци)${W} (?:налог|средств|денег)${W}`, `(?:enhorabuena|felicidades)`, `(?:has|ha) ganado`, `(?:le corresponde|tiene derecho a)`, `reembolso`,
    `tebrikler`, `kazandınız`, `(?:iade|para) (?:almaya )?hak${W}`, `құттықтаймыз`, `ұтып алдыңыз`, `жеңімпаз${W}`, `(?:қайтар|өтемақы)${W}[^.!?\\n]{0,15}тиесілі`,
  )],
  ['threat', any(
    `(?:has been|is|will be) (?:blocked|suspended|locked|deleted|destroyed|cancelled|cut off)`, `criminal case`, `unpaid (?:fine|bill|duty)`, `suspicious (?:payment|activity)`, `unusual activity`, `(?:viruses|virus) found`, `lawsuit`,
    `(?:заблокир|удал[её]н|аннулирован|приостановлен|отключ|уничтож)${W}`, `уголовн${W} дел${W}`, `неоплаченн${W}`, `подозрительн${W} (?:операци|плат[её]ж|активност)${W}`, `вирус${W}`,
    `(?:bloquead|suspendid|eliminad|cancelad|destruid|cortad)${W}`, `causa penal`, `(?:multa|factura|deuda) (?:impagada|pendiente|sin pagar)`, `(?:pago|actividad) sospechos${W}`, `virus`,
    `(?:bloke|askıya|iptal|imha|kesilecek|silinecek)${W}`, `(?:ceza|suç) (?:davası|dosyası|soruşturma)${W}`, `ödenmemiş`, `şüpheli (?:işlem|ödeme|hareket)${W}`, `virüs${W}`,
    `(?:бұғатта|жойылады|тоқтатылады|өшіріледі|ажыратылады)`, `қылмыстық іс${W}`, `төленбеген`, `күмәнді (?:төлем|әрекет|операция)${W}`,
  )],
  ['rush', any(
    `only \\d+ [\\p{L}]+ left`, `(?:only )?until (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)`, `(?:decide|closes?) (?:today|tonight)`, `in the next \\d+ minutes`,
    `сегодня ночью`, `в ближайшие \\d+ минут`, `(?:только )?до (?:понедельника|вторника|среды|четверга|пятницы)`, `(?:solo )?hasta el (?:lunes|martes|miércoles|jueves|viernes)`, `decide hoy`, `(?:sadece )?(?:cuma|pazartesi|perşembe)${W} kadar`, `bugün karar ver${W}`, `(?:тек )?жұмаға дейін`, `бүгін (?:түнде|шеш)${W}`,
    `(?:within|in) (?:\\d+|an?|one|two|ten|thirty) (?:minutes?|hours?|days?)`, `(?:only )?until \\d`, `(?:final|last) (?:notice|chance)`, `urgent${W}`, `immediately`, `right now`, `quickly`, `tonight`, `(?:only )?\\d+ (?:places|spots) left`, `before \\d{1,2}[:.]\\d\\d`, `by \\d{1,2}[:.]\\d\\d`, `today or`,
    `срочно`, `немедленно`, `в течение (?:\\d+|часа|суток|дня)`, `(?:только )?(?:сегодня )?до \\d{1,2}[:.]\\d\\d`, `последн${W} (?:шанс|уведомлен|предупрежден)${W}`, `прямо сейчас`, `быстрее`, `осталось (?:всего )?\\d+`, `за \\d+ час${W}`, `через \\d+ (?:минут|час)${W}`,
    `urgente`, `inmediatamente`, `(?:en|dentro de|antes de) (?:las )?(?:\\d+|una|un|24) ?(?:minutos?|horas?|d[ií]as?|h)`, `hasta las \\d`, `antes de las \\d`, `[uú]ltim${W} (?:aviso|oportunidad)`, `ahora mismo`, `quedan (?:solo )?\\d+`, `rápido`, `esta noche`,
    `acil${W}`, `hemen`, `(?:\\d+|bir|yarım) (?:dakika|saat|gün) içinde`, `saat \\d{1,2}[:.]\\d\\d${W}['’]?${W} kadar`, `son (?:uyarı|şans|ihtar|bildirim)${W}`, `şu anda`, `son \\d+`, `çabuk`, `bu gece`,
    `шұғыл`, `дереу`, `(?:\\d+|бір|жарты) (?:минут|сағат|күн)${W} ішінде`, `сағат \\d{1,2}[:.]\\d\\d`, `соңғы (?:ескерту|мүмкіндік|хабарлама)${W}`, `дәл қазір`, `тезірек`, `осы түнде`, `\\d+ орын қалды`, `\\d+ (?:yer|kişilik yer)${W} kaldı`,
  )],
  ['nocall', any(
    `can'?t (?:talk|call|speak)`, `don'?t call`, `i'?m in a meeting`, `не могу (?:говорить|разговаривать|позвонить)`, `не звони${W}`, `я на (?:совещании|встрече)`,
    `no puedo (?:hablar|llamar)`, `no (?:me )?llames`, `estoy en una reunión`, `konuşam(?:am|ıyorum)`, `(?:beni )?arama(?![\\p{L}])`, `toplantıda${W}`, `сөйлесе алмаймын`, `қоңырау шалма${W}`, `(?:жиналыста|кездесуде)${W}`,
  )],
];

/** Good practice in a genuine message: it tells you to keep the code to yourself. */
const KEEPS_SECRET = any(
  `(?:we (?:will|'ll) )?never (?:ask|share)`, `(?:won'?t|will not) ask`, `don'?t share`, `do not share`,
  `никому (?:его )?не (?:сообщ|говор|назыв|передав)${W}`, `никогда не (?:спра|прос|запр)${W}`, `не (?:буду|будем) (?:спраш|прос)${W}`,
  `nunca (?:se )?(?:lo|la|te|le) ?${W}? ?(?:pedi|compart)${W}`, `no (?:lo )?compart${W}`, `(?:kimseyle|kimseye) (?:paylaşma|söyleme)${W}`, `asla (?:iste|sor)${W}`, `ешкімге (?:айтпа|берме)${W}`, `ешқашан сұра${W}`, `(?:сұрамай|istemey)${W}`,
);

const SHORT = /^(?:bit\.ly|tinyurl\.com|t\.ly|is\.gd|cutt\.ly|goo\.gl|ow\.ly|rb\.gy|rebrand\.ly|shorturl\.at|clck\.ru|vk\.cc|u\.to|tiny\.cc|buff\.ly|s\.id|surl\.li|did\.li)$/;
const CHEAP = /\.(?:top|xyz|click|icu|buzz|vip|cfd|sbs|rest|cyou|quest|monster|loan|win|bid|zip|mov|gq|tk|ml|cf|ga)$/;

/** Names scammers borrow most often, with the addresses that really belong to them. */
const BRANDS: Record<string, readonly string[]> = {
  paypal: ['paypal.com', 'paypal.me'], amazon: ['amazon.*', 'amazon.co.*', 'amazon.com.*', 'amazonaws.com'], apple: ['apple.com'], icloud: ['icloud.com'], google: ['google.*', 'google.co.*', 'google.com.*'],
  microsoft: ['microsoft.com'], netflix: ['netflix.com'], facebook: ['facebook.com'], instagram: ['instagram.com'], whatsapp: ['whatsapp.com'], telegram: ['telegram.org', 'telegram.me'],
  dhl: ['dhl.*'], fedex: ['fedex.com'], usps: ['usps.com'], royalmail: ['royalmail.com'], booking: ['booking.com'], airbnb: ['airbnb.*', 'airbnb.co.*', 'airbnb.com.*'],
  kaspi: ['kaspi.kz'], halyk: ['halykbank.kz', 'homebank.kz'], egov: ['egov.kz'], gosuslugi: ['gosuslugi.ru'], sberbank: ['sberbank.ru', 'sberbank.com'], avito: ['avito.ru'], ozon: ['ozon.ru', 'ozon.kz'], wildberries: ['wildberries.ru', 'wildberries.kz'],
  ziraat: ['ziraatbank.com.tr'], garanti: ['garantibbva.com.tr'], akbank: ['akbank.com'], sahibinden: ['sahibinden.com'], trendyol: ['trendyol.com'], edevlet: ['turkiye.gov.tr'],
  santander: ['santander.*', 'santander.com.*', 'santander.co.*', 'bancosantander.es'], bbva: ['bbva.*', 'bbva.com.*'], correos: ['correos.es'], mercadolibre: ['mercadolibre.com', 'mercadolibre.com.*'], caixabank: ['caixabank.es', 'caixabank.com'],
  binance: ['binance.com'], coinbase: ['coinbase.com'], metamask: ['metamask.io'], steam: ['steampowered.com', 'steamcommunity.com'],
};

const owns = (host: string, rule: string): boolean => {
  const labels = host.split('.');
  const want = rule.split('.');
  const tail = labels.slice(-want.length);
  return tail.length === want.length && want.every((w, i) => (w === '*' ? /^[a-z]{2,3}$/.test(tail[i]!) : w === tail[i]));
};

/** Words that get glued to a stolen name: paypal-secure, my-kaspi, applesupport. */
const AFTER = /^(?:secure|security|login|signin|support|help|pay|payment|bonus|bank|id|verify|verification|account|service|gift|promo|online|official|store|shop|delivery|post|update|refund|prize|info|kz|ru|tr|es|uk|us|com|\d+)/;
const BEFORE = /(?:my|the|secure|login|get|free|support|pay|id|new|web|app|m|www)$/;

/** Digits and letters that are swapped to imitate a name. */
const straighten = (s: string): string =>
  s.replace(/0/g, 'o').replace(/[1|]/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/rn/g, 'm').replace(/vv/g, 'w');

function addressFlags(text: string): Found[] {
  const out: Found[] = [];
  const urls = text.matchAll(/(?:https?:\/\/)?(?:[^\s/@:<>"']{1,60}(?::[^\s@/]{0,60})?@)?((?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.){1,8}(?:\p{L}{2,24}|xn--[a-z0-9-]{2,60}))(?=[/\s?#:,;!)»"']|\.(?:\s|$)|$)|https?:\/\/((?:\d{1,3}\.){3}\d{1,3})/giu);
  for (const m of urls) {
    const shown = m[0].slice(0, 80);
    if (m[2]) { out.push({ flag: 'hidden', quote: shown }); continue; }
    const host = m[1]!.toLowerCase().replace(/^www\./, '');
    const mail = !/^https?:/i.test(m[0]) && m[0].includes('@');
    const latin = /[a-z]/.test(host);
    const other = /[^\x00-\x7f]/.test(host.split('.').slice(0, -1).join(''));
    if (host.includes('xn--') || (latin && other) || (/^https?:/i.test(m[0]) && m[0].includes('@'))) { out.push({ flag: 'hidden', quote: shown }); continue; }
    if (SHORT.test(host)) { out.push({ flag: 'short', quote: shown }); continue; }
    const parts = straighten(host).split(/[-.]/);
    const brand = Object.keys(BRANDS).find((b) => {
      const key = straighten(b);
      const named = parts.some((p) => p === key || (p.startsWith(key) && AFTER.test(p.slice(key.length))) || (p.endsWith(key) && BEFORE.test(p.slice(0, -key.length))));
      return named && !BRANDS[b]!.some((rule) => owns(host, rule));
    });
    if (brand) { out.push({ flag: 'lookalike', quote: shown }); continue; }
    if (!mail) out.push({ flag: CHEAP.test(host) ? 'cheapaddress' : 'link', quote: shown });
  }
  return out.length > 1 ? out.filter((f) => f.flag !== 'link') : out;
}

export function check(raw: string): Report {
  const text = raw.normalize('NFKC').replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g, '').replace(/[’‘`]/g, "'").slice(0, 5000);
  if (text.trim().length < 4) return { found: [], level: 0, empty: true };
  const found = addressFlags(text);
  const careful = KEEPS_SECRET.test(text);
  for (const [flag, re] of PATTERNS) {
    if (careful && (flag === 'secret' || (flag === 'silence' && /\d{3} ?\d{3}/.test(text)))) continue;
    const m = re.exec(text);
    if (m) found.push({ flag, quote: around(text, m.index, m[0].length) });
  }
  const unique = found.filter((f, i) => found.findIndex((g) => g.flag === f.flag) === i)
    .sort((a, b) => FLAGS.indexOf(a.flag) - FLAGS.indexOf(b.flag));
  const strong = unique.some((f) => STRONG.includes(f.flag));
  return { found: unique, level: strong || unique.length > 1 ? 2 : unique.length === 1 ? 1 : 0, empty: false };
}

/** Quote whole words, so the reader recognises the place. */
function around(text: string, at: number, len: number): string {
  let a = at;
  let b = at + len;
  while (a > 0 && /[\p{L}\p{N}]/u.test(text[a - 1]!)) a -= 1;
  while (b < text.length && /[\p{L}\p{N}%]/u.test(text[b]!)) b += 1;
  return text.slice(a, b).replace(/\s+/g, ' ').trim().slice(0, 90);
}

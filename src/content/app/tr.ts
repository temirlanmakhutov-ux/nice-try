import type { App } from './en.ts';

export const app: App = {
  stamp: 'İyi deneme',
  real: 'Bu gerçek',
  stampScam: 'Tuzak',
  stampReal: 'Gerçek',
  play: {
    of: '{n} / {all}', ask: 'Gerçek mi, tuzak mı?', calm: 'Süre yok. Acele ettirmek onların numarası, bizim değil.', answer: 'Cevapla', ringing: 'seni arıyor', onCall: 'İstediğin an karar verebilirsin.',
    caught: 'Yakaladın.', fooled: 'Seni kandırdılar.', fooledNote: 'Kendi paranla değil, burada olması daha iyi.', right: 'Evet, gerçek.', alarm: 'Yanlış alarm.', alarmNote: 'Gerçekti. Ama kontrol etmenin hiç zararı olmaz.',
    remember: 'Aklında tut', next: 'Sıradaki', finish: 'Sonucumu göster', soundOn: 'Ses açık', soundOff: 'Ses kapalı', close: 'Oyundan çık', you: 'Sen',
  },
  result: {
    day: '{n}. gün',
    titles: ['Sana bayılıyorlar.', 'Kolay kanıyorsun.', 'Yarı uykudasın.', 'Uyanıyorsun.', 'Kandırması zor.', 'Seni kandıramazlar.'],
    fooledBy: 'Bugün sende işe yarayan: {lever}.', alarms: 'Gerçek bir mesajı geri çevirdin. Can sıkıcı ama güvenli.', perfect: 'Beşte beş. Şimdi ailen ne yapıyor, ona bak.',
    streak: { one: 'Üst üste {n} gün', other: 'Üst üste {n} gün' },
    share: 'Sonucumu paylaş', test: 'Sevdiğin birini sına', testText: 'Kimsenin seni kandıramayacağından emin olmak istiyorum. Beş mesaj, iki dakika, kayıt yok:',
    shareText: 'Nice Try, {n}. gün: {score}/5', shareAsk: 'Hepsini yakalar mısın?', copied: 'Kopyalandı. İstediğin sohbete yapıştır.', copyFail: 'Bu metni kopyala:', next: 'Yeni beşli: {time}', again: 'Bugün zaten oynadın. İşte sonucun.',
    more: 'Antrenmana devam', family: 'Aile kodu oluştur', back: 'Listeye dön', done: '{all} mesajdan {score} doğru.',
  },
  levers: { fear: 'korku', rush: 'acele', rank: 'otorite', greed: 'açgözlülük', heart: 'sevgi' },
  practice: {
    solved: '{n} / {all}', start: 'Bununla çalış', weak: 'Şimdilik zayıf noktan: {lever}. İşaretli satırlardan başla.',
    kinds: {
      bank: 'Arayan banka', family: 'Yeni numaralı çocuk', parcel: 'Kargo ücreti', state: 'Polis ve vergi dairesi', work: 'Müdür ve hayalindeki iş', invest: 'Garantili kazanç', market: 'Alıcılar ve satıcılar',
      tech: 'Virüs penceresi', prize: 'Kazandınız!', romance: 'Kusursuz yabancı', charity: 'Acil bağış', phone: 'Telefonundaki kod', home: 'Kira ve faturalar', school: 'Okul grubu', travel: 'Oteller ve otoparklar',
    },
  },
  family: {
    own: 'Evde sana ne diyorlar?', ownHint: 'Anne, dede, Deniz: onların göreceği isim.', names: 'Ailende başka kim var?', namesHint: 'Bir ile yedi kişi. Sadece harf, onlara nasıl sesleniyorsan öyle.', name: '{n}. isim', examples: ['Anne', 'Baba', 'Babaanne'], add: 'Kişi ekle', remove: 'Çıkar: {name}', me: 'Sen hangisisin?', create: 'Kodu oluştur', needTwo: 'Kendi adını ve en az bir isim daha yaz.',
    invite: 'Şimdi bunu onların telefonuyla okut', inviteHint: 'Bunu aynı odadayken yapın. Telefonları şu altı kelimeyi soracak:', inviteWarn: 'Bu resmi ve altı kelimeyi aynı sohbette gönderme.', link: 'Davet bağlantısını kopyala', ready: 'Tamam, herkes katıldı',
    joinTitle: 'Ailene katıl', joinHint: 'Diğer telefondaki altı kelimeyi yaz.', joinWord: '{n}. kelime', joinButton: 'Katıl', joinWait: 'Açılıyor', joinBad: 'Bu kelimeler daveti açmıyor. Kontrol edip tekrar dene.', joinPaste: 'Davet bağlantım var', pasteHint: 'Bağlantıyı buraya yapıştır', pasteBad: 'Bu bir davet bağlantısı değil.',
    mine: 'Senin kelimelerin', mineHint: 'Sadece ailen sorduğunda söyle. Asla önce sen söyleme.', theirs: 'Seni kim arıyor?', theirsHint: 'Sor: "Senin kelimelerin ne?" Şunları söylemeli:', before: 'Az önceki:', left: 'Yeni kelimeler: {time}', wrong: 'Kelimeler yanlış mı ya da hiç yok mu? Kapat ve bildiğin numarayı ara.',
    showInvite: 'Başka telefon ekle', forget: 'Kodu bu telefondan sil', forgetAsk: 'Aile kodu bu telefondan silinsin mi? Diğer telefonlarda kalır.', yes: 'Evet, sil', no: 'Kalsın', clock: 'Kelimeler uyuşmuyorsa iki telefonda da saatin otomatik ayarlandığını kontrol et.',
    home: 'Bu sayfayı ana ekrana ekle. Safari, yedi gün ziyaret edilmezse kodu siler; ana ekrandaki uygulama silmez.', blocked: 'Bu tarayıcı hiçbir şey saklamaya izin vermiyor, kod kaybolur. Sayfayı normal bir pencerede aç.',
  },
  check: {
    label: 'Mesaj', placeholder: 'Metni bağlantısıyla birlikte buraya yapıştır', button: 'Kontrol et', clear: 'Baştan başla', titles: ['Bilinen işaret yok.', 'Dikkatli ol.', 'Dolandırıcılığa benziyor.'],
    notes: [
      'Bu bir garanti değil. Her gün yeni numaralar çıkıyor, biz yalnızca eskileri biliyoruz. Konu para ya da kodsa kişiyi veya şirketi kendin ara.',
      'Tek işaret kanıt değildir ama durmak için bir sebeptir. Bir şey yapmadan önce gönderene başka bir yoldan ulaş.',
      'Cevap verme, dokunma, ödeme. Önemli olabilirse gerçek numarayı kendin bul ve ara.',
    ],
    found: 'Fark ettiklerimiz', empty: 'Önce bir mesaj yapıştır.',
    flags: {
      lookalike: ['Ödünç alınmış isim', 'Adreste tanınmış bir isim var ama o şirkete ait değil.'], hidden: ['Gizlenmiş adres', 'Gerçekte nereye gittiğini göremeyesin diye böyle yazılmış.'], short: ['Kısaltılmış bağlantı', 'Nereye gittiğini ancak oraya varınca görürsün.'],
      secret: ['Bir sırrını istiyor', 'Kodları, şifreleri ve kart bilgilerini mesajla ya da telefonla kimseye vermen gerekmez.'], silence: ['"Kimseye söyleme"', 'Sır, kimse seni durdurmasın diye var. Hemen birine anlat.'], safe: ['"Güvenli hesap"', 'Böyle bir şey yok. Para dolandırıcıya gider.'],
      remote: ['Ekranını istiyor', 'Bu tür programlar bütün cihazını teslim eder.'], giftcard: ['Hediye kartı ya da kripto', 'Dolandırıcılar bunları sever, çünkü o para geri alınamaz.'], newnumber: ['Yeni numara', 'Yenisine inanmadan önce eskisini ara.'], newdetails: ['Yeni banka bilgileri', 'Sende zaten olan bir numaradan arayıp doğrula.'],
      payfirst: ['Önce sen ödemelisin', 'Vaat edilen şeyden önce masraf, kapora ya da borç isteniyor.'], profit: ['Garantili kazanç', 'Kimse kazancı garanti edemez.'], prize: ['Durduk yere hediye', 'Katılmadığın bir şeyi kazanamazsın.'], threat: ['Tehdit', 'Bir şey bloke, iptal ya da ödenmemiş. Korku, kontrol etmeyesin diye var.'],
      rush: ['Acele', 'Süre, kimseye sormana vakit bırakmıyor.'], nocall: ['"Beni arama"', 'Onları ele verecek kontrolden kaçıyorlar.'], cheapaddress: ['Kullan at adres', 'Böyle biten adresler ucuzdur ve dolandırıcılar onları çok kullanır.'], link: ['Bağlantı', 'Buradan açma. Uygulamayı aç ya da adresi kendin yaz.'],
    },
  },
  help: { country: 'Neredesin?', other: 'Başka bir ülke', call: 'Ara', open: 'Siteyi aç', checked: '{date} tarihinde kontrol edildi.' },
  teams: {
    name: 'Şirket ya da ekip', nameHint: 'Sadece harf.', make: 'Tatbikat bağlantısı oluştur', ready: 'Bu bağlantıyı ekibine gönder', copy: 'Bağlantıyı kopyala', drill: '{name} tatbikatı', drillHint: 'On mesaj. Sonuç kodunu kendin göndermedikçe cevaplarını kimse görmez.', start: 'Başla',
    codeTitle: 'Sonuç kodun', codeHint: 'Seni davet eden kişiye gönder. İçinde yalnızca hangi cevapların doğru olduğu var.', copyCode: 'Kodu kopyala', paste: 'Sonuç kodları, her satıra bir tane', pastePlaceholder: 'Ekibinin gönderdiği kodları yapıştır', show: 'Sonuçları göster', people: 'Kişi', average: 'Ortalama', fooledShare: 'En az bir kez kandı',
    byLever: 'Ekibinde işe yarayanlar', hardest: 'En zor mesajlar', fooled: '%{n} kandı', bad: { one: '{n} kod okunamadı', other: '{n} kod okunamadı' }, none: 'En az bir sonuç kodu yapıştır.', save: 'Tablo olarak indir', nameTip: 'Kodun önüne isim yazabilirsin: Ayşe NT-…', record: 'Eğitim tutanağı', person: 'Katılımcı', right: 'Doğru cevap', print: 'Yazdır ya da PDF olarak kaydet', nobody: 'Katılımcı {n}', wrongDrill: 'Bu kodlar farklı tatbikatlardan. Her seferinde bir tatbikata bak.',
  },
  framed: 'Nice Try başka sitelerin içinde çalışmaz. Doğrudan aç.',
};

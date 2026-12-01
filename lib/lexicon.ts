/**
 * Multilingual reply reading.
 *
 * English and Hindi/Hinglish have hand-tuned rules in classify.ts. Every other language is read here
 * from a lexicon of short phrases: yes, no, maybe and "stop contacting me", plus a list of negation
 * words for each language.
 *
 * Matching rules, the same for every language:
 *  - A phrase that starts with "^" only counts at the start of the reply ("No, gracias").
 *  - A phrase that ends with "*" also matches longer words that start with it (Korean endings, etc.).
 *  - Scripts written without spaces (Chinese, Japanese, Thai, Lao, Khmer, Burmese) and emoji match
 *    anywhere. Every other script needs a whole word or phrase.
 *  - A yes inside a longer no ("no voy" contains "voy", "আসব না" contains "আসব") is ignored, and the
 *    other way round ("没问题" contains "没").
 *  - A yes next to one of that language's negation words ("不会来", "ne viendrai", "nie przyjdę") is
 *    ignored. Languages that negate after the verb (Bengali, Tamil, Japanese...) are checked on both sides.
 *
 * The reader is conservative like the rest: a reply with both a yes and a no, or any maybe, stays
 * UNCLEAR, and the guest gets one clarifying message with a one-click link that needs no language.
 */

export interface Lang {
  code: string;
  name: string;
  yes: string[];
  no: string[];
  maybe?: string[];
  stop?: string[];
  /** Negation words. A yes word next to one is not counted. */
  neg?: string[];
  /** The language negates after the verb, so check the words after a yes as well. */
  negAfter?: boolean;
}

export const LANGUAGES: Lang[] = [
  {
    code: 'universal', name: 'Emoji or number',
    yes: ['👍', '👍🏻', '👍🏼', '👍🏽', '👍🏾', '👍🏿', '✅', '✔️', '✔', '👌', '🙋', '🙋‍♀️', '🙋‍♂️', '🥳', '🎉', '^1', '^ok', '^okay', '^okey'],
    no: ['👎', '👎🏻', '👎🏼', '👎🏽', '👎🏾', '👎🏿', '❌', '✖️', '🙅', '🙅‍♀️', '🙅‍♂️', '^2'],
    maybe: ['🤔', '🤷', '🤷‍♀️', '🤷‍♂️', '^?', '^??', '^???'],
  },
  {
    code: 'es', name: 'Spanish',
    yes: ['sí', '^si', 'claro', 'claro que sí', 'por supuesto', 'asistiré', 'asistiremos', 'iré', 'iremos', 'voy', 'vamos', 'allí estaré', 'ahí estaré', 'allí estaremos', 'ahí estaremos', 'cuenta conmigo', 'cuenten conmigo', 'con gusto', 'con mucho gusto', 'confirmo', 'confirmamos', 'no hay problema', 'sin problema', 'encantado', 'encantada'],
    no: ['^no', 'no podré', 'no podremos', 'no puedo', 'no podemos', 'no asistiré', 'no iré', 'no voy', 'no vamos', 'no estaré', 'lo siento', 'lo lamento', 'imposible', 'me es imposible', 'no me será posible'],
    maybe: ['quizás', 'quizá', 'tal vez', 'a lo mejor', 'no estoy seguro', 'no estoy segura', 'no sé', 'no lo sé', 'depende', 'si puedo', 'te confirmo', 'les confirmo', 'le confirmo', 'ya te diré', 'probablemente'],
    stop: ['dejen de escribirme', 'dejen de enviarme', 'no me escriban', 'no me envíen', 'darme de baja', 'dar de baja', 'eliminarme de'],
    neg: ['no', 'nunca', 'jamás'],
  },
  {
    code: 'ca', name: 'Catalan',
    yes: ['^sí', 'hi seré', 'hi serem', 'vindré', 'vindrem', 'amb molt de gust', 'és clar', 'compteu amb mi'],
    no: ['no podré', 'no vindré', 'no hi seré', 'ho sento', 'malauradament'],
    maybe: ['potser', 'no ho sé', 'no estic segur', 'no estic segura'],
    neg: ['no', 'mai'],
  },
  {
    code: 'fr', name: 'French',
    yes: ['oui', 'avec plaisir', 'je viendrai', 'nous viendrons', 'je serai là', 'nous serons là', 'je serai présent', 'je serai présente', 'nous serons présents', 'je participerai', 'nous participerons', 'volontiers', 'bien sûr', 'avec joie', 'comptez sur moi', 'pas de problème', 'je confirme', 'nous confirmons', "j'y serai", 'on y sera'],
    no: ['^non', 'ne pourrai pas', 'ne pourrons pas', 'ne viendrai pas', 'ne viendrons pas', 'ne serai pas', 'ne serons pas', 'malheureusement', 'désolé', 'désolée', 'désolés', 'impossible', 'je décline', 'empêché', 'empêchée'],
    maybe: ['peut-être', 'peut être', 'je ne sais pas', 'je sais pas', 'pas sûr', 'pas sûre', 'pas certain', 'pas certaine', 'je vous dirai', 'je confirmerai', 'je vous tiens au courant', 'probablement'],
    stop: ['désabonner', 'désinscrire', 'désinscrivez', "ne m'écrivez plus", "arrêtez de m'écrire", "arrêtez de m'envoyer", 'retirez-moi'],
    neg: ['ne', 'n', 'pas', 'jamais'],
  },
  {
    code: 'de', name: 'German',
    yes: ['ja', 'gerne', 'gern', 'sehr gerne', 'ich komme', 'wir kommen', 'komme gerne', 'kommen gerne', 'bin dabei', 'sind dabei', 'natürlich', 'selbstverständlich', 'ich sage zu', 'zusage', 'auf jeden fall', 'kein problem'],
    no: ['^nein', 'komme nicht', 'kommen nicht', 'kann nicht', 'können nicht', 'leider nicht', 'leider', 'absage', 'sage ab', 'muss absagen', 'verhindert', 'nicht dabei'],
    maybe: ['vielleicht', 'weiß nicht', 'weiss nicht', 'weiß ich noch nicht', 'noch nicht sicher', 'nicht sicher', 'mal sehen', 'eventuell', 'wahrscheinlich', 'ich melde mich'],
    stop: ['abmelden', 'keine e-mails mehr', 'keine mails mehr', 'nicht mehr kontaktieren', 'nicht mehr schreiben'],
    neg: ['nicht', 'kein', 'keine', 'nie', 'niemals'],
  },
  {
    code: 'nl', name: 'Dutch',
    yes: ['ja', 'graag', 'ik kom', 'wij komen', 'we komen', 'kom graag', 'ik ben erbij', 'we zijn erbij', 'zeker', 'natuurlijk', 'geen probleem'],
    no: ['^nee', 'kom niet', 'komen niet', 'kan niet', 'kunnen niet', 'helaas', 'ben verhinderd', 'zijn verhinderd'],
    maybe: ['misschien', 'weet niet', 'weet het niet', 'nog niet zeker', 'niet zeker', 'waarschijnlijk'],
    stop: ['afmelden', 'uitschrijven', 'geen e-mails meer'],
    neg: ['niet', 'geen', 'nooit'],
  },
  {
    code: 'af', name: 'Afrikaans',
    yes: ['ja', 'ek sal kom', 'ons sal kom', 'beslis', 'natuurlik', 'graag'],
    no: ['^nee', 'kan nie', 'sal nie kom nie', 'ongelukkig'],
    maybe: ['miskien', 'weet nie', 'nie seker nie'],
    neg: ['nie', 'nooit'],
  },
  {
    code: 'pt', name: 'Portuguese',
    yes: ['sim', 'vou', 'vamos', 'irei', 'iremos', 'estarei lá', 'estaremos lá', 'estarei presente', 'estaremos presentes', 'com certeza', 'claro', 'conte comigo', 'contem comigo', 'confirmo', 'confirmamos', 'com prazer', 'sem problema', 'pode contar'],
    no: ['^não', '^nao', 'não vou', 'nao vou', 'não posso', 'nao posso', 'não poderei', 'não poderemos', 'não irei', 'infelizmente', 'desculpe', 'desculpa', 'lamento'],
    maybe: ['talvez', 'não sei', 'nao sei', 'não tenho certeza', 'nao tenho certeza', 'depende', 'provavelmente', 'te aviso', 'vou ver'],
    stop: ['parem de enviar', 'parem de me enviar', 'descadastrar', 'descadastre', 'não me enviem', 'remover meu'],
    neg: ['não', 'nao', 'nunca'],
  },
  {
    code: 'it', name: 'Italian',
    yes: ['sì', '^si', 'certo', 'certamente', 'verrò', 'verremo', 'ci sarò', 'ci saremo', 'con piacere', 'volentieri', 'parteciperò', 'parteciperemo', 'confermo', 'confermiamo', 'nessun problema', 'senz’altro', "senz'altro"],
    no: ['^no', 'non posso', 'non possiamo', 'non verrò', 'non verremo', 'non ci sarò', 'non ci saremo', 'purtroppo', 'non potrò', 'non potremo', 'mi dispiace'],
    maybe: ['forse', 'non so', 'non lo so', 'non sono sicuro', 'non sono sicura', 'vedrò', 'vediamo', 'probabilmente', 'ti faccio sapere', 'vi faccio sapere'],
    stop: ['disiscriv*', 'cancellatemi', 'non scrivetemi', 'smettete di scrivermi'],
    neg: ['non', 'mai'],
  },
  {
    code: 'ro', name: 'Romanian',
    yes: ['^da', 'voi veni', 'vom veni', 'vin sigur', 'sigur', 'cu plăcere', 'cu placere', 'particip', 'participăm', 'desigur'],
    no: ['^nu', 'nu pot', 'nu putem', 'nu vin', 'nu voi veni', 'nu vom veni', 'din păcate', 'din pacate'],
    maybe: ['poate', 'nu știu', 'nu stiu', 'nu sunt sigur', 'nu sunt sigură'],
    neg: ['nu', 'niciodată'],
  },
  {
    code: 'sv', name: 'Swedish',
    yes: ['ja', 'gärna', 'jag kommer', 'vi kommer', 'kommer gärna', 'absolut', 'självklart', 'det gör jag'],
    no: ['^nej', 'kan inte', 'kommer inte', 'tyvärr'],
    maybe: ['kanske', 'vet inte', 'osäker', 'inte säker'],
    stop: ['avregistrera', 'sluta skicka'],
    neg: ['inte', 'ej', 'aldrig'],
  },
  {
    code: 'no', name: 'Norwegian',
    yes: ['ja', 'gjerne', 'jeg kommer', 'vi kommer', 'selvfølgelig', 'absolutt'],
    no: ['^nei', 'kan ikke', 'kommer ikke', 'dessverre'],
    maybe: ['kanskje', 'vet ikke', 'usikker'],
    neg: ['ikke', 'aldri'],
  },
  {
    code: 'da', name: 'Danish',
    yes: ['ja', 'gerne', 'jeg kommer', 'vi kommer', 'selvfølgelig', 'helt sikkert'],
    no: ['^nej', 'kan ikke', 'kommer ikke', 'desværre'],
    maybe: ['måske', 'ved ikke', 'usikker'],
    neg: ['ikke', 'aldrig'],
  },
  {
    code: 'fi', name: 'Finnish',
    yes: ['kyllä', 'tulen', 'tulemme', 'osallistun', 'osallistumme', 'mielelläni', 'totta kai', 'ilman muuta'],
    no: ['^ei', 'en pääse', 'emme pääse', 'en tule', 'emme tule', 'en voi', 'emme voi', 'valitettavasti'],
    maybe: ['ehkä', 'en tiedä', 'en ole varma', 'mahdollisesti'],
    neg: ['en', 'ei', 'emme', 'ette', 'eivät'],
  },
  {
    code: 'pl', name: 'Polish',
    yes: ['tak', 'przyjdę', 'przyjdziemy', 'będę', 'będziemy', 'oczywiście', 'chętnie', 'z przyjemnością', 'potwierdzam'],
    no: ['^nie', 'nie przyjdę', 'nie przyjdziemy', 'nie mogę', 'nie możemy', 'nie będę', 'niestety'],
    maybe: ['może', 'nie wiem', 'nie jestem pewien', 'nie jestem pewna', 'prawdopodobnie'],
    stop: ['wypisz mnie', 'nie piszcie', 'proszę nie pisać'],
    neg: ['nie', 'nigdy'],
  },
  {
    code: 'cs', name: 'Czech / Slovak',
    yes: ['ano', 'áno', 'přijdu', 'přijdeme', 'prídem', 'prídeme', 'určitě', 'určite', 'rád přijdu', 'ráda přijdu', 'samozřejmě', 'samozrejme'],
    no: ['^ne', '^nie', 'nepřijdu', 'nepřijdeme', 'neprídem', 'nemohu', 'nemůžu', 'nemôžem', 'bohužel', 'bohužiaľ'],
    maybe: ['možná', 'možno', 'nevím', 'neviem'],
  },
  {
    code: 'hu', name: 'Hungarian',
    yes: ['igen', 'jövök', 'jövünk', 'ott leszek', 'ott leszünk', 'szívesen', 'persze', 'természetesen'],
    no: ['^nem', 'nem jövök', 'nem jövünk', 'nem tudok', 'nem tudunk', 'sajnos'],
    maybe: ['talán', 'nem tudom', 'nem vagyok biztos', 'lehet'],
    neg: ['nem', 'soha'],
  },
  {
    code: 'sh', name: 'Serbian / Croatian / Bosnian / Slovenian',
    yes: ['^da', 'dolazim', 'dolazimo', 'doći ću', 'doći ćemo', 'naravno', 'svakako', 'pridem', 'seveda'],
    no: ['^ne', 'ne mogu', 'ne možemo', 'ne dolazim', 'ne dolazimo', 'nažalost', 'ne morem', 'žal'],
    maybe: ['možda', 'ne znam', 'nisam siguran', 'nisam sigurna', 'mogoče', 'ne vem'],
    neg: ['ne', 'nikad'],
  },
  {
    code: 'el', name: 'Greek',
    yes: ['ναι', 'θα έρθω', 'θα έρθουμε', 'θα είμαι εκεί', 'θα είμαστε εκεί', 'βεβαίως', 'φυσικά', 'με χαρά', 'σίγουρα'],
    no: ['^όχι', '^οχι', 'δεν θα έρθω', 'δεν θα έρθουμε', 'δεν μπορώ', 'δεν μπορούμε', 'δυστυχώς'],
    maybe: ['ίσως', 'δεν ξέρω', 'δεν είμαι σίγουρος', 'δεν είμαι σίγουρη', 'πιθανόν'],
    neg: ['δεν', 'μην', 'όχι'],
  },
  {
    code: 'tr', name: 'Turkish',
    yes: ['evet', 'geleceğim', 'geleceğiz', 'katılacağım', 'katılacağız', 'orada olacağım', 'orada olacağız', 'tabii', 'tabii ki', 'memnuniyetle', 'kesinlikle', 'elbette'],
    no: ['^hayır', 'gelemeyeceğim', 'gelemeyeceğiz', 'katılamayacağım', 'katılamayacağız', 'gelemem', 'katılamam', 'gelmeyeceğim', 'maalesef', 'üzgünüm'],
    maybe: ['belki', 'emin değilim', 'bilmiyorum', 'muhtemelen'],
    stop: ['abonelikten çık', 'mail atmayın', 'mesaj atmayın'],
  },
  {
    code: 'ru', name: 'Russian',
    yes: ['да', 'приду', 'придём', 'придем', 'буду', 'будем', 'обязательно', 'с удовольствием', 'конечно', 'подтверждаю'],
    no: ['^нет', 'не приду', 'не придём', 'не придем', 'не смогу', 'не сможем', 'не буду', 'не будем', 'к сожалению'],
    maybe: ['может быть', 'возможно', 'не уверен', 'не уверена', 'не знаю', 'посмотрим', 'наверное'],
    stop: ['отписаться', 'отпишите', 'не пишите мне', 'перестаньте писать'],
    neg: ['не', 'нет', 'никогда'],
  },
  {
    code: 'uk', name: 'Ukrainian',
    yes: ['так', 'прийду', 'прийдемо', 'буду', 'будемо', 'звичайно', 'обов’язково', "обов'язково", 'із задоволенням'],
    no: ['^ні', 'не прийду', 'не прийдемо', 'не зможу', 'не зможемо', 'на жаль'],
    maybe: ['можливо', 'не знаю', 'не впевнений', 'не впевнена'],
    neg: ['не', 'ні', 'ніколи'],
  },
  {
    code: 'bg', name: 'Bulgarian',
    yes: ['^да', 'ще дойда', 'ще дойдем', 'разбира се', 'с удоволствие'],
    no: ['^не', 'няма да дойда', 'няма да дойдем', 'не мога', 'не можем', 'за съжаление'],
    maybe: ['може би', 'не знам', 'не съм сигурен', 'не съм сигурна'],
    neg: ['не', 'няма'],
  },
  {
    code: 'ar', name: 'Arabic',
    yes: ['نعم', 'أكيد', 'اكيد', 'سأحضر', 'سنحضر', 'سآتي', 'سناتي', 'بالتأكيد', 'بكل سرور', 'موافق', 'إيه', 'ايوه', 'أيوه', 'طبعا', 'طبعاً'],
    no: ['^لا', 'لن أحضر', 'لن احضر', 'لن نحضر', 'لا أستطيع', 'لا استطيع', 'لا نستطيع', 'معتذر', 'أعتذر', 'اعتذر', 'للأسف', 'للاسف'],
    maybe: ['ربما', 'لست متأكد', 'لست متأكدة', 'لا أعرف', 'لا اعرف', 'إن شاء الله', 'ان شاء الله', 'انشالله', 'إنشاء الله'],
    stop: ['توقف عن مراسلتي', 'توقفوا عن', 'لا ترسل', 'لا ترسلوا', 'إلغاء الاشتراك', 'الغاء الاشتراك'],
    neg: ['لا', 'لن', 'لم', 'ما', 'مش', 'مو'],
  },
  {
    code: 'he', name: 'Hebrew',
    yes: ['כן', 'אגיע', 'נגיע', 'אבוא', 'נבוא', 'בטח', 'בשמחה', 'בהחלט', 'מאשר', 'מאשרת'],
    no: ['^לא', 'לא אגיע', 'לא נגיע', 'לא אוכל', 'לא נוכל', 'לצערי', 'מצטער', 'מצטערת'],
    maybe: ['אולי', 'לא בטוח', 'לא בטוחה', 'לא יודע', 'לא יודעת'],
    stop: ['הסר אותי', 'תפסיקו לשלוח'],
    neg: ['לא', 'אין'],
  },
  {
    code: 'fa', name: 'Persian',
    yes: ['بله', 'آره', 'میام', 'می‌آیم', 'میآیم', 'می آیم', 'حتما', 'حتماً', 'شرکت می‌کنم', 'شرکت میکنم', 'با کمال میل'],
    no: ['^نه', 'نمیام', 'نمی‌آیم', 'نمیآیم', 'نمی آیم', 'نمی‌توانم', 'نمیتونم', 'نمی‌تونم', 'متاسفم', 'متأسفم', 'متاسفانه'],
    maybe: ['شاید', 'مطمئن نیستم', 'نمی‌دانم', 'نمیدونم'],
    neg: ['نه', 'نمی'],
  },
  {
    code: 'ur', name: 'Urdu',
    yes: ['جی ہاں', 'ہاں', 'آؤں گا', 'آؤں گی', 'آئیں گے', 'ضرور', 'بالکل', 'حاضر ہوں گا'],
    no: ['^نہیں', 'نہیں آ سکوں گا', 'نہیں آ سکوں گی', 'نہیں آؤں گا', 'نہیں آؤں گی', 'معذرت', 'معاف کیجیے', 'معاف کیجئے'],
    maybe: ['شاید', 'پتا نہیں', 'پتہ نہیں', 'یقین نہیں'],
    stop: ['پیغام مت بھیجیں', 'ای میل مت بھیجیں'],
    neg: ['نہیں', 'نہ', 'مت'],
    negAfter: true,
  },
  {
    code: 'bn', name: 'Bengali',
    yes: ['হ্যাঁ', 'হ্যা', 'আসব', 'আসবো', 'আসছি', 'অবশ্যই', 'থাকব', 'থাকবো', 'নিশ্চয়ই', 'ashbo', 'asbo', 'ashchi', 'obosshoi', 'aschi'],
    no: ['^না', 'আসব না', 'আসবো না', 'আসতে পারব না', 'আসতে পারবো না', 'পারব না', 'পারবো না', 'দুঃখিত', 'ashbo na', 'asbo na', 'parbo na', 'ashte parbo na'],
    maybe: ['হয়তো', 'হয়ত', 'জানি না', 'নিশ্চিত না', 'hoyto', 'jani na'],
    neg: ['না', 'নি', 'na'],
    negAfter: true,
  },
  {
    code: 'mr', name: 'Marathi',
    yes: ['^हो', 'होय', 'हो नक्की', 'येईन', 'येऊ', 'येतो', 'येते', 'येतोय', 'येतेय', 'येणार', 'येणारच', 'येऊ नक्की', 'नक्की', 'नक्कीच', 'नक्की येतो', 'नक्की येते', 'आम्ही येतो', 'आम्ही येऊ', 'जरूर', 'yein', 'yeto', 'yete', 'yetoy', 'yeu', 'yenar', 'nakki', 'nakkich', 'hoy', 'ho yeto', 'ho yete'],
    no: ['^नाही', '^नाय', 'येणार नाही', 'नाही येणार', 'येऊ शकणार नाही', 'येऊ शकत नाही', 'नाही येऊ शकत', 'येता येणार नाही', 'जमणार नाही', 'नाही जमणार', 'जमत नाही', 'शक्य नाही', 'माफ करा', 'क्षमस्व', 'yenar nahi', 'jamnar nahi', 'nahi jamnar', 'nahi yenar', 'yeta yenar nahi', 'yeu shakat nahi', 'shakya nahi', 'maaf kara'],
    maybe: ['कदाचित', 'माहित नाही', 'माहीत नाही', 'नक्की नाही', 'बघतो', 'बघते', 'बघू', 'सांगतो', 'सांगते', 'कळवतो', 'कळवते', 'कळवीन', 'प्रयत्न करतो', 'प्रयत्न करते', 'kadachit', 'mahit nahi', 'nakki nahi', 'baghto', 'baghte', 'baghu', 'sangto', 'sangte', 'kalavto', 'kalvto', 'kalvin', 'prayatna karto'],
    stop: ['मेल पाठवू नका', 'ईमेल पाठवू नका', 'संदेश पाठवू नका', 'मेसेज पाठवू नका', 'संपर्क करू नका', 'mail pathvu naka', 'message pathvu naka', 'sampark karu naka'],
    neg: ['नाही', 'नको', 'nahi', 'naka'],
    negAfter: true,
  },
  {
    code: 'gu', name: 'Gujarati',
    yes: ['હા', 'હાજી', 'આવીશ', 'આવીશું', 'ચોક્કસ', 'જરૂર', 'aavish', 'avish', 'aavishu', 'chokkas'],
    no: ['^ના', 'નહીં આવું', 'નહિ આવું', 'નહીં આવી શકું', 'નહિ આવી શકું', 'આવી શકીશ નહીં', 'આવી શકીશ નહિ', 'માફ કરશો', 'nahi aavu', 'nai aavu', 'nahi aavi shaku', 'nai aavi saku'],
    maybe: ['કદાચ', 'ખબર નથી', 'kadach', 'khabar nathi'],
    neg: ['નહીં', 'નહિ', 'નથી', 'ના'],
    negAfter: true,
  },
  {
    code: 'pa', name: 'Punjabi',
    yes: ['ਹਾਂ', 'ਜੀ ਹਾਂ', 'ਆਵਾਂਗਾ', 'ਆਵਾਂਗੀ', 'ਆਵਾਂਗੇ', 'ਜ਼ਰੂਰ', 'ਜਰੂਰ', 'ਪੱਕਾ', 'aavanga', 'avanga', 'aavangi', 'aavange'],
    no: ['^ਨਹੀਂ', 'ਨਹੀਂ ਆ ਸਕਾਂਗਾ', 'ਨਹੀਂ ਆ ਸਕਾਂਗੀ', 'ਨਹੀਂ ਆਵਾਂਗਾ', 'ਨਹੀਂ ਆਵਾਂਗੀ', 'ਮਾਫ਼ ਕਰਨਾ', 'ਮਾਫ ਕਰਨਾ', 'nahi aa sakanga', 'nai aa sakda'],
    maybe: ['ਸ਼ਾਇਦ', 'ਪਤਾ ਨਹੀਂ'],
    neg: ['ਨਹੀਂ', 'ਨਾ'],
    negAfter: true,
  },
  {
    code: 'or', name: 'Odia',
    yes: ['ହଁ', 'ଆସିବି', 'ନିଶ୍ଚୟ'],
    no: ['^ନା', 'ଆସିବି ନାହିଁ', 'ଆସିପାରିବି ନାହିଁ', 'ଆସି ପାରିବି ନାହିଁ', 'କ୍ଷମା କରିବେ'],
    maybe: ['ବୋଧହୁଏ', 'ଜାଣିନି'],
    neg: ['ନାହିଁ', 'ନା'],
    negAfter: true,
  },
  {
    code: 'as', name: 'Assamese',
    yes: ['হয়', 'আহিম', 'নিশ্চয়'],
    no: ['আহিব নোৱাৰিম', 'নাহোঁ', 'নাহিম'],
    maybe: ['হয়তো'],
    neg: ['নোৱাৰিম', 'নহয়'],
    negAfter: true,
  },
  {
    code: 'ne', name: 'Nepali',
    yes: ['हजुर', 'आउँछु', 'आउँछौं', 'आउनेछु', 'आउनेछौं', 'पक्कै', 'अवश्य', 'aunchu', 'pakkai'],
    no: ['आउँदिन', 'आउँदैनौं', 'आउन सक्दिन', 'आउन सक्दैनौं', 'सक्दिन', 'माफ गर्नुहोस्', 'aundina', 'auna sakdina'],
    maybe: ['सायद', 'थाहा छैन', 'thaha chaina'],
    neg: ['छैन', 'सक्दिन', 'होइन'],
    negAfter: true,
  },
  {
    code: 'ta', name: 'Tamil',
    yes: ['ஆம்', 'ஆமாம்', 'வருவேன்', 'வருகிறேன்', 'வருவோம்', 'வருகிறோம்', 'கண்டிப்பாக', 'நிச்சயமாக', 'varuven', 'varen', 'vaaren', 'varrom', 'kandippa', 'kandipa', 'aamaam', 'aama'],
    no: ['^இல்லை', 'வர முடியாது', 'வரமுடியாது', 'வரமாட்டேன்', 'வர மாட்டேன்', 'வர இயலாது', 'மன்னிக்கவும்', 'vara mudiyadhu', 'vara mudiyathu', 'vara mudiyaadhu', 'varamaten', 'varamatten', 'varala', 'illa', 'illai'],
    maybe: ['ஒருவேளை', 'தெரியவில்லை', 'தெரியாது', 'theriyala', 'theriyadhu', 'oruvelai'],
    neg: ['இல்லை', 'முடியாது', 'மாட்டேன்', 'illa', 'illai'],
    negAfter: true,
  },
  {
    code: 'te', name: 'Telugu',
    yes: ['అవును', 'వస్తాను', 'వస్తాము', 'వస్తాం', 'తప్పకుండా', 'తప్పక', 'vastanu', 'vasthanu', 'vastam', 'tappakunda', 'thappakunda', 'avunu'],
    no: ['^లేదు', 'రాలేను', 'రాను', 'రాలేము', 'కుదరదు', 'క్షమించండి', 'raalenu', 'ralenu', 'raanu', 'kudaradu', 'kudaradhu', 'ledu'],
    maybe: ['బహుశా', 'తెలియదు', 'bahusa', 'teliyadu', 'teliyadhu'],
    neg: ['లేదు', 'కాదు', 'ledu', 'kaadu'],
    negAfter: true,
  },
  {
    code: 'kn', name: 'Kannada',
    yes: ['ಹೌದು', 'ಬರುತ್ತೇನೆ', 'ಬರ್ತೀನಿ', 'ಬರುತ್ತೇವೆ', 'ಖಂಡಿತ', 'ಖಂಡಿತವಾಗಿ', 'barthini', 'bartheeni', 'barthene', 'barteeni', 'khandita', 'houdu'],
    no: ['^ಇಲ್ಲ', 'ಬರುವುದಿಲ್ಲ', 'ಬರಲ್ಲ', 'ಬರಲು ಆಗುವುದಿಲ್ಲ', 'ಬರೋಕೆ ಆಗಲ್ಲ', 'ಆಗಲ್ಲ', 'ಕ್ಷಮಿಸಿ', 'baralla', 'barolla', 'agalla', 'aagalla'],
    maybe: ['ಬಹುಶಃ', 'ಗೊತ್ತಿಲ್ಲ', 'gottilla', 'bahusha'],
    neg: ['ಇಲ್ಲ', 'illa'],
    negAfter: true,
  },
  {
    code: 'ml', name: 'Malayalam',
    yes: ['അതെ', 'വരും', 'വരാം', 'വരുന്നുണ്ട്', 'തീർച്ചയായും', 'ഉറപ്പായും', 'varam', 'varaam', 'varum', 'theerchayayum', 'urappayum'],
    no: ['^ഇല്ല', 'വരില്ല', 'വരാൻ കഴിയില്ല', 'പറ്റില്ല', 'വരാൻ പറ്റില്ല', 'ക്ഷമിക്കണം', 'varilla', 'pattilla', 'varan pattilla', 'varan kazhiyilla'],
    maybe: ['ചിലപ്പോൾ', 'അറിയില്ല', 'chilappol', 'ariyilla'],
    neg: ['ഇല്ല', 'illa'],
    negAfter: true,
  },
  {
    code: 'si', name: 'Sinhala',
    yes: ['ඔව්', 'එනවා', 'එන්නම්', 'අනිවාර්යයෙන්ම'],
    no: ['^නැහැ', '^නෑ', 'එන්න බැහැ', 'එන්න බෑ', 'එන්නේ නැහැ', 'බැහැ', 'සමාවෙන්න'],
    maybe: ['සමහරවිට', 'දන්නේ නැහැ'],
    neg: ['නැහැ', 'බැහැ', 'නෑ', 'බෑ'],
    negAfter: true,
  },
  {
    code: 'id', name: 'Indonesian / Malay',
    yes: ['ya', 'iya', 'hadir', 'akan hadir', 'datang', 'akan datang', 'bisa', 'boleh', 'siap', 'tentu', 'tentu saja', 'pasti', 'pasti datang', 'dengan senang hati', 'oke'],
    no: ['^tidak', '^tak', '^nggak', '^gak', 'tidak bisa', 'tidak dapat', 'tidak hadir', 'tidak datang', 'tak dapat', 'tak boleh', 'tak hadir', 'tak datang', 'nggak bisa', 'gak bisa', 'ga bisa', 'enggak bisa', 'berhalangan', 'maaf'],
    maybe: ['mungkin', 'belum tahu', 'belum tau', 'belum pasti', 'kurang tahu', 'tak pasti', 'tidak pasti', 'insya allah', 'insyaallah', 'kabari nanti', 'nanti saya kabari'],
    stop: ['berhenti mengirim', 'jangan kirim'],
    neg: ['tidak', 'tak', 'nggak', 'gak', 'ga', 'enggak', 'belum', 'bukan'],
  },
  {
    code: 'tl', name: 'Filipino (Tagalog)',
    yes: ['oo', 'opo', 'oo naman', 'pupunta ako', 'pupunta kami', 'dadalo ako', 'dadalo kami', 'sige', 'syempre', 'siyempre'],
    no: ['^hindi', 'hindi ako makakapunta', 'hindi kami makakapunta', 'hindi makakadalo', 'di ako makakapunta', 'hindi po', 'pasensya', 'pasensiya'],
    maybe: ['siguro', 'baka', 'hindi ko alam', 'hindi sigurado', 'di sigurado'],
    neg: ['hindi', 'di'],
  },
  {
    code: 'vi', name: 'Vietnamese',
    yes: ['có', 'vâng', 'dạ', 'chắc chắn', 'sẽ đến', 'sẽ tới', 'sẽ tham dự', 'tôi đến', 'đồng ý', 'được ạ'],
    no: ['^không', 'không thể', 'không đến', 'không tới', 'không tham dự', 'không đi được', 'xin lỗi', 'rất tiếc'],
    maybe: ['có thể', 'chưa chắc', 'không biết', 'không chắc', 'để xem'],
    neg: ['không', 'chẳng', 'chưa'],
  },
  {
    code: 'th', name: 'Thai',
    yes: ['ใช่', 'ไปค่ะ', 'ไปครับ', 'ไปแน่นอน', 'ไปได้', 'เข้าร่วม', 'ได้ค่ะ', 'ได้ครับ', 'ยินดี'],
    no: ['ไม่ไป', 'ไปไม่ได้', 'ไม่สามารถ', 'ไม่สะดวก', 'ไม่ได้ไป', 'ไม่เข้าร่วม', 'ขอโทษ', 'เสียใจ'],
    maybe: ['อาจจะ', 'ไม่แน่ใจ', 'ยังไม่แน่'],
    stop: ['เลิกส่ง', 'อย่าส่ง'],
    neg: ['ไม่'],
  },
  {
    code: 'lo', name: 'Lao',
    yes: ['ແມ່ນ', 'ໄປ', 'ເຂົ້າຮ່ວມ'],
    no: ['ບໍ່ໄປ', 'ໄປບໍ່ໄດ້', 'ບໍ່ສາມາດ'],
    maybe: ['ອາດຈະ'],
    neg: ['ບໍ່'],
  },
  {
    code: 'km', name: 'Khmer',
    yes: ['បាទ', 'ចាស', 'នឹងមក', 'ចូលរួម'],
    no: ['មិនអាច', 'មិនមក', 'សុំទោស'],
    maybe: ['ប្រហែល'],
    neg: ['មិន'],
  },
  {
    code: 'my', name: 'Burmese',
    yes: ['ဟုတ်ကဲ့', 'လာမယ်', 'တက်ရောက်မယ်'],
    no: ['မလာနိုင်', 'မလာဘူး', 'တက်ရောက်နိုင်မှာမဟုတ်'],
    maybe: ['ဖြစ်နိုင်'],
    neg: ['မ'],
  },
  {
    code: 'zh', name: 'Chinese',
    yes: ['是的', '好的', '好啊', '会来', '會來', '会去', '會去', '参加', '參加', '出席', '一定来', '一定來', '一定到', '没问题', '沒問題', '能来', '能來', '我来', '我來', '可以来', '可以來', '准时到', '準時到', '乐意', '樂意'],
    no: ['不来', '不來', '不去', '不能', '来不了', '來不了', '去不了', '不参加', '不參加', '不出席', '抱歉', '对不起', '對不起', '没空', '沒空', '没时间', '沒時間', '遗憾', '遺憾'],
    maybe: ['也许', '也許', '可能', '不确定', '不確定', '看情况', '看情況', '再说', '再說', '不一定', '说不定', '說不定'],
    stop: ['别再发', '別再發', '不要再发', '不要再發', '退订', '退訂'],
    neg: ['不', '没', '沒', '别', '別'],
  },
  {
    code: 'ja', name: 'Japanese',
    yes: ['はい', '参加します', '出席します', '伺います', 'うかがいます', '行きます', 'いきます', '喜んで', 'よろこんで', '参加させていただきます', '出席させていただきます', 'もちろん'],
    no: ['いいえ', '欠席', '参加できません', '出席できません', '行けません', 'いけません', '伺えません', '残念ながら', '申し訳'],
    maybe: ['たぶん', '多分', '未定', 'わかりません', '分かりません', 'かもしれません'],
    stop: ['配信停止', '送らないで'],
    neg: ['不'],
    negAfter: true,
  },
  {
    code: 'ko', name: 'Korean',
    yes: ['네', '예', '참석하겠*', '참석할게*', '참석합니다', '갈게*', '가겠습니다', '물론*', '당연하*', '좋아요'],
    no: ['아니요', '아니오', '^아뇨', '불참*', '참석하지 못*', '참석 못*', '못 가*', '못 갈*', '참석이 어렵*', '참석하기 어렵*', '죄송*'],
    maybe: ['아마*', '글쎄*', '모르겠*', '확실하지 않*'],
    stop: ['수신거부', '보내지 마*'],
    neg: ['안', '못'],
  },
  {
    code: 'sw', name: 'Swahili',
    yes: ['ndiyo', 'ndio', 'nitakuja', 'tutakuja', 'nitahudhuria', 'tutahudhuria', 'bila shaka', 'sawa'],
    no: ['hapana', 'sitaweza', 'hatutaweza', 'sitakuja', 'hatutakuja', 'sitahudhuria', 'samahani'],
    maybe: ['labda', 'sijui', 'sina uhakika'],
  },
  {
    code: 'am', name: 'Amharic',
    yes: ['አዎ', 'እመጣለሁ', 'እንመጣለን', 'በእርግጠኝነት'],
    no: ['^አይ', 'አልመጣም', 'አንመጣም', 'አልችልም', 'ይቅርታ'],
    maybe: ['ምናልባት', 'አላውቅም'],
  },
  {
    code: 'ha', name: 'Hausa / Yoruba / Igbo',
    yes: ['^eh', 'zan zo', 'za mu zo', 'bẹẹni', 'beeni', 'maa wa', 'ee', 'aga m abia'],
    no: ['^a\'a', 'ba zan zo ba', 'rara', 'mi o ni wa', 'agaghị m abịa', 'agaghi m abia'],
    maybe: ['watakila', 'boya', 'ma ọ bụ', 'ama m'],
  },
  {
    code: 'zu', name: 'Zulu / Xhosa',
    yes: ['yebo', 'ewe', 'ngizofika', 'ndiza kuza'],
    no: ['^cha', 'hayi', 'angeke ngifike', 'andizukuza'],
    maybe: ['mhlawumbe', 'angazi', 'andazi'],
  },
  {
    code: 'ms-latn', name: 'Roman Urdu / Hinglish extras',
    yes: ['ji haan', 'ji han', 'insha allah aaunga', 'zaroor aaunga'],
    no: ['nahi aa sakunga', 'nahi aa sakti', 'nahi aa sakta', 'maazrat', 'maazrat chahta'],
    maybe: ['inshallah', 'insha allah', 'inshaallah'],
  },
];

// ---------------------------------------------------------------------------
// Dietary words across languages, keyed to the labels classify.ts uses.
// ---------------------------------------------------------------------------

export const DIET_WORDS: Record<string, string[]> = {
  vegan: ['vegano', 'vegana', 'veganos', 'veganas', 'végane', 'végan', 'végétalien', 'végétalienne', 'veganer', 'veganerin', 'vegaani', 'weganin', 'weganka', 'wegański', 'веган*', 'צמחוני טבעוני', 'טבעוני*', 'نباتي صرف', 'وگان', 'ভেগান', 'वीगन', 'வீகன்', '纯素', '純素', 'ヴィーガン', 'ビーガン', '비건', 'วีแกน', 'thuần chay', 'vegetalian'],
  vegetarian: ['vegetariano', 'vegetariana', 'vegetarianos', 'vegetarianas', 'végétarien', 'végétarienne', 'végétariens', 'vegetarisch', 'vegetarier', 'vegetarierin', 'vegetarisk', 'vegetariër', 'kasvissyöjä', 'wegetarian*', 'vegetarián*', 'vegetarijan*', 'vejetaryen', 'vegetaryen', 'вегетариан*', 'вегетаріан*', 'نباتي', 'نباتية', 'צמחוני*', 'گیاهخوار', 'سبزی خور', 'سبزی خور', 'নিরামিষ', 'নিরামিষাশী', 'शाकाहारी', 'શાકાહારી', 'ਸ਼ਾਕਾਹਾਰੀ', 'ਸ਼ਾਕਾਹਾਰੀ', 'சைவம்', 'சைவ', 'శాకాహారి', 'ಸಸ್ಯಾಹಾರಿ', 'സസ്യാഹാരി', 'ନିରାମିଷ', 'නිර්මාංශ', '素食', '吃素', 'ベジタリアン', '菜食', '채식*', 'มังสวิรัติ', 'ăn chay', 'vegetarian', 'sayuran saja', 'nirameesh', 'niramish', 'saiva', 'shakahari', 'pure veg'],
  jain: ['जैन', 'જૈન', 'ਜੈਨ', 'ஜைன', 'ಜೈನ', 'ജൈന', 'jaina'],
  halal: ['halal', 'halāl', 'حلال', 'халяль', 'халяль', 'халал', 'helal', '清真', 'ハラール', 'ハラル', '할랄', 'ฮาลาล', 'हलाल', 'হালাল', 'ஹலால்', 'ഹലാൽ'],
  'gluten-free': ['sin gluten', 'sans gluten', 'glutenfrei', 'senza glutine', 'sem glúten', 'sem gluten', 'glutenvrij', 'glutenfri', 'gluteeniton', 'bezglutenow*', 'без глютена', 'без глютену', 'glütensiz', 'خالي من الغلوتين', 'ללא גלוטן', '无麸质', '無麩質', 'グルテンフリー', '글루텐 프리', 'ไม่มีกลูเตน', 'không gluten', 'celíaco', 'celíaca', 'cœliaque', 'zöliakie', 'celiachia'],
  'dairy-free': ['sin lácteos', 'sin lactosa', 'sans lactose', 'sans produits laitiers', 'laktosefrei', 'senza lattosio', 'sem lactose', 'lactosevrij', 'laktosfri', 'без лактозы', 'laktozsuz', 'ללא לקטוז', '乳糖不耐', '不喝牛奶', '乳製品', '유당', 'ไม่ทานนม'],
  'nut allergy': ['alergia a los frutos secos', 'alergia al cacahuete', 'alergia al maní', 'allergie aux noix', 'allergie aux arachides', 'nussallergie', 'erdnussallergie', 'allergia alle noci', 'alergia a amendoim', 'notenallergie', 'аллергия на орехи', 'fıstık alerjisi', 'حساسية المكسرات', 'אלרגיה לאגוזים', '坚果过敏', '堅果過敏', '花生过敏', '花生過敏', 'ナッツアレルギー', 'ピーナッツアレルギー', '견과류 알레르기', 'แพ้ถั่ว', 'dị ứng đậu phộng'],
  'egg-free': ['sin huevo', 'sans œuf', 'sans oeuf', 'ohne ei', 'senza uova', 'sem ovo', 'zonder ei', 'без яиц', 'yumurtasız', 'بدون بيض', '不吃蛋', '不吃鸡蛋', '卵なし', '卵アレルギー', '계란 알레르기', 'ไม่ทานไข่'],
  'shellfish allergy': ['alergia al marisco', 'alergia a los mariscos', 'allergie aux fruits de mer', 'allergie aux crustacés', 'schalentierallergie', 'allergia ai crostacei', 'alergia a frutos do mar', 'schaaldierallergie', 'аллергия на морепродукты', 'حساسية المأكولات البحرية', '海鲜过敏', '海鮮過敏', '甲殻類アレルギー', '갑각류 알레르기', 'แพ้อาหารทะเล', 'dị ứng hải sản'],
};

// ---------------------------------------------------------------------------
// Matching.
// ---------------------------------------------------------------------------

const LETTER = '[\\p{L}\\p{M}\\p{N}]';
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Extended_Pictographic}✔✖❌✅]/u;

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Compiles one lexicon phrase into a global, Unicode-aware regular expression. */
export function compilePhrase(phrase: string): RegExp {
  let p = phrase.normalize('NFC');
  const anchored = p.startsWith('^') && p.length > 1;
  if (anchored) p = p.slice(1);
  const prefix = p.endsWith('*') && p.length > 1;
  if (prefix) p = p.slice(0, -1);
  const unspaced = UNSPACED.test(p) || !/[\p{L}\p{N}]/u.test(p);
  const body = escape(p)
    .replace(/\s+/g, '[\\s\\u200c\\u00a0]+')
    .replace(/['’]/g, "['’]")
    .replace(/‌/g, '[\\u200c\\s]?');
  const before = anchored ? '^[\\s\\p{P}\\p{S}]*' : unspaced ? '' : `(?<!${LETTER})`;
  const after = unspaced || prefix ? '' : `(?!${LETTER})`;
  // A bare number answer ("1", "2") must be the whole reply.
  const whole = anchored && /^\d+$/.test(p) ? '[\\s\\p{P}]*$' : '';
  return new RegExp(`${before}(?:${body})${after}${whole}`, 'giu');
}

/** A phrase's regex plus a plain fragment that must appear in the text for it to have any chance. */
interface Phrase { re: RegExp; key: string }

/** Lower-cased, NFC, with curly apostrophes straightened: the form the quick pre-check runs on. */
function fold(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/’/g, "'");
}

function phrase(p: string): Phrase {
  const core = fold(p.replace(/^\^/, '').replace(/\*$/, ''));
  const key = core.split(/[\s\u200c\u00a0']+/).sort((a, b) => b.length - a.length)[0] ?? '';
  return { re: compilePhrase(p), key };
}

interface Compiled {
  lang: Lang;
  yes: Phrase[];
  no: Phrase[];
  maybe: Phrase[];
  stop: Phrase[];
  neg: Set<string>;
  negUnspaced: string[];
}

let compiled: Compiled[] | null = null;
function lexicon(): Compiled[] {
  compiled ??= LANGUAGES.map((lang) => ({
    lang,
    yes: lang.yes.map(phrase),
    no: lang.no.map(phrase),
    maybe: (lang.maybe ?? []).map(phrase),
    stop: (lang.stop ?? []).map(phrase),
    neg: new Set((lang.neg ?? []).filter((n) => !UNSPACED.test(n)).map((n) => n.toLowerCase())),
    negUnspaced: (lang.neg ?? []).filter((n) => UNSPACED.test(n)),
  }));
  return compiled;
}

interface Hit { start: number; end: number; lang: Compiled }

function hits(text: string, folded: string, phrases: Phrase[], lang: Compiled): Hit[] {
  const out: Hit[] = [];
  for (const { re, key } of phrases) {
    if (key && !folded.includes(key)) continue;
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) {
      const lead = m[0].length - m[0].replace(/^[\s\p{P}\p{S}]+/u, '').length;
      out.push({ start: (m.index ?? 0) + lead, end: (m.index ?? 0) + m[0].length, lang });
    }
  }
  return out;
}

const TOKEN_SPLIT = /[^\p{L}\p{M}\p{N}]+/u;

/** True when a yes at [start, end) sits next to one of its language's negation words. */
function negated(text: string, h: Hit): boolean {
  const { neg, negUnspaced, lang } = h.lang;
  const before = text.slice(Math.max(0, h.start - 30), h.start);
  const after = text.slice(h.end, h.end + 30);
  if (negUnspaced.length) {
    const near = before.slice(-3);
    if (negUnspaced.some((n) => near.includes(n))) return true;
    if (lang.negAfter && negUnspaced.some((n) => after.slice(0, 3).includes(n))) return true;
  }
  if (neg.size) {
    const prev = before.split(TOKEN_SPLIT).filter(Boolean).slice(-2).map((t) => t.toLowerCase());
    if (prev.some((t) => neg.has(t))) return true;
    if (lang.negAfter) {
      const next = after.split(TOKEN_SPLIT).filter(Boolean).slice(0, 2).map((t) => t.toLowerCase());
      if (next.some((t) => neg.has(t))) return true;
    }
  }
  return false;
}

const inside = (a: Hit, b: Hit) => b.start <= a.start && a.end <= b.end && b.end - b.start > a.end - a.start;

export interface Reading {
  yes: boolean;
  no: boolean;
  maybe: boolean;
  stop: boolean;
  /** Names of the languages whose words were found, most hits first. */
  languages: string[];
}

/** Reads yes / no / maybe / stop signals from a reply in any language in the lexicon. */
export function readMultilingual(input: string): Reading {
  const text = (input ?? '').normalize('NFC');
  const yes: Hit[] = [];
  const no: Hit[] = [];
  const maybe: Hit[] = [];
  const stop: Hit[] = [];
  const folded = fold(text);
  for (const c of lexicon()) {
    yes.push(...hits(text, folded, c.yes, c));
    no.push(...hits(text, folded, c.no, c));
    maybe.push(...hits(text, folded, c.maybe, c));
    stop.push(...hits(text, folded, c.stop, c));
  }
  // A maybe phrase can contain a no word ("no estoy seguro", "不确定") or a yes word ("có thể").
  const within = (a: Hit, b: Hit) => b.start <= a.start && a.end <= b.end;
  const noKept = no.filter((h) => !yes.some((y) => inside(h, y)) && !maybe.some((m) => within(h, m)));
  const yesKept = yes.filter(
    (h) => !no.some((n) => inside(h, n)) && !maybe.some((m) => within(h, m)) && !negated(text, h),
  );
  const count = new Map<string, number>();
  for (const h of [...yesKept, ...noKept, ...maybe, ...stop]) {
    if (h.lang.lang.code === 'universal') continue;
    count.set(h.lang.lang.name, (count.get(h.lang.lang.name) ?? 0) + 1);
  }
  let yesOut = yesKept.length > 0;
  let noOut = noKept.length > 0;
  // The same word can mean yes in one language and no in another (Polish "tak" is yes, Malay "tak" is no).
  // When the yes and the no come from different languages, the language with clearly more matching
  // words decides. A tie stays unclear.
  if (yesOut && noOut) {
    const byLang = new Map<string, { yes: number; no: number }>();
    for (const h of yesKept) { const e = byLang.get(h.lang.lang.code) ?? { yes: 0, no: 0 }; e.yes++; byLang.set(h.lang.lang.code, e); }
    for (const h of noKept) { const e = byLang.get(h.lang.lang.code) ?? { yes: 0, no: 0 }; e.no++; byLang.set(h.lang.lang.code, e); }
    const ranked = [...byLang.values()].sort((a, b) => b.yes + b.no - (a.yes + a.no));
    const [top, next] = ranked;
    if (top && (!next || top.yes + top.no > next.yes + next.no) && !(top.yes && top.no)) {
      yesOut = top.yes > 0;
      noOut = top.no > 0;
    }
  }
  return {
    yes: yesOut,
    no: noOut,
    maybe: maybe.length > 0,
    stop: stop.length > 0,
    languages: [...count.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n),
  };
}

let dietCompiled: [string, Phrase[]][] | null = null;
/** Dietary labels found in a reply written in any language in the lexicon. */
export function multilingualDiet(input: string): string[] {
  const text = (input ?? '').normalize('NFC');
  dietCompiled ??= Object.entries(DIET_WORDS).map(([label, words]) => [label, words.map(phrase)]);
  const folded = fold(text);
  const found: string[] = [];
  for (const [label, phrases] of dietCompiled) {
    if (phrases.some(({ re, key }) => (!key || folded.includes(key)) && ((re.lastIndex = 0), re.test(text)))) found.push(label);
  }
  return found;
}

/** Number of languages (besides English and Hindi, which classify.ts reads) in the lexicon. */
export const LANGUAGE_COUNT = LANGUAGES.filter((l) => l.code !== 'universal').length;

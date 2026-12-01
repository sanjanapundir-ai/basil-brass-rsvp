/**
 * Guest-facing translations for the one-click RSVP page.
 *
 * Each language is one array in KEYS order, so adding a language is one entry. A missing or empty
 * string falls back to English. {name}, {n} and {date} are filled in by t().
 */

export const KEYS = [
  'invited', 'dear', 'intro', 'changeUntil', 'toldDeclined', 'toldComing', 'toldComingWith', 'closedConfirmed', 'closed',
  'personal', 'badTitle', 'badText', 'question', 'accept', 'acceptSub', 'decline', 'declineSub', 'guests', 'guestsHint',
  'diet', 'note', 'optional', 'send', 'update', 'sending', 'choose', 'thanksYes', 'thanksNo', 'saved', 'waitlist', 'miss',
  'addCal', 'change', 'language', 'people',
] as const;
export type Key = (typeof KEYS)[number];

/** Diet values stored on the guest, in the order of each language's `diets` array. */
export const DIET_VALUES = ['vegetarian', 'vegan', 'jain', 'halal', 'gluten-free', 'dairy-free', 'nut allergy', 'egg-free', 'shellfish allergy'];

interface Locale { code: string; name: string; dir?: 'rtl'; intl: string; s: string[]; diets: string[] }

export const LOCALES: Locale[] = [
  { code: 'en', name: 'English', intl: 'en-IN', s: [
    'You’re invited', 'Dear {name},', 'We’d love to know if you can join us. It takes ten seconds. Please answer by {date}.', 'You can change your answer until {date}.', 'You told us you can’t make it.', 'You told us you’re coming.', 'You told us you’re coming with {n} more.', 'Replies have closed and you’re confirmed. If you can no longer come, let us know so we can offer your place to someone on the waitlist.', 'Replies for this event have closed. If you still hope to come, please contact your host directly.',
    'This link is personal to you. Please don’t forward it.', 'This link isn’t working', 'It may have been mistyped, or the event has been removed. Please reply to your invitation email instead.', 'Will you join us?', 'Joyfully accept', 'Yes, I’ll be there', 'Regretfully decline', 'I can’t make it', 'Guests with you', 'Partner, family or friends, not counting you',
    'Any dietary needs?', 'Anything the chef should know?', '(optional)', 'Send my answer', 'Update my answer', 'Sending…', 'Please choose an answer.', 'Wonderful, {name}.', 'Thank you, {name}.', 'We’ve saved your place. You can change your answer any time before replies close.', 'You’re on the waitlist. We’ll write the moment a place opens up.', 'We’ll miss you. If your plans change, open this link again.',
    'Add to calendar', 'Change my answer', 'Language', '{n} people'],
    diets: ['Vegetarian', 'Vegan', 'Jain', 'Halal', 'Gluten-free', 'Dairy-free', 'Nut allergy', 'Egg-free', 'Shellfish allergy'] },
  { code: 'hi', name: 'हिन्दी', intl: 'hi-IN', s: [
    'आपको आमंत्रित किया गया है', 'प्रिय {name},', 'हमें बताइए कि क्या आप हमारे साथ होंगे। बस दस सेकंड लगेंगे। कृपया {date} तक जवाब दें।', 'आप {date} तक अपना जवाब बदल सकते हैं।', 'आपने बताया कि आप नहीं आ पाएँगे।', 'आपने बताया कि आप आ रहे हैं।', 'आपने बताया कि आप {n} और लोगों के साथ आ रहे हैं।', 'जवाब बंद हो गए हैं और आपकी जगह पक्की है। अगर अब नहीं आ सकते, तो बताइए ताकि हम आपकी जगह प्रतीक्षा सूची में किसी को दे सकें।', 'इस कार्यक्रम के जवाब बंद हो गए हैं। अगर आप अब भी आना चाहते हैं, तो सीधे मेज़बान से संपर्क करें।',
    'यह लिंक केवल आपके लिए है। कृपया इसे आगे न भेजें।', 'यह लिंक काम नहीं कर रहा', 'हो सकता है यह गलत लिखा गया हो या कार्यक्रम हटा दिया गया हो। कृपया अपने निमंत्रण ईमेल का जवाब दें।', 'क्या आप हमारे साथ होंगे?', 'ख़ुशी से स्वीकार', 'हाँ, मैं आऊँगा/आऊँगी', 'खेद सहित अस्वीकार', 'मैं नहीं आ पाऊँगा/पाऊँगी', 'आपके साथ मेहमान', 'जीवनसाथी, परिवार या दोस्त, आपको छोड़कर',
    'खाने से जुड़ी कोई ज़रूरत?', 'शेफ़ को कुछ बताना है?', '(वैकल्पिक)', 'जवाब भेजें', 'जवाब बदलें', 'भेज रहे हैं…', 'कृपया एक जवाब चुनें।', 'बहुत बढ़िया, {name}।', 'धन्यवाद, {name}।', 'आपकी जगह सुरक्षित है। जवाब बंद होने से पहले आप कभी भी बदल सकते हैं।', 'आप प्रतीक्षा सूची में हैं। जगह खाली होते ही हम आपको लिखेंगे।', 'आपकी कमी खलेगी। योजना बदले तो यह लिंक फिर खोलें।',
    'कैलेंडर में जोड़ें', 'जवाब बदलें', 'भाषा', '{n} लोग'],
    diets: ['शाकाहारी', 'वीगन', 'जैन', 'हलाल', 'ग्लूटेन-मुक्त', 'डेयरी-मुक्त', 'मेवे से एलर्जी', 'बिना अंडे', 'शेलफ़िश से एलर्जी'] },
  { code: 'mr', name: 'मराठी', intl: 'mr-IN', s: [
    'आपल्याला आमंत्रण आहे', 'प्रिय {name},', 'आपण येऊ शकाल का ते कळवा. फक्त दहा सेकंद लागतील. कृपया {date} पर्यंत उत्तर द्या.', '{date} पर्यंत आपण उत्तर बदलू शकता.', 'आपण येऊ शकणार नाही असे कळवले.', 'आपण येत आहात असे कळवले.', 'आपण आणखी {n} जणांसह येत आहात असे कळवले.', 'उत्तरे बंद झाली आहेत आणि आपली जागा निश्चित आहे. येऊ शकत नसल्यास कळवा, म्हणजे प्रतीक्षा यादीतील कोणाला जागा देता येईल.', 'या कार्यक्रमाची उत्तरे बंद झाली आहेत. अजूनही यायचे असल्यास थेट यजमानांशी संपर्क साधा.',
    'ही लिंक फक्त आपल्यासाठी आहे. कृपया पुढे पाठवू नका.', 'ही लिंक चालत नाही', 'कदाचित चुकीची टाइप झाली असेल किंवा कार्यक्रम काढला असेल. आपल्या आमंत्रण ईमेलला उत्तर द्या.', 'आपण याल का?', 'आनंदाने स्वीकार', 'हो, मी येईन', 'खेदाने नकार', 'मी येऊ शकणार नाही', 'आपल्यासोबत पाहुणे', 'जोडीदार, कुटुंब किंवा मित्र, आपल्याशिवाय',
    'आहाराच्या काही गरजा?', 'शेफला काही सांगायचे?', '(ऐच्छिक)', 'उत्तर पाठवा', 'उत्तर बदला', 'पाठवत आहोत…', 'कृपया एक उत्तर निवडा.', 'छान, {name}.', 'धन्यवाद, {name}.', 'आपली जागा राखली आहे. उत्तरे बंद होण्यापूर्वी कधीही बदलू शकता.', 'आपण प्रतीक्षा यादीत आहात. जागा मिळताच कळवू.', 'आपली आठवण येईल. योजना बदलल्यास ही लिंक पुन्हा उघडा.',
    'कॅलेंडरमध्ये जोडा', 'उत्तर बदला', 'भाषा', '{n} जण'],
    diets: ['शाकाहारी', 'व्हीगन', 'जैन', 'हलाल', 'ग्लूटेन-मुक्त', 'दुग्ध-मुक्त', 'सुकामेवा ॲलर्जी', 'अंडी नाही', 'शेलफिश ॲलर्जी'] },
  { code: 'bn', name: 'বাংলা', intl: 'bn-IN', s: [
    'আপনাকে আমন্ত্রণ জানানো হচ্ছে', 'প্রিয় {name},', 'আপনি আসতে পারবেন কিনা জানালে খুশি হব। মাত্র দশ সেকেন্ড লাগবে। অনুগ্রহ করে {date}-এর মধ্যে জানান।', '{date} পর্যন্ত আপনি উত্তর বদলাতে পারবেন।', 'আপনি জানিয়েছেন যে আসতে পারবেন না।', 'আপনি জানিয়েছেন যে আসছেন।', 'আপনি জানিয়েছেন যে আরও {n} জনকে নিয়ে আসছেন।', 'উত্তর দেওয়া বন্ধ হয়েছে এবং আপনার জায়গা নিশ্চিত। আসতে না পারলে জানান, যাতে অপেক্ষমাণ কাউকে জায়গাটি দিতে পারি।', 'এই অনুষ্ঠানের উত্তর দেওয়া বন্ধ হয়েছে। এখনও আসতে চাইলে সরাসরি আয়োজকের সঙ্গে যোগাযোগ করুন।',
    'এই লিংকটি শুধু আপনার জন্য। অনুগ্রহ করে অন্যকে পাঠাবেন না।', 'লিংকটি কাজ করছে না', 'হয়তো ভুল টাইপ হয়েছে বা অনুষ্ঠানটি সরানো হয়েছে। আপনার আমন্ত্রণ ইমেলের উত্তর দিন।', 'আপনি কি আসবেন?', 'সানন্দে আসছি', 'হ্যাঁ, আমি থাকব', 'দুঃখিত, আসতে পারছি না', 'আমি আসতে পারব না', 'আপনার সঙ্গে অতিথি', 'সঙ্গী, পরিবার বা বন্ধু, আপনাকে বাদ দিয়ে',
    'খাবারের কোনো বিশেষ প্রয়োজন?', 'রাঁধুনিকে কিছু জানাতে চান?', '(ঐচ্ছিক)', 'উত্তর পাঠান', 'উত্তর বদলান', 'পাঠানো হচ্ছে…', 'অনুগ্রহ করে একটি উত্তর বেছে নিন।', 'চমৎকার, {name}।', 'ধন্যবাদ, {name}।', 'আপনার জায়গা রাখা হয়েছে। উত্তর বন্ধ হওয়ার আগে যেকোনো সময় বদলাতে পারবেন।', 'আপনি অপেক্ষমাণ তালিকায় আছেন। জায়গা খালি হলেই জানাব।', 'আপনাকে মিস করব। পরিকল্পনা বদলালে লিংকটি আবার খুলুন।',
    'ক্যালেন্ডারে যোগ করুন', 'উত্তর বদলান', 'ভাষা', '{n} জন'],
    diets: ['নিরামিষ', 'ভেগান', 'জৈন', 'হালাল', 'গ্লুটেন-মুক্ত', 'দুগ্ধ-মুক্ত', 'বাদামে অ্যালার্জি', 'ডিম ছাড়া', 'শেলফিশে অ্যালার্জি'] },
  { code: 'ta', name: 'தமிழ்', intl: 'ta-IN', s: [
    'உங்களை அன்புடன் அழைக்கிறோம்', 'அன்புள்ள {name},', 'நீங்கள் வர முடியுமா என்று தெரிவியுங்கள். பத்து வினாடிகள் போதும். {date}க்குள் பதில் அளிக்கவும்.', '{date} வரை உங்கள் பதிலை மாற்றலாம்.', 'நீங்கள் வர முடியாது என்று தெரிவித்தீர்கள்.', 'நீங்கள் வருவதாக தெரிவித்தீர்கள்.', 'நீங்கள் மேலும் {n} பேருடன் வருவதாக தெரிவித்தீர்கள்.', 'பதில்கள் முடிந்துவிட்டன, உங்கள் இடம் உறுதி. வர முடியாவிட்டால் தெரிவியுங்கள், காத்திருப்பில் உள்ளவருக்கு இடம் தருவோம்.', 'இந்த நிகழ்வுக்கான பதில்கள் முடிந்துவிட்டன. இன்னும் வர விரும்பினால் நேரடியாக விருந்தளிப்பவரை தொடர்பு கொள்ளுங்கள்.',
    'இந்த இணைப்பு உங்களுக்கு மட்டுமே. பகிர வேண்டாம்.', 'இந்த இணைப்பு வேலை செய்யவில்லை', 'தவறாக தட்டச்சு செய்யப்பட்டிருக்கலாம் அல்லது நிகழ்வு நீக்கப்பட்டிருக்கலாம். அழைப்பு மின்னஞ்சலுக்கு பதில் அனுப்புங்கள்.', 'நீங்கள் வருவீர்களா?', 'மகிழ்வுடன் ஏற்கிறேன்', 'ஆம், வருவேன்', 'வருத்தத்துடன் மறுக்கிறேன்', 'என்னால் வர முடியாது', 'உங்களுடன் விருந்தினர்', 'துணை, குடும்பம் அல்லது நண்பர்கள், உங்களைத் தவிர',
    'உணவு தேவைகள் ஏதேனும்?', 'சமையல்காரர் அறிய வேண்டியது?', '(விருப்பம்)', 'பதில் அனுப்பு', 'பதிலை மாற்று', 'அனுப்புகிறது…', 'ஒரு பதிலைத் தேர்ந்தெடுக்கவும்.', 'அருமை, {name}.', 'நன்றி, {name}.', 'உங்கள் இடம் சேமிக்கப்பட்டது. பதில்கள் முடியும் முன் எப்போது வேண்டுமானாலும் மாற்றலாம்.', 'நீங்கள் காத்திருப்பு பட்டியலில் உள்ளீர்கள். இடம் கிடைத்தவுடன் தெரிவிப்போம்.', 'உங்களை தவறவிடுவோம். திட்டம் மாறினால் இந்த இணைப்பை மீண்டும் திறக்கவும்.',
    'நாட்காட்டியில் சேர்', 'பதிலை மாற்று', 'மொழி', '{n} பேர்'],
    diets: ['சைவம்', 'வீகன்', 'ஜைன', 'ஹலால்', 'குளுட்டன் இல்லாத', 'பால் இல்லாத', 'கொட்டை ஒவ்வாமை', 'முட்டை இல்லாத', 'கடல் உணவு ஒவ்வாமை'] },
  { code: 'te', name: 'తెలుగు', intl: 'te-IN', s: [
    'మీకు ఆహ్వానం', 'ప్రియమైన {name},', 'మీరు రాగలరో తెలియజేయండి. పది సెకన్లు చాలు. దయచేసి {date} లోపు సమాధానం ఇవ్వండి.', '{date} వరకు మీ సమాధానాన్ని మార్చవచ్చు.', 'మీరు రాలేరని తెలిపారు.', 'మీరు వస్తున్నారని తెలిపారు.', 'మీరు మరో {n} మందితో వస్తున్నారని తెలిపారు.', 'సమాధానాలు ముగిశాయి, మీ స్థానం ఖరారైంది. రాలేకపోతే తెలియజేయండి, వెయిట్‌లిస్ట్‌లో ఉన్నవారికి ఇస్తాం.', 'ఈ కార్యక్రమానికి సమాధానాలు ముగిశాయి. ఇంకా రావాలనుకుంటే నేరుగా ఆతిథేయిని సంప్రదించండి.',
    'ఈ లింక్ మీకు మాత్రమే. దయచేసి ఫార్వర్డ్ చేయకండి.', 'ఈ లింక్ పనిచేయడం లేదు', 'తప్పుగా టైప్ అయి ఉండవచ్చు లేదా కార్యక్రమం తీసివేయబడి ఉండవచ్చు. మీ ఆహ్వాన ఇమెయిల్‌కు సమాధానం ఇవ్వండి.', 'మీరు వస్తారా?', 'సంతోషంగా అంగీకరిస్తున్నాను', 'అవును, వస్తాను', 'విచారంతో తిరస్కరిస్తున్నాను', 'నేను రాలేను', 'మీతో అతిథులు', 'భాగస్వామి, కుటుంబం లేదా స్నేహితులు, మిమ్మల్ని కాకుండా',
    'ఏవైనా ఆహార అవసరాలు?', 'చెఫ్‌కు ఏమైనా చెప్పాలా?', '(ఐచ్ఛికం)', 'సమాధానం పంపండి', 'సమాధానం మార్చండి', 'పంపుతోంది…', 'దయచేసి ఒక సమాధానం ఎంచుకోండి.', 'అద్భుతం, {name}.', 'ధన్యవాదాలు, {name}.', 'మీ స్థానం భద్రపరచబడింది. సమాధానాలు ముగిసేలోపు ఎప్పుడైనా మార్చవచ్చు.', 'మీరు వెయిట్‌లిస్ట్‌లో ఉన్నారు. స్థానం ఖాళీ కాగానే తెలియజేస్తాం.', 'మిమ్మల్ని మిస్ అవుతాం. ప్లాన్ మారితే ఈ లింక్ మళ్లీ తెరవండి.',
    'క్యాలెండర్‌కు జోడించండి', 'సమాధానం మార్చండి', 'భాష', '{n} మంది'],
    diets: ['శాకాహారం', 'వీగన్', 'జైన', 'హలాల్', 'గ్లూటెన్ లేని', 'పాల ఉత్పత్తులు లేని', 'గింజల అలెర్జీ', 'గుడ్డు లేని', 'షెల్‌ఫిష్ అలెర్జీ'] },
  { code: 'gu', name: 'ગુજરાતી', intl: 'gu-IN', s: [
    'આપને આમંત્રણ છે', 'પ્રિય {name},', 'આપ આવી શકશો કે નહીં તે જણાવો. માત્ર દસ સેકન્ડ લાગશે. કૃપા કરીને {date} સુધીમાં જવાબ આપો.', '{date} સુધી આપ જવાબ બદલી શકો છો.', 'આપે જણાવ્યું કે આપ નહીં આવી શકો.', 'આપે જણાવ્યું કે આપ આવો છો.', 'આપે જણાવ્યું કે આપ બીજા {n} જણ સાથે આવો છો.', 'જવાબો બંધ થયા છે અને આપની જગ્યા નક્કી છે. ન આવી શકો તો જણાવો, જેથી રાહ જોનારને જગ્યા આપી શકીએ.', 'આ કાર્યક્રમના જવાબો બંધ થયા છે. હજી આવવા ઈચ્છો તો સીધા યજમાનનો સંપર્ક કરો.',
    'આ લિંક ફક્ત આપના માટે છે. કૃપા કરીને આગળ ન મોકલશો.', 'આ લિંક કામ કરતી નથી', 'કદાચ ખોટી ટાઇપ થઈ હોય અથવા કાર્યક્રમ દૂર કરાયો હોય. આપના આમંત્રણ ઈમેલનો જવાબ આપો.', 'આપ આવશો?', 'આનંદથી સ્વીકાર', 'હા, હું આવીશ', 'દિલગીરી સાથે અસ્વીકાર', 'હું નહીં આવી શકું', 'આપની સાથે મહેમાન', 'જીવનસાથી, પરિવાર કે મિત્રો, આપના સિવાય',
    'ખોરાક અંગે કોઈ જરૂરિયાત?', 'રસોઇયાને કંઈ જણાવવું છે?', '(વૈકલ્પિક)', 'જવાબ મોકલો', 'જવાબ બદલો', 'મોકલી રહ્યા છીએ…', 'કૃપા કરીને એક જવાબ પસંદ કરો.', 'સરસ, {name}.', 'આભાર, {name}.', 'આપની જગ્યા સાચવી છે. જવાબો બંધ થાય તે પહેલાં ગમે ત્યારે બદલી શકો છો.', 'આપ પ્રતીક્ષા યાદીમાં છો. જગ્યા મળતાં જ જણાવીશું.', 'આપની ખોટ સાલશે. યોજના બદલાય તો આ લિંક ફરી ખોલો.',
    'કૅલેન્ડરમાં ઉમેરો', 'જવાબ બદલો', 'ભાષા', '{n} લોકો'],
    diets: ['શાકાહારી', 'વીગન', 'જૈન', 'હલાલ', 'ગ્લૂટેન-મુક્ત', 'ડેરી-મુક્ત', 'સૂકા મેવાની એલર્જી', 'ઈંડા વગર', 'શેલફિશ એલર્જી'] },
  { code: 'kn', name: 'ಕನ್ನಡ', intl: 'kn-IN', s: [
    'ನಿಮಗೆ ಆಹ್ವಾನ', 'ಪ್ರಿಯ {name},', 'ನೀವು ಬರಬಹುದೇ ಎಂದು ತಿಳಿಸಿ. ಕೇವಲ ಹತ್ತು ಸೆಕೆಂಡುಗಳು. ದಯವಿಟ್ಟು {date} ಒಳಗೆ ಉತ್ತರಿಸಿ.', '{date} ವರೆಗೆ ನಿಮ್ಮ ಉತ್ತರ ಬದಲಿಸಬಹುದು.', 'ನೀವು ಬರಲಾಗುವುದಿಲ್ಲ ಎಂದು ತಿಳಿಸಿದ್ದೀರಿ.', 'ನೀವು ಬರುತ್ತಿದ್ದೀರಿ ಎಂದು ತಿಳಿಸಿದ್ದೀರಿ.', 'ನೀವು ಇನ್ನೂ {n} ಜನರೊಂದಿಗೆ ಬರುತ್ತಿದ್ದೀರಿ ಎಂದು ತಿಳಿಸಿದ್ದೀರಿ.', 'ಉತ್ತರಗಳು ಮುಗಿದಿವೆ, ನಿಮ್ಮ ಸ್ಥಳ ಖಚಿತ. ಬರಲಾಗದಿದ್ದರೆ ತಿಳಿಸಿ, ಕಾಯುವವರಿಗೆ ಸ್ಥಳ ನೀಡುತ್ತೇವೆ.', 'ಈ ಕಾರ್ಯಕ್ರಮದ ಉತ್ತರಗಳು ಮುಗಿದಿವೆ. ಇನ್ನೂ ಬರಬೇಕೆಂದಿದ್ದರೆ ನೇರವಾಗಿ ಆತಿಥೇಯರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    'ಈ ಲಿಂಕ್ ನಿಮಗೆ ಮಾತ್ರ. ದಯವಿಟ್ಟು ಫಾರ್ವರ್ಡ್ ಮಾಡಬೇಡಿ.', 'ಈ ಲಿಂಕ್ ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ', 'ತಪ್ಪಾಗಿ ಟೈಪ್ ಆಗಿರಬಹುದು ಅಥವಾ ಕಾರ್ಯಕ್ರಮ ತೆಗೆದುಹಾಕಿರಬಹುದು. ನಿಮ್ಮ ಆಹ್ವಾನ ಇಮೇಲ್‌ಗೆ ಉತ್ತರಿಸಿ.', 'ನೀವು ಬರುತ್ತೀರಾ?', 'ಸಂತೋಷದಿಂದ ಒಪ್ಪುತ್ತೇನೆ', 'ಹೌದು, ಬರುತ್ತೇನೆ', 'ವಿಷಾದದಿಂದ ನಿರಾಕರಿಸುತ್ತೇನೆ', 'ನನಗೆ ಬರಲಾಗುವುದಿಲ್ಲ', 'ನಿಮ್ಮೊಂದಿಗೆ ಅತಿಥಿಗಳು', 'ಸಂಗಾತಿ, ಕುಟುಂಬ ಅಥವಾ ಸ್ನೇಹಿತರು, ನಿಮ್ಮನ್ನು ಹೊರತುಪಡಿಸಿ',
    'ಯಾವುದೇ ಆಹಾರದ ಅಗತ್ಯಗಳು?', 'ಬಾಣಸಿಗರಿಗೆ ಏನಾದರೂ ತಿಳಿಸಬೇಕೆ?', '(ಐಚ್ಛಿಕ)', 'ಉತ್ತರ ಕಳುಹಿಸಿ', 'ಉತ್ತರ ಬದಲಿಸಿ', 'ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…', 'ದಯವಿಟ್ಟು ಒಂದು ಉತ್ತರ ಆಯ್ಕೆಮಾಡಿ.', 'ಅದ್ಭುತ, {name}.', 'ಧನ್ಯವಾದಗಳು, {name}.', 'ನಿಮ್ಮ ಸ್ಥಳ ಉಳಿಸಲಾಗಿದೆ. ಉತ್ತರಗಳು ಮುಗಿಯುವ ಮೊದಲು ಯಾವಾಗ ಬೇಕಾದರೂ ಬದಲಿಸಬಹುದು.', 'ನೀವು ಕಾಯುವ ಪಟ್ಟಿಯಲ್ಲಿದ್ದೀರಿ. ಸ್ಥಳ ಸಿಕ್ಕ ತಕ್ಷಣ ತಿಳಿಸುತ್ತೇವೆ.', 'ನಿಮ್ಮನ್ನು ಕಳೆದುಕೊಳ್ಳುತ್ತೇವೆ. ಯೋಜನೆ ಬದಲಾದರೆ ಈ ಲಿಂಕ್ ಮತ್ತೆ ತೆರೆಯಿರಿ.',
    'ಕ್ಯಾಲೆಂಡರ್‌ಗೆ ಸೇರಿಸಿ', 'ಉತ್ತರ ಬದಲಿಸಿ', 'ಭಾಷೆ', '{n} ಜನರು'],
    diets: ['ಸಸ್ಯಾಹಾರಿ', 'ವೀಗನ್', 'ಜೈನ', 'ಹಲಾಲ್', 'ಗ್ಲುಟೆನ್ ರಹಿತ', 'ಹಾಲು ರಹಿತ', 'ಬೀಜಗಳ ಅಲರ್ಜಿ', 'ಮೊಟ್ಟೆ ರಹಿತ', 'ಶೆಲ್‌ಫಿಶ್ ಅಲರ್ಜಿ'] },
  { code: 'ml', name: 'മലയാളം', intl: 'ml-IN', s: [
    'നിങ്ങൾക്ക് ക്ഷണം', 'പ്രിയ {name},', 'നിങ്ങൾക്ക് വരാനാകുമോ എന്ന് അറിയിക്കൂ. പത്ത് സെക്കൻഡ് മതി. {date}-നകം മറുപടി നൽകുക.', '{date} വരെ നിങ്ങളുടെ മറുപടി മാറ്റാം.', 'നിങ്ങൾക്ക് വരാനാകില്ലെന്ന് അറിയിച്ചു.', 'നിങ്ങൾ വരുന്നുണ്ടെന്ന് അറിയിച്ചു.', 'നിങ്ങൾ {n} പേരുടെ കൂടെ വരുന്നുണ്ടെന്ന് അറിയിച്ചു.', 'മറുപടികൾ അവസാനിച്ചു, നിങ്ങളുടെ സ്ഥാനം ഉറപ്പാണ്. വരാനാകില്ലെങ്കിൽ അറിയിക്കൂ, കാത്തിരിക്കുന്നവർക്ക് നൽകാം.', 'ഈ പരിപാടിയുടെ മറുപടികൾ അവസാനിച്ചു. ഇനിയും വരണമെങ്കിൽ ആതിഥേയനെ നേരിട്ട് ബന്ധപ്പെടുക.',
    'ഈ ലിങ്ക് നിങ്ങൾക്ക് മാത്രം. ദയവായി ഫോർവേഡ് ചെയ്യരുത്.', 'ഈ ലിങ്ക് പ്രവർത്തിക്കുന്നില്ല', 'തെറ്റായി ടൈപ്പ് ചെയ്തതാകാം അല്ലെങ്കിൽ പരിപാടി നീക്കം ചെയ്തതാകാം. ക്ഷണ ഇമെയിലിന് മറുപടി നൽകുക.', 'നിങ്ങൾ വരുമോ?', 'സന്തോഷത്തോടെ സ്വീകരിക്കുന്നു', 'അതെ, ഞാൻ വരും', 'ഖേദത്തോടെ നിരസിക്കുന്നു', 'എനിക്ക് വരാനാകില്ല', 'നിങ്ങളോടൊപ്പം അതിഥികൾ', 'പങ്കാളി, കുടുംബം അല്ലെങ്കിൽ സുഹൃത്തുക്കൾ, നിങ്ങളെ ഒഴികെ',
    'ഭക്ഷണ ആവശ്യങ്ങൾ എന്തെങ്കിലും?', 'ഷെഫ് അറിയേണ്ടത് എന്തെങ്കിലും?', '(ഐച്ഛികം)', 'മറുപടി അയയ്ക്കുക', 'മറുപടി മാറ്റുക', 'അയയ്ക്കുന്നു…', 'ദയവായി ഒരു മറുപടി തിരഞ്ഞെടുക്കുക.', 'അതിമനോഹരം, {name}.', 'നന്ദി, {name}.', 'നിങ്ങളുടെ സ്ഥാനം സംരക്ഷിച്ചു. മറുപടികൾ അവസാനിക്കും മുമ്പ് എപ്പോൾ വേണമെങ്കിലും മാറ്റാം.', 'നിങ്ങൾ കാത്തിരിപ്പ് പട്ടികയിലാണ്. സ്ഥാനം ഒഴിഞ്ഞാലുടൻ അറിയിക്കാം.', 'നിങ്ങളെ മിസ് ചെയ്യും. പദ്ധതി മാറിയാൽ ഈ ലിങ്ക് വീണ്ടും തുറക്കുക.',
    'കലണ്ടറിൽ ചേർക്കുക', 'മറുപടി മാറ്റുക', 'ഭാഷ', '{n} പേർ'],
    diets: ['സസ്യാഹാരം', 'വീഗൻ', 'ജൈന', 'ഹലാൽ', 'ഗ്ലൂട്ടൻ രഹിതം', 'പാൽ രഹിതം', 'നട്ട് അലർജി', 'മുട്ട ഇല്ലാതെ', 'ഷെൽഫിഷ് അലർജി'] },
  { code: 'pa', name: 'ਪੰਜਾਬੀ', intl: 'pa-IN', s: [
    'ਤੁਹਾਨੂੰ ਸੱਦਾ ਹੈ', 'ਪਿਆਰੇ {name},', 'ਦੱਸੋ ਕਿ ਕੀ ਤੁਸੀਂ ਸਾਡੇ ਨਾਲ ਹੋਵੋਗੇ। ਸਿਰਫ਼ ਦਸ ਸਕਿੰਟ ਲੱਗਣਗੇ। ਕਿਰਪਾ ਕਰਕੇ {date} ਤੱਕ ਜਵਾਬ ਦਿਓ।', '{date} ਤੱਕ ਤੁਸੀਂ ਜਵਾਬ ਬਦਲ ਸਕਦੇ ਹੋ।', 'ਤੁਸੀਂ ਦੱਸਿਆ ਕਿ ਤੁਸੀਂ ਨਹੀਂ ਆ ਸਕੋਗੇ।', 'ਤੁਸੀਂ ਦੱਸਿਆ ਕਿ ਤੁਸੀਂ ਆ ਰਹੇ ਹੋ।', 'ਤੁਸੀਂ ਦੱਸਿਆ ਕਿ ਤੁਸੀਂ {n} ਹੋਰ ਲੋਕਾਂ ਨਾਲ ਆ ਰਹੇ ਹੋ।', 'ਜਵਾਬ ਬੰਦ ਹੋ ਗਏ ਹਨ ਅਤੇ ਤੁਹਾਡੀ ਥਾਂ ਪੱਕੀ ਹੈ। ਜੇ ਨਹੀਂ ਆ ਸਕਦੇ ਤਾਂ ਦੱਸੋ, ਤਾਂ ਜੋ ਉਡੀਕ ਸੂਚੀ ਵਾਲੇ ਨੂੰ ਥਾਂ ਦੇ ਸਕੀਏ।', 'ਇਸ ਸਮਾਗਮ ਦੇ ਜਵਾਬ ਬੰਦ ਹੋ ਗਏ ਹਨ। ਜੇ ਅਜੇ ਵੀ ਆਉਣਾ ਚਾਹੁੰਦੇ ਹੋ ਤਾਂ ਸਿੱਧਾ ਮੇਜ਼ਬਾਨ ਨਾਲ ਸੰਪਰਕ ਕਰੋ।',
    'ਇਹ ਲਿੰਕ ਸਿਰਫ਼ ਤੁਹਾਡੇ ਲਈ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਅੱਗੇ ਨਾ ਭੇਜੋ।', 'ਇਹ ਲਿੰਕ ਕੰਮ ਨਹੀਂ ਕਰ ਰਿਹਾ', 'ਸ਼ਾਇਦ ਗ਼ਲਤ ਟਾਈਪ ਹੋਇਆ ਜਾਂ ਸਮਾਗਮ ਹਟਾ ਦਿੱਤਾ ਗਿਆ। ਆਪਣੇ ਸੱਦੇ ਦੀ ਈਮੇਲ ਦਾ ਜਵਾਬ ਦਿਓ।', 'ਕੀ ਤੁਸੀਂ ਆਓਗੇ?', 'ਖ਼ੁਸ਼ੀ ਨਾਲ ਸਵੀਕਾਰ', 'ਹਾਂ, ਮੈਂ ਆਵਾਂਗਾ/ਆਵਾਂਗੀ', 'ਅਫ਼ਸੋਸ ਨਾਲ ਇਨਕਾਰ', 'ਮੈਂ ਨਹੀਂ ਆ ਸਕਾਂਗਾ/ਸਕਾਂਗੀ', 'ਤੁਹਾਡੇ ਨਾਲ ਮਹਿਮਾਨ', 'ਜੀਵਨ ਸਾਥੀ, ਪਰਿਵਾਰ ਜਾਂ ਦੋਸਤ, ਤੁਹਾਨੂੰ ਛੱਡ ਕੇ',
    'ਖਾਣੇ ਬਾਰੇ ਕੋਈ ਲੋੜ?', 'ਸ਼ੈੱਫ਼ ਨੂੰ ਕੁਝ ਦੱਸਣਾ ਹੈ?', '(ਵਿਕਲਪਿਕ)', 'ਜਵਾਬ ਭੇਜੋ', 'ਜਵਾਬ ਬਦਲੋ', 'ਭੇਜ ਰਹੇ ਹਾਂ…', 'ਕਿਰਪਾ ਕਰਕੇ ਇੱਕ ਜਵਾਬ ਚੁਣੋ।', 'ਬਹੁਤ ਵਧੀਆ, {name}।', 'ਧੰਨਵਾਦ, {name}।', 'ਤੁਹਾਡੀ ਥਾਂ ਰੱਖ ਲਈ ਗਈ ਹੈ। ਜਵਾਬ ਬੰਦ ਹੋਣ ਤੋਂ ਪਹਿਲਾਂ ਕਦੇ ਵੀ ਬਦਲ ਸਕਦੇ ਹੋ।', 'ਤੁਸੀਂ ਉਡੀਕ ਸੂਚੀ ਵਿੱਚ ਹੋ। ਥਾਂ ਖ਼ਾਲੀ ਹੁੰਦੇ ਹੀ ਦੱਸਾਂਗੇ।', 'ਤੁਹਾਡੀ ਕਮੀ ਮਹਿਸੂਸ ਹੋਵੇਗੀ। ਯੋਜਨਾ ਬਦਲੇ ਤਾਂ ਇਹ ਲਿੰਕ ਦੁਬਾਰਾ ਖੋਲ੍ਹੋ।',
    'ਕੈਲੰਡਰ ਵਿੱਚ ਜੋੜੋ', 'ਜਵਾਬ ਬਦਲੋ', 'ਭਾਸ਼ਾ', '{n} ਲੋਕ'],
    diets: ['ਸ਼ਾਕਾਹਾਰੀ', 'ਵੀਗਨ', 'ਜੈਨ', 'ਹਲਾਲ', 'ਗਲੂਟਨ-ਮੁਕਤ', 'ਡੇਅਰੀ-ਮੁਕਤ', 'ਗਿਰੀਆਂ ਤੋਂ ਐਲਰਜੀ', 'ਆਂਡੇ ਤੋਂ ਬਿਨਾਂ', 'ਸ਼ੈੱਲਫ਼ਿਸ਼ ਐਲਰਜੀ'] },
  { code: 'ur', name: 'اردو', dir: 'rtl', intl: 'ur-IN', s: [
    'آپ مدعو ہیں', 'محترم {name}،', 'بتائیے کہ کیا آپ ہمارے ساتھ ہوں گے۔ صرف دس سیکنڈ لگیں گے۔ براہ کرم {date} تک جواب دیں۔', 'آپ {date} تک اپنا جواب بدل سکتے ہیں۔', 'آپ نے بتایا کہ آپ نہیں آ سکیں گے۔', 'آپ نے بتایا کہ آپ آ رہے ہیں۔', 'آپ نے بتایا کہ آپ مزید {n} افراد کے ساتھ آ رہے ہیں۔', 'جوابات بند ہو چکے ہیں اور آپ کی جگہ پکی ہے۔ اگر نہیں آ سکتے تو بتائیں تاکہ انتظار کرنے والے کو جگہ دی جا سکے۔', 'اس تقریب کے جوابات بند ہو چکے ہیں۔ اگر اب بھی آنا چاہیں تو میزبان سے براہ راست رابطہ کریں۔',
    'یہ لنک صرف آپ کے لیے ہے۔ براہ کرم آگے نہ بھیجیں۔', 'یہ لنک کام نہیں کر رہا', 'شاید غلط لکھا گیا یا تقریب ہٹا دی گئی۔ اپنی دعوتی ای میل کا جواب دیں۔', 'کیا آپ تشریف لائیں گے؟', 'خوشی سے قبول', 'جی ہاں، میں آؤں گا/گی', 'افسوس کے ساتھ معذرت', 'میں نہیں آ سکوں گا/گی', 'آپ کے ساتھ مہمان', 'شریک حیات، خاندان یا دوست، آپ کے علاوہ',
    'کھانے سے متعلق کوئی ضرورت؟', 'شیف کو کچھ بتانا ہے؟', '(اختیاری)', 'جواب بھیجیں', 'جواب بدلیں', 'بھیجا جا رہا ہے…', 'براہ کرم ایک جواب منتخب کریں۔', 'بہت خوب، {name}۔', 'شکریہ، {name}۔', 'آپ کی جگہ محفوظ ہے۔ جوابات بند ہونے سے پہلے کبھی بھی بدل سکتے ہیں۔', 'آپ انتظار کی فہرست میں ہیں۔ جگہ خالی ہوتے ہی بتائیں گے۔', 'آپ کی کمی محسوس ہوگی۔ منصوبہ بدلے تو یہ لنک دوبارہ کھولیں۔',
    'کیلنڈر میں شامل کریں', 'جواب بدلیں', 'زبان', '{n} افراد'],
    diets: ['سبزی خور', 'ویگن', 'جین', 'حلال', 'گلوٹن سے پاک', 'ڈیری سے پاک', 'میوے سے الرجی', 'انڈے کے بغیر', 'شیل فش سے الرجی'] },
  { code: 'es', name: 'Español', intl: 'es', s: [
    'Estás invitado', 'Querido/a {name}:', 'Nos encantaría saber si puedes acompañarnos. Solo lleva diez segundos. Responde antes del {date}.', 'Puedes cambiar tu respuesta hasta el {date}.', 'Nos dijiste que no puedes venir.', 'Nos dijiste que vienes.', 'Nos dijiste que vienes con {n} más.', 'Las respuestas están cerradas y tu lugar está confirmado. Si ya no puedes venir, avísanos para ofrecer tu lugar a alguien en lista de espera.', 'Las respuestas para este evento están cerradas. Si aún quieres venir, contacta directamente con el anfitrión.',
    'Este enlace es personal. Por favor, no lo reenvíes.', 'Este enlace no funciona', 'Puede que esté mal escrito o que el evento se haya eliminado. Responde al correo de invitación.', '¿Nos acompañas?', 'Acepto con alegría', 'Sí, allí estaré', 'Lamentablemente no', 'No puedo asistir', 'Acompañantes', 'Pareja, familia o amigos, sin contarte a ti',
    '¿Alguna necesidad alimentaria?', '¿Algo que deba saber el chef?', '(opcional)', 'Enviar mi respuesta', 'Actualizar mi respuesta', 'Enviando…', 'Elige una respuesta.', '¡Maravilloso, {name}!', 'Gracias, {name}.', 'Hemos guardado tu lugar. Puedes cambiar tu respuesta hasta que se cierren.', 'Estás en lista de espera. Te escribiremos en cuanto haya un lugar.', 'Te echaremos de menos. Si cambian tus planes, abre este enlace de nuevo.',
    'Añadir al calendario', 'Cambiar mi respuesta', 'Idioma', '{n} personas'],
    diets: ['Vegetariano', 'Vegano', 'Jainista', 'Halal', 'Sin gluten', 'Sin lácteos', 'Alergia a frutos secos', 'Sin huevo', 'Alergia al marisco'] },
  { code: 'fr', name: 'Français', intl: 'fr', s: [
    'Vous êtes invité', 'Cher/Chère {name},', 'Nous aimerions savoir si vous pouvez être des nôtres. Cela prend dix secondes. Merci de répondre avant le {date}.', 'Vous pouvez modifier votre réponse jusqu’au {date}.', 'Vous nous avez dit ne pas pouvoir venir.', 'Vous nous avez dit venir.', 'Vous nous avez dit venir avec {n} personne(s).', 'Les réponses sont closes et votre place est confirmée. Si vous ne pouvez plus venir, prévenez-nous pour l’offrir à quelqu’un sur liste d’attente.', 'Les réponses pour cet événement sont closes. Si vous souhaitez encore venir, contactez directement votre hôte.',
    'Ce lien vous est personnel. Merci de ne pas le transférer.', 'Ce lien ne fonctionne pas', 'Il a peut-être été mal saisi, ou l’événement a été supprimé. Répondez plutôt à votre e-mail d’invitation.', 'Serez-vous des nôtres ?', 'J’accepte avec joie', 'Oui, je serai là', 'Je décline à regret', 'Je ne peux pas venir', 'Invités avec vous', 'Conjoint, famille ou amis, sans vous compter',
    'Des besoins alimentaires ?', 'Quelque chose à dire au chef ?', '(facultatif)', 'Envoyer ma réponse', 'Mettre à jour ma réponse', 'Envoi…', 'Veuillez choisir une réponse.', 'Merveilleux, {name}.', 'Merci, {name}.', 'Votre place est réservée. Vous pouvez changer d’avis jusqu’à la clôture.', 'Vous êtes sur liste d’attente. Nous vous écrirons dès qu’une place se libère.', 'Vous nous manquerez. Si vos projets changent, rouvrez ce lien.',
    'Ajouter au calendrier', 'Modifier ma réponse', 'Langue', '{n} personnes'],
    diets: ['Végétarien', 'Végan', 'Jaïn', 'Halal', 'Sans gluten', 'Sans lactose', 'Allergie aux noix', 'Sans œuf', 'Allergie aux crustacés'] },
  { code: 'de', name: 'Deutsch', intl: 'de', s: [
    'Sie sind eingeladen', 'Liebe/r {name},', 'Wir würden gern wissen, ob Sie dabei sind. Es dauert zehn Sekunden. Bitte antworten Sie bis {date}.', 'Sie können Ihre Antwort bis {date} ändern.', 'Sie haben uns mitgeteilt, dass Sie nicht kommen können.', 'Sie haben uns mitgeteilt, dass Sie kommen.', 'Sie haben uns mitgeteilt, dass Sie mit {n} weiteren Personen kommen.', 'Die Rückmeldungen sind geschlossen und Ihr Platz ist bestätigt. Falls Sie nicht mehr kommen können, sagen Sie Bescheid, damit wir den Platz weitergeben können.', 'Die Rückmeldungen für diese Veranstaltung sind geschlossen. Wenn Sie noch kommen möchten, wenden Sie sich direkt an den Gastgeber.',
    'Dieser Link ist persönlich. Bitte nicht weiterleiten.', 'Dieser Link funktioniert nicht', 'Er wurde vielleicht falsch eingegeben, oder die Veranstaltung wurde entfernt. Antworten Sie bitte auf Ihre Einladungs-E-Mail.', 'Sind Sie dabei?', 'Sehr gerne', 'Ja, ich komme', 'Leider nicht', 'Ich kann nicht kommen', 'Begleitpersonen', 'Partner, Familie oder Freunde, ohne Sie selbst',
    'Besondere Ernährungswünsche?', 'Etwas, das der Koch wissen sollte?', '(optional)', 'Antwort senden', 'Antwort aktualisieren', 'Wird gesendet…', 'Bitte wählen Sie eine Antwort.', 'Wunderbar, {name}.', 'Danke, {name}.', 'Ihr Platz ist reserviert. Sie können Ihre Antwort bis zum Schluss ändern.', 'Sie stehen auf der Warteliste. Wir melden uns, sobald ein Platz frei wird.', 'Sie werden uns fehlen. Wenn sich Ihre Pläne ändern, öffnen Sie diesen Link erneut.',
    'Zum Kalender hinzufügen', 'Antwort ändern', 'Sprache', '{n} Personen'],
    diets: ['Vegetarisch', 'Vegan', 'Jain', 'Halal', 'Glutenfrei', 'Laktosefrei', 'Nussallergie', 'Ohne Ei', 'Schalentierallergie'] },
  { code: 'pt', name: 'Português', intl: 'pt', s: [
    'Você está convidado', 'Querido/a {name},', 'Adoraríamos saber se você pode vir. Leva dez segundos. Responda até {date}.', 'Você pode mudar sua resposta até {date}.', 'Você nos disse que não pode vir.', 'Você nos disse que vem.', 'Você nos disse que vem com mais {n}.', 'As respostas foram encerradas e seu lugar está confirmado. Se não puder mais vir, avise-nos para oferecer o lugar a alguém da lista de espera.', 'As respostas para este evento foram encerradas. Se ainda quiser vir, fale diretamente com o anfitrião.',
    'Este link é pessoal. Por favor, não o encaminhe.', 'Este link não está funcionando', 'Pode ter sido digitado errado ou o evento foi removido. Responda ao e-mail do convite.', 'Você vem?', 'Aceito com alegria', 'Sim, estarei lá', 'Infelizmente não', 'Não poderei ir', 'Acompanhantes', 'Parceiro, família ou amigos, sem contar você',
    'Alguma necessidade alimentar?', 'Algo que o chef deva saber?', '(opcional)', 'Enviar resposta', 'Atualizar resposta', 'Enviando…', 'Escolha uma resposta.', 'Maravilha, {name}.', 'Obrigado, {name}.', 'Guardamos seu lugar. Você pode mudar a resposta até o encerramento.', 'Você está na lista de espera. Avisaremos assim que abrir uma vaga.', 'Sentiremos sua falta. Se os planos mudarem, abra este link de novo.',
    'Adicionar ao calendário', 'Mudar minha resposta', 'Idioma', '{n} pessoas'],
    diets: ['Vegetariano', 'Vegano', 'Jainista', 'Halal', 'Sem glúten', 'Sem lactose', 'Alergia a nozes', 'Sem ovo', 'Alergia a frutos do mar'] },
  { code: 'it', name: 'Italiano', intl: 'it', s: [
    'Sei invitato', 'Caro/a {name},', 'Ci farebbe piacere sapere se puoi esserci. Bastano dieci secondi. Rispondi entro il {date}.', 'Puoi cambiare risposta fino al {date}.', 'Ci hai detto che non puoi venire.', 'Ci hai detto che vieni.', 'Ci hai detto che vieni con altre {n} persone.', 'Le risposte sono chiuse e il tuo posto è confermato. Se non puoi più venire, avvisaci per offrirlo a chi è in lista d’attesa.', 'Le risposte per questo evento sono chiuse. Se vuoi ancora venire, contatta direttamente l’organizzatore.',
    'Questo link è personale. Per favore non inoltrarlo.', 'Questo link non funziona', 'Forse è stato digitato male o l’evento è stato rimosso. Rispondi all’email di invito.', 'Sarai dei nostri?', 'Accetto con gioia', 'Sì, ci sarò', 'Purtroppo no', 'Non posso venire', 'Accompagnatori', 'Partner, famiglia o amici, escluso te',
    'Esigenze alimentari?', 'Qualcosa che lo chef deve sapere?', '(facoltativo)', 'Invia la risposta', 'Aggiorna la risposta', 'Invio…', 'Scegli una risposta.', 'Meraviglioso, {name}.', 'Grazie, {name}.', 'Il tuo posto è riservato. Puoi cambiare risposta fino alla chiusura.', 'Sei in lista d’attesa. Ti scriveremo appena si libera un posto.', 'Ci mancherai. Se i tuoi piani cambiano, riapri questo link.',
    'Aggiungi al calendario', 'Cambia risposta', 'Lingua', '{n} persone'],
    diets: ['Vegetariano', 'Vegano', 'Giainista', 'Halal', 'Senza glutine', 'Senza lattosio', 'Allergia alla frutta secca', 'Senza uova', 'Allergia ai crostacei'] },
  { code: 'nl', name: 'Nederlands', intl: 'nl', s: [
    'Je bent uitgenodigd', 'Beste {name},', 'We horen graag of je erbij kunt zijn. Het kost tien seconden. Antwoord vóór {date}.', 'Je kunt je antwoord wijzigen tot {date}.', 'Je liet weten dat je niet kunt komen.', 'Je liet weten dat je komt.', 'Je liet weten dat je met {n} anderen komt.', 'De reacties zijn gesloten en je plek is bevestigd. Kun je toch niet, laat het weten zodat we de plek kunnen doorgeven.', 'De reacties voor dit evenement zijn gesloten. Wil je toch komen, neem dan contact op met de gastheer.',
    'Deze link is persoonlijk. Stuur hem niet door.', 'Deze link werkt niet', 'Misschien verkeerd getypt, of het evenement is verwijderd. Beantwoord je uitnodigingsmail.', 'Ben je erbij?', 'Graag', 'Ja, ik kom', 'Helaas niet', 'Ik kan niet komen', 'Gasten met jou', 'Partner, familie of vrienden, jou niet meegeteld',
    'Dieetwensen?', 'Iets wat de chef moet weten?', '(optioneel)', 'Verstuur mijn antwoord', 'Werk mijn antwoord bij', 'Versturen…', 'Kies een antwoord.', 'Geweldig, {name}.', 'Bedankt, {name}.', 'Je plek is gereserveerd. Je kunt je antwoord wijzigen tot de sluiting.', 'Je staat op de wachtlijst. We laten het weten zodra er plek is.', 'We zullen je missen. Veranderen je plannen, open deze link dan opnieuw.',
    'Toevoegen aan agenda', 'Antwoord wijzigen', 'Taal', '{n} personen'],
    diets: ['Vegetarisch', 'Veganistisch', 'Jain', 'Halal', 'Glutenvrij', 'Lactosevrij', 'Notenallergie', 'Zonder ei', 'Schaaldierallergie'] },
  { code: 'pl', name: 'Polski', intl: 'pl', s: [
    'Zaproszenie', 'Drogi/a {name},', 'Daj nam znać, czy będziesz. To zajmie dziesięć sekund. Odpowiedz do {date}.', 'Możesz zmienić odpowiedź do {date}.', 'Napisałeś/aś, że nie możesz przyjść.', 'Napisałeś/aś, że przyjdziesz.', 'Napisałeś/aś, że przyjdziesz z {n} osobami.', 'Odpowiedzi zamknięte, Twoje miejsce jest potwierdzone. Jeśli nie możesz przyjść, daj znać, a oddamy miejsce osobie z listy rezerwowej.', 'Odpowiedzi na to wydarzenie są zamknięte. Jeśli nadal chcesz przyjść, skontaktuj się z gospodarzem.',
    'Ten link jest osobisty. Nie przekazuj go dalej.', 'Ten link nie działa', 'Mógł zostać źle wpisany lub wydarzenie usunięto. Odpowiedz na e-mail z zaproszeniem.', 'Czy będziesz?', 'Z radością przyjdę', 'Tak, będę', 'Niestety nie', 'Nie mogę przyjść', 'Osoby towarzyszące', 'Partner, rodzina lub przyjaciele, bez Ciebie',
    'Wymagania dietetyczne?', 'Coś, o czym powinien wiedzieć szef kuchni?', '(opcjonalnie)', 'Wyślij odpowiedź', 'Zmień odpowiedź', 'Wysyłanie…', 'Wybierz odpowiedź.', 'Wspaniale, {name}.', 'Dziękujemy, {name}.', 'Twoje miejsce jest zarezerwowane. Możesz zmienić odpowiedź do zamknięcia.', 'Jesteś na liście rezerwowej. Napiszemy, gdy zwolni się miejsce.', 'Będzie nam Ciebie brakować. Jeśli plany się zmienią, otwórz ten link ponownie.',
    'Dodaj do kalendarza', 'Zmień odpowiedź', 'Język', '{n} osób'],
    diets: ['Wegetariańska', 'Wegańska', 'Dżinijska', 'Halal', 'Bezglutenowa', 'Bez laktozy', 'Alergia na orzechy', 'Bez jajek', 'Alergia na skorupiaki'] },
  { code: 'ru', name: 'Русский', intl: 'ru', s: [
    'Вы приглашены', 'Дорогой/ая {name},', 'Сообщите, пожалуйста, сможете ли вы прийти. Это займёт десять секунд. Ответьте до {date}.', 'Вы можете изменить ответ до {date}.', 'Вы сообщили, что не сможете прийти.', 'Вы сообщили, что придёте.', 'Вы сообщили, что придёте ещё с {n} гостями.', 'Приём ответов завершён, ваше место подтверждено. Если не сможете прийти, сообщите нам, и мы предложим место гостю из листа ожидания.', 'Приём ответов на это мероприятие завершён. Если вы всё ещё хотите прийти, свяжитесь с организатором.',
    'Эта ссылка только для вас. Пожалуйста, не пересылайте её.', 'Ссылка не работает', 'Возможно, она набрана с ошибкой или мероприятие удалено. Ответьте на письмо с приглашением.', 'Вы придёте?', 'С радостью приду', 'Да, буду', 'К сожалению, нет', 'Не смогу прийти', 'Гости с вами', 'Супруг(а), семья или друзья, не считая вас',
    'Особые пожелания по питанию?', 'Что-то, что нужно знать шеф-повару?', '(необязательно)', 'Отправить ответ', 'Изменить ответ', 'Отправка…', 'Пожалуйста, выберите ответ.', 'Чудесно, {name}.', 'Спасибо, {name}.', 'Ваше место сохранено. Ответ можно изменить до закрытия.', 'Вы в листе ожидания. Напишем, как только освободится место.', 'Будем скучать. Если планы изменятся, откройте ссылку снова.',
    'Добавить в календарь', 'Изменить ответ', 'Язык', '{n} чел.'],
    diets: ['Вегетарианское', 'Веганское', 'Джайнское', 'Халяль', 'Без глютена', 'Без лактозы', 'Аллергия на орехи', 'Без яиц', 'Аллергия на моллюсков'] },
  { code: 'tr', name: 'Türkçe', intl: 'tr', s: [
    'Davetlisiniz', 'Sevgili {name},', 'Katılıp katılamayacağınızı öğrenmek isteriz. On saniye sürer. Lütfen {date} tarihine kadar yanıtlayın.', 'Yanıtınızı {date} tarihine kadar değiştirebilirsiniz.', 'Gelemeyeceğinizi bildirdiniz.', 'Geleceğinizi bildirdiniz.', '{n} kişiyle geleceğinizi bildirdiniz.', 'Yanıtlar kapandı ve yeriniz onaylandı. Gelemeyecekseniz bildirin, yerinizi bekleme listesindeki birine verelim.', 'Bu etkinliğin yanıtları kapandı. Hâlâ gelmek isterseniz doğrudan ev sahibiyle iletişime geçin.',
    'Bu bağlantı size özeldir. Lütfen iletmeyin.', 'Bu bağlantı çalışmıyor', 'Yanlış yazılmış ya da etkinlik kaldırılmış olabilir. Davet e-postanızı yanıtlayın.', 'Katılacak mısınız?', 'Memnuniyetle', 'Evet, orada olacağım', 'Maalesef hayır', 'Gelemeyeceğim', 'Yanınızdaki misafirler', 'Eş, aile ya da arkadaşlar, siz hariç',
    'Beslenme ihtiyacınız var mı?', 'Şefin bilmesi gereken bir şey?', '(isteğe bağlı)', 'Yanıtımı gönder', 'Yanıtımı güncelle', 'Gönderiliyor…', 'Lütfen bir yanıt seçin.', 'Harika, {name}.', 'Teşekkürler, {name}.', 'Yeriniz ayrıldı. Yanıtınızı kapanışa kadar değiştirebilirsiniz.', 'Bekleme listesindesiniz. Yer açılınca yazacağız.', 'Sizi özleyeceğiz. Planlarınız değişirse bu bağlantıyı tekrar açın.',
    'Takvime ekle', 'Yanıtımı değiştir', 'Dil', '{n} kişi'],
    diets: ['Vejetaryen', 'Vegan', 'Jain', 'Helal', 'Glütensiz', 'Laktozsuz', 'Kuruyemiş alerjisi', 'Yumurtasız', 'Kabuklu deniz ürünü alerjisi'] },
  { code: 'ar', name: 'العربية', dir: 'rtl', intl: 'ar', s: [
    'أنت مدعو', 'عزيزي/عزيزتي {name}،', 'يسعدنا أن نعرف إن كنت ستنضم إلينا. لن يستغرق الأمر سوى عشر ثوانٍ. يرجى الرد قبل {date}.', 'يمكنك تغيير ردك حتى {date}.', 'أخبرتنا أنك لن تتمكن من الحضور.', 'أخبرتنا أنك ستحضر.', 'أخبرتنا أنك ستحضر مع {n} آخرين.', 'أُغلقت الردود ومكانك مؤكد. إن لم تعد قادرًا على الحضور فأخبرنا لنمنح مكانك لشخص في قائمة الانتظار.', 'أُغلقت الردود على هذه المناسبة. إن كنت لا تزال ترغب في الحضور فتواصل مع المضيف مباشرة.',
    'هذا الرابط خاص بك. يرجى عدم إعادة إرساله.', 'هذا الرابط لا يعمل', 'ربما كُتب بشكل خاطئ أو حُذفت المناسبة. يرجى الرد على رسالة الدعوة.', 'هل ستنضم إلينا؟', 'أقبل بكل سرور', 'نعم، سأحضر', 'أعتذر بأسف', 'لن أتمكن من الحضور', 'الضيوف المرافقون', 'الزوج أو العائلة أو الأصدقاء، دون احتسابك',
    'أي احتياجات غذائية؟', 'شيء يجب أن يعرفه الطاهي؟', '(اختياري)', 'أرسل ردي', 'حدّث ردي', 'جارٍ الإرسال…', 'يرجى اختيار رد.', 'رائع يا {name}.', 'شكرًا يا {name}.', 'حجزنا مكانك. يمكنك تغيير ردك في أي وقت قبل الإغلاق.', 'أنت في قائمة الانتظار. سنراسلك فور توفر مكان.', 'سنفتقدك. إن تغيرت خططك فافتح هذا الرابط مجددًا.',
    'أضف إلى التقويم', 'غيّر ردي', 'اللغة', '{n} أشخاص'],
    diets: ['نباتي', 'نباتي صرف', 'جايني', 'حلال', 'خالٍ من الغلوتين', 'خالٍ من الألبان', 'حساسية المكسرات', 'بدون بيض', 'حساسية المحار'] },
  { code: 'fa', name: 'فارسی', dir: 'rtl', intl: 'fa', s: [
    'شما دعوت شده‌اید', '{name} عزیز،', 'خوشحال می‌شویم بدانیم می‌توانید بیایید یا نه. فقط ده ثانیه طول می‌کشد. لطفاً تا {date} پاسخ دهید.', 'تا {date} می‌توانید پاسخ خود را تغییر دهید.', 'گفتید که نمی‌توانید بیایید.', 'گفتید که می‌آیید.', 'گفتید که با {n} نفر دیگر می‌آیید.', 'پاسخ‌ها بسته شده و جای شما قطعی است. اگر نمی‌توانید بیایید خبر دهید تا جایتان را به فرد در صف انتظار بدهیم.', 'پاسخ‌ها برای این مراسم بسته شده است. اگر هنوز می‌خواهید بیایید، مستقیماً با میزبان تماس بگیرید.',
    'این پیوند مخصوص شماست. لطفاً آن را ارسال نکنید.', 'این پیوند کار نمی‌کند', 'شاید اشتباه تایپ شده یا مراسم حذف شده است. به ایمیل دعوت پاسخ دهید.', 'می‌آیید؟', 'با کمال میل', 'بله، می‌آیم', 'با تأسف نه', 'نمی‌توانم بیایم', 'همراهان شما', 'همسر، خانواده یا دوستان، بدون احتساب خودتان',
    'نیاز غذایی خاصی دارید؟', 'چیزی که سرآشپز باید بداند؟', '(اختیاری)', 'ارسال پاسخ', 'به‌روزرسانی پاسخ', 'در حال ارسال…', 'لطفاً یک پاسخ انتخاب کنید.', 'عالی، {name}.', 'متشکریم، {name}.', 'جای شما نگه داشته شد. تا پیش از بسته شدن می‌توانید پاسخ را تغییر دهید.', 'شما در صف انتظار هستید. به محض خالی شدن جا خبر می‌دهیم.', 'دلمان برایتان تنگ می‌شود. اگر برنامه‌تان تغییر کرد، دوباره این پیوند را باز کنید.',
    'افزودن به تقویم', 'تغییر پاسخ', 'زبان', '{n} نفر'],
    diets: ['گیاهخوار', 'وگان', 'جین', 'حلال', 'بدون گلوتن', 'بدون لبنیات', 'حساسیت به آجیل', 'بدون تخم‌مرغ', 'حساسیت به صدف'] },
  { code: 'he', name: 'עברית', dir: 'rtl', intl: 'he', s: [
    'הוזמנת', '{name} היקר/ה,', 'נשמח לדעת אם תוכל/י להגיע. זה לוקח עשר שניות. נא להשיב עד {date}.', 'אפשר לשנות את התשובה עד {date}.', 'עדכנת שלא תוכל/י להגיע.', 'עדכנת שתגיע/י.', 'עדכנת שתגיע/י עם עוד {n}.', 'ההרשמה נסגרה והמקום שלך מאושר. אם לא תוכל/י להגיע, עדכנו אותנו כדי שנציע את המקום לממתינים.', 'ההרשמה לאירוע נסגרה. אם עדיין תרצה/י להגיע, פנה/י ישירות למארח.',
    'הקישור הזה אישי. נא לא להעביר אותו.', 'הקישור אינו פועל', 'ייתכן שהוקלד שגוי או שהאירוע הוסר. נא להשיב למייל ההזמנה.', 'תצטרף/י אלינו?', 'בשמחה', 'כן, אגיע', 'לצערי לא', 'לא אוכל להגיע', 'מלווים', 'בן/בת זוג, משפחה או חברים, לא כולל אותך',
    'צרכים תזונתיים?', 'משהו שהשף צריך לדעת?', '(רשות)', 'שליחת תשובה', 'עדכון תשובה', 'שולח…', 'נא לבחור תשובה.', 'נפלא, {name}.', 'תודה, {name}.', 'שמרנו לך מקום. אפשר לשנות עד לסגירה.', 'את/ה ברשימת ההמתנה. נכתוב ברגע שיתפנה מקום.', 'נתגעגע. אם התוכניות ישתנו, פתח/י את הקישור שוב.',
    'הוספה ליומן', 'שינוי תשובה', 'שפה', '{n} אנשים'],
    diets: ['צמחוני', 'טבעוני', 'ג׳איני', 'חלאל', 'ללא גלוטן', 'ללא חלב', 'אלרגיה לאגוזים', 'ללא ביצים', 'אלרגיה לפירות ים'] },
  { code: 'zh', name: '中文', intl: 'zh-CN', s: [
    '诚挚邀请', '亲爱的{name}：', '期待得知您能否出席。只需十秒钟。请在{date}前回复。', '您可以在{date}前修改回复。', '您告知无法出席。', '您告知将会出席。', '您告知将与另外{n}位一同出席。', '回复已截止，您的席位已确认。如无法出席，请告知我们，以便将席位让给候补嘉宾。', '本次活动的回复已截止。如仍希望出席，请直接联系主办方。',
    '此链接仅供您本人使用，请勿转发。', '此链接无效', '可能输入有误，或活动已被删除。请直接回复邀请邮件。', '您会出席吗？', '欣然接受', '是的，我会出席', '遗憾婉拒', '我无法出席', '同行嘉宾', '伴侣、家人或朋友，不含您本人',
    '有饮食需求吗？', '有什么需要告诉厨师的吗？', '（选填）', '提交回复', '更新回复', '正在提交…', '请选择一个回复。', '太好了，{name}。', '谢谢您，{name}。', '已为您保留席位。截止前可随时修改回复。', '您已在候补名单中。一有空位我们会立即通知您。', '我们会想念您。如计划有变，请再次打开此链接。',
    '添加到日历', '修改回复', '语言', '{n}人'],
    diets: ['素食', '纯素', '耆那教饮食', '清真', '无麸质', '无乳制品', '坚果过敏', '不含蛋', '甲壳类过敏'] },
  { code: 'ja', name: '日本語', intl: 'ja', s: [
    'ご招待', '{name} 様', 'ご出席いただけるかお知らせください。10秒で完了します。{date}までにご回答ください。', '{date}まで回答を変更できます。', '欠席とのご回答をいただきました。', '出席とのご回答をいただきました。', 'ほか{n}名様とご出席とのご回答をいただきました。', '回答は締め切られ、お席が確定しました。ご出席が難しくなった場合はお知らせください。キャンセル待ちの方にお席をお譲りします。', 'このイベントの回答は締め切られました。ご出席を希望される場合は主催者に直接ご連絡ください。',
    'このリンクはご本人専用です。転送しないでください。', 'このリンクは無効です', '入力ミスか、イベントが削除された可能性があります。招待メールにご返信ください。', 'ご出席いただけますか？', '喜んで出席します', 'はい、伺います', '残念ながら欠席します', '出席できません', '同伴者', 'パートナー、ご家族、ご友人（ご本人を除く）',
    '食事に関するご要望は？', 'シェフへのご連絡事項は？', '（任意）', '回答を送信', '回答を更新', '送信中…', '回答を選択してください。', 'ありがとうございます、{name} 様。', 'ご連絡ありがとうございます、{name} 様。', 'お席をお取りしました。締め切りまでいつでも変更できます。', 'キャンセル待ちに登録しました。空きが出次第ご連絡します。', '残念です。ご予定が変わりましたら、このリンクを再度開いてください。',
    'カレンダーに追加', '回答を変更', '言語', '{n}名'],
    diets: ['ベジタリアン', 'ヴィーガン', 'ジャイナ食', 'ハラール', 'グルテンフリー', '乳製品不可', 'ナッツアレルギー', '卵不可', '甲殻類アレルギー'] },
  { code: 'ko', name: '한국어', intl: 'ko', s: [
    '초대합니다', '{name} 님께,', '참석 가능 여부를 알려 주세요. 10초면 됩니다. {date}까지 답변해 주세요.', '{date}까지 답변을 변경할 수 있습니다.', '참석이 어렵다고 알려 주셨습니다.', '참석하신다고 알려 주셨습니다.', '{n}명과 함께 참석하신다고 알려 주셨습니다.', '답변이 마감되었고 자리가 확정되었습니다. 참석이 어려워지면 알려 주세요. 대기자에게 자리를 드리겠습니다.', '이 행사의 답변이 마감되었습니다. 그래도 참석을 원하시면 주최자에게 직접 연락해 주세요.',
    '이 링크는 본인 전용입니다. 전달하지 마세요.', '링크가 작동하지 않습니다', '잘못 입력되었거나 행사가 삭제되었을 수 있습니다. 초대 이메일에 답장해 주세요.', '참석하시겠어요?', '기쁘게 참석합니다', '네, 참석하겠습니다', '아쉽지만 불참합니다', '참석할 수 없습니다', '동반 손님', '배우자, 가족 또는 친구 (본인 제외)',
    '식단 요청 사항이 있나요?', '셰프가 알아야 할 사항이 있나요?', '(선택)', '답변 보내기', '답변 수정', '보내는 중…', '답변을 선택해 주세요.', '감사합니다, {name} 님.', '알려 주셔서 감사합니다, {name} 님.', '자리를 마련해 두었습니다. 마감 전까지 언제든 변경할 수 있습니다.', '대기자 명단에 올랐습니다. 자리가 나면 바로 연락드리겠습니다.', '아쉽습니다. 계획이 바뀌면 이 링크를 다시 열어 주세요.',
    '캘린더에 추가', '답변 변경', '언어', '{n}명'],
    diets: ['채식', '비건', '자이나 식단', '할랄', '글루텐 프리', '유제품 제외', '견과류 알레르기', '달걀 제외', '갑각류 알레르기'] },
  { code: 'id', name: 'Bahasa Indonesia', intl: 'id', s: [
    'Anda diundang', '{name} yang terhormat,', 'Kami ingin tahu apakah Anda bisa hadir. Hanya sepuluh detik. Mohon jawab sebelum {date}.', 'Anda bisa mengubah jawaban hingga {date}.', 'Anda memberi tahu bahwa Anda tidak bisa hadir.', 'Anda memberi tahu bahwa Anda akan hadir.', 'Anda memberi tahu bahwa Anda hadir bersama {n} orang lagi.', 'Jawaban telah ditutup dan tempat Anda terkonfirmasi. Jika tidak bisa hadir, kabari kami agar tempatnya diberikan ke daftar tunggu.', 'Jawaban untuk acara ini telah ditutup. Jika masih ingin hadir, hubungi tuan rumah langsung.',
    'Tautan ini khusus untuk Anda. Mohon jangan diteruskan.', 'Tautan ini tidak berfungsi', 'Mungkin salah ketik atau acaranya sudah dihapus. Balas email undangan Anda.', 'Apakah Anda akan hadir?', 'Dengan senang hati', 'Ya, saya akan hadir', 'Mohon maaf', 'Saya tidak bisa hadir', 'Tamu yang ikut', 'Pasangan, keluarga, atau teman, tidak termasuk Anda',
    'Ada kebutuhan makanan?', 'Ada yang perlu diketahui koki?', '(opsional)', 'Kirim jawaban', 'Perbarui jawaban', 'Mengirim…', 'Silakan pilih jawaban.', 'Luar biasa, {name}.', 'Terima kasih, {name}.', 'Tempat Anda sudah disimpan. Anda bisa mengubah jawaban sebelum ditutup.', 'Anda ada di daftar tunggu. Kami akan mengabari begitu ada tempat.', 'Kami akan merindukan Anda. Jika rencana berubah, buka tautan ini lagi.',
    'Tambahkan ke kalender', 'Ubah jawaban', 'Bahasa', '{n} orang'],
    diets: ['Vegetarian', 'Vegan', 'Jain', 'Halal', 'Bebas gluten', 'Bebas susu', 'Alergi kacang', 'Tanpa telur', 'Alergi kerang'] },
  { code: 'vi', name: 'Tiếng Việt', intl: 'vi', s: [
    'Trân trọng kính mời', 'Kính gửi {name},', 'Rất mong biết bạn có thể tham dự không. Chỉ mất mười giây. Vui lòng trả lời trước {date}.', 'Bạn có thể đổi câu trả lời đến {date}.', 'Bạn đã cho biết không thể tham dự.', 'Bạn đã cho biết sẽ tham dự.', 'Bạn đã cho biết sẽ đến cùng {n} người.', 'Đã hết hạn trả lời và chỗ của bạn đã được xác nhận. Nếu không thể đến, hãy báo để nhường chỗ cho người trong danh sách chờ.', 'Đã hết hạn trả lời cho sự kiện này. Nếu vẫn muốn đến, vui lòng liên hệ trực tiếp chủ nhà.',
    'Liên kết này dành riêng cho bạn. Vui lòng không chuyển tiếp.', 'Liên kết không hoạt động', 'Có thể bị gõ sai hoặc sự kiện đã bị xoá. Vui lòng trả lời email mời.', 'Bạn sẽ tham dự chứ?', 'Vui vẻ nhận lời', 'Có, tôi sẽ đến', 'Rất tiếc, không', 'Tôi không thể đến', 'Khách đi cùng', 'Bạn đời, gia đình hoặc bạn bè, không tính bạn',
    'Có yêu cầu ăn uống nào không?', 'Điều gì đầu bếp cần biết?', '(không bắt buộc)', 'Gửi câu trả lời', 'Cập nhật câu trả lời', 'Đang gửi…', 'Vui lòng chọn một câu trả lời.', 'Tuyệt vời, {name}.', 'Cảm ơn, {name}.', 'Đã giữ chỗ cho bạn. Bạn có thể đổi câu trả lời trước khi hết hạn.', 'Bạn đang trong danh sách chờ. Chúng tôi sẽ báo ngay khi có chỗ.', 'Chúng tôi sẽ nhớ bạn. Nếu thay đổi kế hoạch, hãy mở lại liên kết này.',
    'Thêm vào lịch', 'Đổi câu trả lời', 'Ngôn ngữ', '{n} người'],
    diets: ['Ăn chay', 'Thuần chay', 'Jain', 'Halal', 'Không gluten', 'Không sữa', 'Dị ứng các loại hạt', 'Không trứng', 'Dị ứng hải sản có vỏ'] },
  { code: 'th', name: 'ไทย', intl: 'th', s: [
    'ขอเรียนเชิญ', 'เรียน คุณ{name}', 'อยากทราบว่าคุณจะมาร่วมงานได้ไหม ใช้เวลาเพียงสิบวินาที กรุณาตอบภายใน {date}', 'คุณเปลี่ยนคำตอบได้จนถึง {date}', 'คุณแจ้งว่าไม่สามารถมาได้', 'คุณแจ้งว่าจะมาร่วมงาน', 'คุณแจ้งว่าจะมาพร้อมอีก {n} คน', 'ปิดรับคำตอบแล้ว และที่นั่งของคุณได้รับการยืนยัน หากมาไม่ได้ กรุณาแจ้งเพื่อมอบที่นั่งให้ผู้ที่รอคิว', 'ปิดรับคำตอบสำหรับงานนี้แล้ว หากยังต้องการมา กรุณาติดต่อเจ้าภาพโดยตรง',
    'ลิงก์นี้สำหรับคุณเท่านั้น กรุณาอย่าส่งต่อ', 'ลิงก์นี้ใช้ไม่ได้', 'อาจพิมพ์ผิดหรืองานถูกลบไปแล้ว กรุณาตอบกลับอีเมลเชิญ', 'คุณจะมาร่วมงานไหม?', 'ยินดีเข้าร่วม', 'ใช่ ฉันจะไป', 'เสียใจที่ไปไม่ได้', 'ฉันไปไม่ได้', 'ผู้ติดตาม', 'คู่ ครอบครัว หรือเพื่อน ไม่รวมตัวคุณ',
    'มีข้อจำกัดด้านอาหารไหม?', 'มีอะไรที่เชฟควรรู้ไหม?', '(ไม่บังคับ)', 'ส่งคำตอบ', 'อัปเดตคำตอบ', 'กำลังส่ง…', 'กรุณาเลือกคำตอบ', 'ยอดเยี่ยม คุณ{name}', 'ขอบคุณ คุณ{name}', 'จองที่นั่งให้แล้ว เปลี่ยนคำตอบได้ก่อนปิดรับ', 'คุณอยู่ในรายชื่อรอ เราจะแจ้งทันทีที่มีที่ว่าง', 'เสียดายที่ไม่ได้พบกัน หากแผนเปลี่ยน เปิดลิงก์นี้อีกครั้ง',
    'เพิ่มลงในปฏิทิน', 'เปลี่ยนคำตอบ', 'ภาษา', '{n} คน'],
    diets: ['มังสวิรัติ', 'วีแกน', 'เชน', 'ฮาลาล', 'ปลอดกลูเตน', 'ไม่มีนม', 'แพ้ถั่ว', 'ไม่มีไข่', 'แพ้อาหารทะเลมีเปลือก'] },
  { code: 'sw', name: 'Kiswahili', intl: 'sw', s: [
    'Umealikwa', 'Mpendwa {name},', 'Tungependa kujua kama utaweza kuja. Inachukua sekunde kumi. Tafadhali jibu kabla ya {date}.', 'Unaweza kubadilisha jibu hadi {date}.', 'Umetuambia hutaweza kuja.', 'Umetuambia utakuja.', 'Umetuambia utakuja na wengine {n}.', 'Majibu yamefungwa na nafasi yako imethibitishwa. Ukishindwa kuja, tujulishe ili tumpe mtu aliye kwenye orodha ya kusubiri.', 'Majibu ya tukio hili yamefungwa. Ikiwa bado ungependa kuja, wasiliana na mwenyeji moja kwa moja.',
    'Kiungo hiki ni chako binafsi. Tafadhali usikitume kwa wengine.', 'Kiungo hiki hakifanyi kazi', 'Huenda kimeandikwa vibaya au tukio limeondolewa. Jibu barua pepe ya mwaliko.', 'Utajiunga nasi?', 'Nakubali kwa furaha', 'Ndiyo, nitakuja', 'Samahani, hapana', 'Sitaweza kuja', 'Wageni pamoja nawe', 'Mwenzi, familia au marafiki, bila kukuhesabu wewe',
    'Mahitaji yoyote ya chakula?', 'Kitu chochote mpishi anapaswa kujua?', '(si lazima)', 'Tuma jibu langu', 'Sasisha jibu langu', 'Inatuma…', 'Tafadhali chagua jibu.', 'Vizuri sana, {name}.', 'Asante, {name}.', 'Nafasi yako imehifadhiwa. Unaweza kubadilisha jibu kabla ya kufungwa.', 'Uko kwenye orodha ya kusubiri. Tutakuandikia nafasi ikipatikana.', 'Tutakukosa. Mipango ikibadilika, fungua kiungo hiki tena.',
    'Ongeza kwenye kalenda', 'Badilisha jibu langu', 'Lugha', 'Watu {n}'],
    diets: ['Mlo wa mboga', 'Vegan', 'Jain', 'Halal', 'Bila gluteni', 'Bila maziwa', 'Mzio wa karanga', 'Bila mayai', 'Mzio wa samakigamba'] },
];

export const DEFAULT_LOCALE = 'en';

/** Shown as the three main buttons on the guest page (Pune: English, Hindi, Marathi). The rest are under "More". */
export const FEATURED_LOCALES = ['en', 'hi', 'mr'];

export function getLocale(code: string | undefined | null): Locale {
  return LOCALES.find((l) => l.code === code) ?? LOCALES[0];
}

/** Picks the best supported language from ?lang= or an Accept-Language header. */
export function pickLocale(requested: string | undefined, acceptLanguage: string | null): string {
  if (requested && LOCALES.some((l) => l.code === requested)) return requested;
  for (const part of (acceptLanguage ?? '').split(',')) {
    const tag = part.split(';')[0].trim().toLowerCase();
    const base = tag.split('-')[0];
    if (LOCALES.some((l) => l.code === base)) return base;
  }
  return DEFAULT_LOCALE;
}

export type Translate = (key: Key, vars?: Record<string, string | number>) => string;

export function translator(code: string): Translate {
  const loc = getLocale(code);
  const en = LOCALES[0];
  return (key, vars = {}) => {
    const i = KEYS.indexOf(key);
    const raw = loc.s[i] || en.s[i] || key;
    return raw.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  };
}

/** The translated label for a stored diet value. */
export function dietLabel(code: string, value: string): string {
  const i = DIET_VALUES.indexOf(value);
  const loc = getLocale(code);
  return (i >= 0 && loc.diets[i]) || (value[0]?.toUpperCase() + value.slice(1));
}

// The jokes. [big words, message, 1 = only for food]
// {amt} {name} {what} {days}. Lines with {days} are used only from the second day.
export const LINES = {
  en: {
    sweet: [
      ['Come home!', 'Your {amt} misses me. Please send it home.'],
      ['Room for one', 'I kept a warm spot in my wallet. It is exactly {amt} wide.'],
      ['Still friends!', 'Nothing has changed between us, yaar. Only my {amt} has moved out.'],
      ['One small wish', 'I don’t need diamonds. Just my {amt} and world peace. In that order.'],
      ['Wallet is sad', 'My wallet asked about you today. It says {amt} would really cheer it up.'],
      ['Good news!', 'You can make someone very happy today for just {amt}. That someone is me.'],
      ['No rush. Okay, some', 'Whenever you’re free, my {amt} would love a ride back to me.'],
      ['Two favourites', 'You and my {amt}. Right now I only have one of them with me.'],
    ],
    drama: [
      ['MISSING!', 'Breaking news: {amt} missing for {days} days. Last seen near the {what}.'],
      ['The Betrayal', 'One friend paid. One friend said “kal pakka”. Tonight, {amt} cries alone.'],
      ['Part 2: The Wait', 'The {what} is over. The popcorn is over. {amt} is still on the run.'],
      ['Interval is over', 'The lights are on. Everyone has gone home. Only {amt} has not.'],
      ['Season finale', 'Will {name} send {amt}? Will I ever smile again? Find out tonight.'],
      ['The last scene', 'Rain. Slow music. Me at the window, {days} days, waiting for {amt}.'],
      ['Plot twist!', '{name} picks up the phone, sends {amt}, and the whole cinema stands up and claps.'],
      ['Exclusive!', 'Sources say {amt} was last seen with {name}. The {what} refused to comment.'],
    ],
    mum: [
      ['Beta...', 'Good children return borrowed money. Send the {amt}, then eat something.'],
      ['I’m not angry', 'I’m just sitting here, quietly, looking at the door for {amt}.'],
      ['Did you eat?', 'Good. Now that your stomach is full, send the {amt}.'],
      ['Phone all day', 'All day on that phone, and not two minutes to send {amt}?'],
      ['Wear a sweater', 'It is cold outside. Wear a sweater, drink some water, and send the {amt}.'],
      ['In my time', 'We returned money the same evening. Walking. Uphill. Send the {amt}, beta.'],
      ['Look at your cousins', 'They pay back the same day. I’m not saying anything. I’m only saying {amt}.'],
      ['Mothers know', 'I know everything, beta. I also know the {amt} for {what} is still with you.'],
    ],
    notice: [
      ['Notice!', 'Your {what} has been eaten. Your payment of {amt} has not arrived.', 1],
      ['Form BRYN-1', 'Tick one. A: I will send {amt} today. B: I will send {amt} today, smiling.'],
      ['Tea break over', 'This office has finished its chai and {amt} is still pending. More chai is on the way.'],
      ['Final-ish notice', 'This is our last notice. Until the next one. Kindly send {amt}.'],
      ['Weather report', 'Clouds over my wallet. Sunshine is expected as soon as {amt} arrives.'],
      ['Approved!', 'Your request to pay {amt} is approved. You did not ask, but we approved it anyway.'],
      ['Found: {amt}', 'It was found with you. The owner is me. Please return it with a smile.'],
      ['Meeting minutes', 'All agreed the {what} was great. All agreed on the split. Only {amt} is pending.'],
    ],
    straight: [
      ['Quick reminder', 'Hi {name}! A quick reminder about the {amt} for {what}. Thanks!'],
      ['Hi {name}', 'Could you please send the {amt} for {what} when you get a minute? Thank you!'],
      ['Still pending', 'The {amt} for {what} is still pending. Payment details are in the link. Thanks!'],
      ['Small request', 'Hi {name}, please send the {amt} for {what} today if you can. Thank you.'],
      ['Just checking', 'Hi {name}, just checking on the {amt} for {what}. Let me know if you need more time.'],
      ['Settling up', 'I’m settling the {what} bill. Your share is {amt}. Thank you!'],
      ['Your share', 'Hi {name}! Your share for {what} is {amt}. You can pay any time that suits you.'],
      ['Friendly reminder', 'The {amt} for {what} is due. If you have already sent it, press “I’ve paid”.'],
    ],
  },
  ro: {
    sweet: [
      ['Ghar aa jao!', 'Mere {amt} aap ke paas udaas hain. Please inhein ghar bhej do.'],
      ['Dosti pakki hai', 'Dosti apni jagah. Bas {amt} bhi apni jagah wapis aa jayein.'],
      ['Choti si khwahish', 'Na chand chahiye, na taare. Bas {amt} aur aik cup chai.'],
      ['Jeb pooch rahi hai', 'Meri jeb roz poochti hai: {amt} kab aa rahe hain? Kya jawab doon?'],
      ['Yaari zindabad', 'Yaar, aap anmol ho. Magar {what} ke {amt} ka mol hai.'],
      ['Khushkhabri!', 'Sirf {amt} mein kisi ka din ban sakta hai. Maslan, mera.'],
      ['Seat khaali hai', 'Batway mein {amt} ki seat rakhi hui hai. Khirki wali.'],
      ['Aaram se...', 'Jab time mile, {amt} ko meri taraf rawana kar dena. Rasta unhein yaad hai.'],
    ],
    drama: [
      ['Gumshuda!', '{amt} laapata, {days} din ho gaye. Aakhri baar {what} ke aas paas dekhe gaye.'],
      ['Dhoka!', 'Sab ne kaha tha “kal pakka”. Woh kal aaj tak nahi aaya. {amt} bhi nahi.'],
      ['Interval khatam', '{what} khatam, popcorn khatam, meri jeb khatam. Bas {amt} ka intezar baqi hai.'],
      ['Agli qist mein', 'Kya {amt} ghar pohanchenge? Kya {name} ka dil pighlega? Dekhiye aaj raat.'],
      ['Aakhri scene', 'Barish. Slow music. Khirki ke paas main. Intezar ka din number {days}, aur {amt} ab bhi door.'],
      ['Kahani mein twist!', '{name} ne phone uthaya, {amt} bheje, aur poora cinema taaliyon se goonj utha.'],
      ['Breaking news', 'Zaraye: {amt} aakhri baar {name} ke paas dekhe gaye. {what} ka tabsare se inkaar.'],
      ['Ghari ruk gayi', 'Kisi ne kaha tha “bas abhi bheje”. Tab se waqt ruka hua hai, aur {amt} bhi.'],
    ],
    mum: [
      ['Beta...', 'Achay bachay udhaar wapis karte hain. Chalo, {amt} bhejo aur khana kha lo.'],
      ['Khana kha liya?', 'Shabash. Ab pait bhar gaya hai to {amt} bhi bhej do.'],
      ['Main naraz nahi', 'Bas chup chaap darwaza dekh rahi hoon ke {amt} kab aate hain.'],
      ['Sara din phone', 'Sara din phone haath mein, aur {amt} bhejne ke liye do minute nahi?'],
      ['Sweater pehno', 'Bahar thand hai. Sweater pehno, paani piyo, aur {amt} bhej do.'],
      ['Hamare zamane mein', 'Paisay usi shaam wapis hotay thay. Woh bhi paidal ja kar. Beta, {amt} bhejo.'],
      ['Khala ke bachay', 'Woh usi din hisaab kar dete hain. Main kuch nahi keh rahi. Bas {amt} keh rahi hoon.'],
      ['Maa ko sab pata hai', 'Yeh bhi pata hai ke {what} ke {amt} abhi tak tumhare paas hain.'],
    ],
    notice: [
      ['Ittila!', '{what} khatam. {amt} abhi tak ghair haazir. Poora daftar udaas hai.', 1],
      ['Form BRYN-1', 'Aik par nishan lagayein. Alif: {amt} aaj. Bay: {amt} aaj hi, muskura kar.'],
      ['Chai ka waqfa', 'Daftar ki chai khatam, {amt} phir bhi nahi aaye. Aik aur chai mangwa li gayi hai.'],
      ['Aakhri notice (shayad)', 'Yeh hamara aakhri notice hai. Agle notice tak. Meharbani kar ke {amt} bhej dein.'],
      ['Mausam ka haal', 'Meri jeb par badal chaye hain. {amt} aate hi dhoop nikalne ka imkaan hai.'],
      ['Manzoor!', '{amt} bhejne ki darkhwast manzoor. Aap ne di nahi thi, hum ne phir bhi kar li.'],
      ['Samaan mil gaya', '{amt} aap ke paas mile hain. Maalik main hoon. Muskurahat ke saath wapis karein.'],
      ['Meeting ka khulasa', '{what} par sab khush. Hisaab par sab raazi. Bas {amt} baqi hain.'],
    ],
    straight: [
      ['Chota sa reminder', 'Salam {name}! {what} ke {amt} yaad dilane thay. Shukriya!'],
      ['Salam {name}', 'Jab time mile to {what} ke {amt} bhej dein. Shukriya!'],
      ['Abhi baqi hain', '{what} ke {amt} abhi baqi hain. Bhejne ka tareeqa link mein hai. Shukriya!'],
      ['Choti si request', '{name}, agar ho sake to {what} ke {amt} aaj bhej dein. Shukriya.'],
      ['Bas poochna tha', '{name}, {what} ke {amt} ka poochna tha. Time chahiye to bata dein.'],
      ['Hisaab kitaab', '{what} ka hisaab ho raha hai. Aap ka hissa {amt} hai. Shukriya!'],
      ['Aap ka hissa', 'Salam {name}! {what} mein aap ka hissa {amt} hai. Jab aasani ho bhej dein.'],
      ['Yaad dihani', '{what} ke {amt} dene hain. Agar bhej diye hain to “De diye” daba dein.'],
    ],
  },
  ur: {
    sweet: [
      ['گھر آ جاؤ!', 'میرے {amt} آپ کے پاس اداس ہیں۔ پلیز انہیں گھر بھیج دیں۔'],
      ['دوستی پکی ہے', 'دوستی اپنی جگہ۔ بس {amt} بھی اپنی جگہ واپس آ جائیں۔'],
      ['چھوٹی سی خواہش', 'نہ چاند چاہیے، نہ تارے۔ بس {amt} اور ایک کپ چائے۔'],
      ['جیب پوچھ رہی ہے', 'میری جیب روز پوچھتی ہے: {amt} کب آ رہے ہیں؟ کیا جواب دوں؟'],
      ['یاری زندہ باد', 'یار، آپ انمول ہو۔ مگر {what} کے {amt} کا مول ہے۔'],
      ['خوش خبری!', 'صرف {amt} میں کسی کا دن بن سکتا ہے۔ مثلاً، میرا۔'],
      ['سیٹ خالی ہے', 'بٹوے میں {amt} کی سیٹ رکھی ہوئی ہے۔ کھڑکی والی۔'],
      ['آرام سے...', 'جب وقت ملے، {amt} کو میری طرف روانہ کر دیں۔ راستہ انہیں یاد ہے۔'],
    ],
    drama: [
      ['تلاشِ گمشدہ', '{amt} لاپتہ، {days} دن ہو گئے۔ آخری بار {what} کے آس پاس دیکھے گئے۔'],
      ['دھوکا!', 'سب نے کہا تھا ”کل پکا“۔ وہ کل آج تک نہیں آیا۔ {amt} بھی نہیں۔'],
      ['انٹرول ختم', '{what} ختم، پاپ کارن ختم، میری جیب ختم۔ بس {amt} کا انتظار باقی ہے۔'],
      ['اگلی قسط میں', 'کیا {amt} گھر پہنچیں گے؟ کیا {name} کا دل پگھلے گا؟ دیکھیے آج رات۔'],
      ['آخری منظر', 'بارش، اداس دھن، کھڑکی کے پاس میں۔ انتظار کا دن نمبر {days}، اور {amt} اب بھی دور۔'],
      ['کہانی میں موڑ!', '{name} نے فون اٹھایا، {amt} بھیجے، اور پورا سنیما تالیوں سے گونج اٹھا۔'],
      ['بریکنگ نیوز', 'ذرائع: {amt} آخری بار {name} کے پاس دیکھے گئے۔ {what} کا تبصرے سے انکار۔'],
      ['گھڑی رک گئی', 'کسی نے کہا تھا ”بس ابھی بھیجے“۔ تب سے وقت رکا ہوا ہے، اور {amt} بھی۔'],
    ],
    mum: [
      ['بیٹا...', 'اچھے بچے ادھار واپس کرتے ہیں۔ چلو، {amt} بھیجو اور کھانا کھا لو۔'],
      ['کھانا کھا لیا؟', 'شاباش۔ اب پیٹ بھر گیا ہے تو {amt} بھی بھیج دو۔'],
      ['میں ناراض نہیں', 'بس چپ چاپ دروازہ دیکھ رہی ہوں کہ {amt} کب آتے ہیں۔'],
      ['سارا دن فون', 'سارا دن فون ہاتھ میں، اور {amt} بھیجنے کے لیے دو منٹ نہیں؟'],
      ['سویٹر پہنو', 'باہر ٹھنڈ ہے۔ سویٹر پہنو، پانی پیو، اور {amt} بھیج دو۔'],
      ['ہمارے زمانے میں', 'پیسے اسی شام واپس ہوتے تھے۔ وہ بھی پیدل جا کر۔ بیٹا، {amt} بھیجو۔'],
      ['خالہ کے بچے', 'وہ اسی دن حساب کر دیتے ہیں۔ میں کچھ نہیں کہہ رہی۔ بس {amt} کہہ رہی ہوں۔'],
      ['ماں کو سب پتا ہے', 'یہ بھی پتا ہے کہ {what} کے {amt} ابھی تک تمہارے پاس ہیں۔'],
    ],
    notice: [
      ['اطلاعِ عام', '{what} ختم۔ {amt} ابھی تک غیر حاضر۔ پورا دفتر اداس ہے۔', 1],
      ['فارم نمبر ب ۱', 'ایک پر نشان لگائیں۔ الف: {amt} آج۔ ب: {amt} آج ہی، مسکرا کر۔'],
      ['چائے کا وقفہ', 'دفتر کی چائے ختم، {amt} پھر بھی نہیں آئے۔ ایک اور چائے منگوا لی گئی ہے۔'],
      ['آخری نوٹس (شاید)', 'یہ ہمارا آخری نوٹس ہے۔ اگلے نوٹس تک۔ مہربانی کر کے {amt} بھیج دیں۔'],
      ['موسم کا حال', 'میری جیب پر بادل چھائے ہیں۔ {amt} آتے ہی دھوپ نکلنے کا امکان ہے۔'],
      ['منظور!', '{amt} بھیجنے کی درخواست منظور۔ آپ نے دی نہیں تھی، ہم نے پھر بھی کر لی۔'],
      ['سامان مل گیا', '{amt} آپ کے پاس ملے ہیں۔ مالک میں ہوں۔ مسکراہٹ کے ساتھ واپس کریں۔'],
      ['میٹنگ کا خلاصہ', '{what} پر سب خوش۔ حساب پر سب راضی۔ بس {amt} باقی ہیں۔'],
    ],
    straight: [
      ['یاد دہانی', 'السلام علیکم {name}! {what} کے {amt} یاد دلانے تھے۔ شکریہ!'],
      ['سلام {name}', 'جب وقت ملے تو {what} کے {amt} بھیج دیں۔ شکریہ!'],
      ['ابھی باقی ہیں', '{what} کے {amt} ابھی باقی ہیں۔ بھیجنے کا طریقہ لنک میں ہے۔ شکریہ!'],
      ['چھوٹی سی گزارش', '{name}، اگر ہو سکے تو {what} کے {amt} آج بھیج دیں۔ شکریہ۔'],
      ['بس پوچھنا تھا', '{name}، {what} کے {amt} کا پوچھنا تھا۔ وقت چاہیے تو بتا دیں۔'],
      ['حساب کتاب', '{what} کا حساب ہو رہا ہے۔ آپ کا حصہ {amt} ہے۔ شکریہ!'],
      ['آپ کا حصہ', 'السلام علیکم {name}! {what} میں آپ کا حصہ {amt} ہے۔ جب آسانی ہو بھیج دیں۔'],
      ['نرم سی یاد دہانی', '{what} کے {amt} دینے ہیں۔ اگر بھیج دیے ہیں تو ”دے دیے“ دبا دیں۔'],
    ],
  },
};
export const FOOD = /biryani|karahi|pizza|burger|dinner|lunch|breakfast|nashta|khana|food|chai|tea|coffee|bbq|kabab|kebab|pulao|haleem|nihari|shawarma|paratha|ice cream|بریانی|کڑاہی|پیزا|برگر|کھانا|چائے|ناشتہ|کافی|نہاری/i;
const WHAT = { biryani: 'بریانی', trip: 'ٹرپ', rent: 'کرایے', chai: 'چائے', food: 'کھانے', dinner: 'ڈنر', lunch: 'لنچ' };
const STAMP = { en: ['Not a real notice', 'Just a hungry friend'], ro: ['Asli notice nahi', 'Bas mazaq hai'], ur: ['اصلی نوٹس نہیں', 'بس مذاق ہے'] };
const FROM = { en: 'From {n}  ·  made with Gimme', ro: '{n} ki taraf se  ·  Gimme', ur: '{n} کی طرف سے  ·  Gimme' };
const CERT = {
  en: ['Certified Good Human', 'Paid back!', '{n} returned borrowed money. People like this still exist.', 'Make your own with Gimme'],
  ro: ['Certified Acha Insaan', 'De diye!', '{n} ne udhaar wapis kar diya. Aise log ab bhi hote hain.', 'Apna banao, Gimme par'],
  ur: ['سند یافتہ اچھا انسان', 'دے دیے!', '{n} نے ادھار واپس کر دیا۔ ایسے لوگ اب بھی ہوتے ہیں۔', 'اپنا بنائیں، Gimme پر'],
};

export const money = (n, lang) => lang === 'ur' ? `\u2066${n.toLocaleString('en-US')}\u2069 روپے` : 'Rs ' + n.toLocaleString('en-US');
export const whatIn = (what, lang) => lang === 'ur' ? WHAT[what.toLowerCase()] || what : lang === 'en' && /^[A-Z][a-z ]+$/.test(what) ? what.toLowerCase() : what;
export const usable = (mood, lang, d) => LINES[lang][mood].filter(l => (d.days >= 2 || !(l[0] + l[1]).includes('{days}')) && (!l[2] || FOOD.test(d.what)));
/** d: {name, amt, what, days, from}. card: {mood, lang, h, b} */
export function cardData(card, d) {
  const { lang, mood } = card, amt = money(d.amt, lang), v = { amt: amt.replace(' ', '\u00a0'), name: d.name, what: whatIn(d.what, lang), days: Math.max(1, d.days) };
  const fill = s => s.replace(/\{(amt|name|what|days)\}/g, (_, k) => v[k]);
  return { mood, lang, h: fill(card.h), b: fill(card.b), amt, stamp: mood === 'notice' ? STAMP[lang] : null, foot: FROM[lang].replace('{n}', () => d.from) };
}
export const certData = (name, lang) => { const c = CERT[lang]; return { mood: 'cert', lang, h: c[0], amt: c[1], b: c[2].replace('{n}', () => name), foot: c[3] }; };

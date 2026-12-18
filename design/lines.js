// Sample jokes for the design. The full set (8 or more per mood per language) comes after approval.
// {amt} {name} {what} {days}. food:1 = only for food. Lines with {days} are used only when a date is known.
const LINES = {
  en: {
    sweet: [['Come home!', 'Your {amt} misses me. Please send it home.'], ['Room for one', 'I kept a warm spot in my wallet. It is exactly {amt} wide.'], ['Still friends!', 'Nothing has changed between us, yaar. Only my {amt} has moved out.']],
    drama: [['MISSING!', 'Breaking news: {amt} missing for {days} days. Last seen near the {what}.'], ['The Betrayal', 'One friend paid. One friend said "kal pakka". Tonight, {amt} cries alone.'], ['Part 2: The Wait', 'The {what} is over. The popcorn is over. {amt} is still on the run.']],
    mum: [['Beta...', 'Good children return borrowed money. Send the {amt}, then eat something.'], ['I’m not angry', 'I’m just sitting here, quietly, looking at the door for {amt}.'], ['Look at your cousins', 'They pay back the same day. I’m not saying anything. I’m only saying {amt}.']],
    notice: [['Notice!', 'Your {what} has been eaten. Your payment has not arrived.', 1], ['Form BRYN-1', 'Tick one. A: I will send {amt} today. B: I will send {amt} today, smiling.'], ['Tea break over', 'This office has finished its chai and {amt} is still pending. More chai is on the way.']],
    straight: [['Quick reminder', 'Hi {name}! A quick reminder about the {amt} for {what}. Thanks!'], ['Hi {name}', 'Could you please send the {amt} for {what} when you get a minute? Thank you!'], ['Still pending', 'The {amt} for {what} is still pending. Payment details are in the link. Thanks!']],
  },
  ro: {
    sweet: [['Ghar aa jao!', 'Aap ke {amt} mujhe bohat yaad karte hain. Please inhein ghar bhej dein.']],
    drama: [['Gumshuda!', '{amt} {days} din se laapata. Aakhri baar {what} ke aas paas dekhe gaye.'], ['Dhoka!', 'Sab ne kaha tha "kal pakka". Woh kal aaj tak nahi aaya. Na {amt} aaye.']],
    mum: [['Beta...', 'Achay bachay udhaar wapis karte hain. Chalo, {amt} bhejo aur khana kha lo.']],
    notice: [['Ittila!', '{what} khatam. {amt} abhi tak ghair haazir. Poora daftar udaas hai.']],
    straight: [['Chota sa reminder', 'Salam {name}! {what} ke {amt} yaad dilane thay. Shukriya!']],
  },
  ur: {
    sweet: [['گھر آ جاؤ!', 'آپ کے {amt} مجھے بہت یاد کرتے ہیں۔ پلیز انہیں گھر بھیج دیں۔']],
    drama: [['تلاشِ گمشدہ', '{amt} {days} دن سے لاپتہ۔ آخری بار {what} کے آس پاس دیکھے گئے۔'], ['دھوکا!', 'سب نے کہا تھا "کل پکا"۔ وہ کل آج تک نہیں آیا۔']],
    mum: [['بیٹا...', 'اچھے بچے ادھار واپس کرتے ہیں۔ چلو، پیسے بھیجو اور کھانا کھا لو۔']],
    notice: [['اطلاعِ عام', '{what} ختم۔ {amt} ابھی تک غیر حاضر۔ پورا دفتر اداس ہے۔']],
    straight: [['یاد دہانی', 'السلام علیکم {name}! {what} کے {amt} یاد دلانے تھے۔ شکریہ!']],
  },
};
const UR_WHAT = { biryani: 'بریانی', trip: 'ٹرپ', rent: 'کرایے', chai: 'چائے' };
const STAMP = { en: ['Not a real notice', 'Just a hungry friend'], ro: ['Asli notice nahi', 'Bas dost bhooka hai'], ur: ['اصلی نوٹس نہیں', 'بس مذاق ہے'] };
const FROM = { en: 'From {n}  ·  made with Gimme', ro: '{n} ki taraf se  ·  Gimme', ur: '{n} کی طرف سے  ·  Gimme' };

// Only the first screen and the friend's page are translated in this design.
const T = {
  en: { lead: 'Split the bill.', say: 'Just say it', sayS: 'In Urdu or English', split: 'Split a bill', splitS: 'One paid, everyone ate', one: 'One friend owes me', oneS: 'Straight to the funny card', tag: 'We do the awkward asking.', list: 'Who still owes me',
    asks: '{n} is asking for', whole: 'Whole bill', share: 'Your share', for: 'For', how: 'How to pay {n}', copy: 'Copy', copied: 'Copied', paid: 'I’ve paid', time: 'Need more time', wrong: 'This isn’t right', safe: 'Gimme never holds money and never asks for a PIN, OTP, password, card number or CNIC. Pay in your own bank or wallet app.' },
  ro: { lead: 'Bill baanto.', say: 'Bas bol do', sayS: 'Urdu ya English mein', split: 'Bill baanto', splitS: 'Aik ne diya, sab ne khaya', one: 'Aik dost ne dene hain', oneS: 'Seedha mazedar card', tag: 'Maangna hum par chhor do', list: 'Kis kis ne dene hain',
    asks: '{n} ne maange hain', whole: 'Poora bill', share: 'Aap ka hissa', for: 'Kis liye', how: '{n} ko kaise bhejein', copy: 'Copy', copied: 'Ho gaya', paid: 'De diye', time: 'Thora time do', wrong: 'Yeh ghalat hai', safe: 'Gimme paisay nahi rakhta aur kabhi PIN, OTP, password, card number ya CNIC nahi maangta. Paisay apni bank ya wallet app se bhejein.' },
  ur: { lead: 'بل بانٹو۔', say: 'بس بول دو', sayS: 'اردو یا انگلش میں', split: 'بل بانٹو', splitS: 'ایک نے دیا، سب نے کھایا', one: 'ایک دوست نے دینے ہیں', oneS: 'سیدھا مزیدار کارڈ', tag: 'مانگنا ہم پر چھوڑ دو', list: 'کس کس نے دینے ہیں',
    asks: '{n} نے مانگے ہیں', whole: 'پورا بل', share: 'آپ کا حصہ', for: 'کس لیے', how: '{n} کو کیسے بھیجیں', copy: 'کاپی', copied: 'ہو گیا', paid: 'دے دیے', time: 'تھوڑا ٹائم دو', wrong: 'یہ غلط ہے', safe: 'Gimme پیسے نہیں رکھتا اور کبھی PIN، OTP، پاس ورڈ، کارڈ نمبر یا شناختی کارڈ نمبر نہیں مانگتا۔ پیسے اپنی بینک یا والٹ ایپ سے بھیجیں۔' },
};

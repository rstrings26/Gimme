// Notifications to the person who is owed. {n} is the friend's name, {w} what it was for.
export const LANGS = ['en', 'ro', 'ur'];
const T = {
  said: { en: ['{n} says: paid!', '{w}. Check your account, then press “Got it”.'], ro: ['{n} ne kaha: de diye!', '{w}. Apna account check karein, phir “Mil gaye” dabayein.'], ur: ['{n} نے کہا: دے دیے!', '{w}۔ اپنا اکاؤنٹ دیکھیں، پھر ”مل گئے“ دبائیں۔'] },
  time: { en: ['{n} needs a little more time', '{w}. Tap to see the date.'], ro: ['{n} ko thora time chahiye', '{w}. Tareekh dekhne ke liye tap karein.'], ur: ['{n} کو تھوڑا وقت چاہیے', '{w}۔ تاریخ دیکھنے کے لیے ٹیپ کریں۔'] },
  dispute: { en: ['{n} says this isn’t right', '{w}. Tap to read why.'], ro: ['{n} ke mutabiq yeh ghalat hai', '{w}. Wajah parhne ke liye tap karein.'], ur: ['{n} کے مطابق یہ غلط ہے', '{w}۔ وجہ پڑھنے کے لیے ٹیپ کریں۔'] },
};
export function note(kind, lang, d) {
  const [title, body] = (T[kind][lang] || T[kind].en).map(s => s.replace('{n}', () => d.name).replace('{w}', () => d.what));
  return { kind, title, body, tag: 'debt-' + d.id, url: '/#p-' + d.id, lang, dir: lang === 'ur' ? 'rtl' : 'ltr' };
}

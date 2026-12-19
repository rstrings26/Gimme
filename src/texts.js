// Notifications. {n} is the other person's name, {w} what it was for, {t} their message. Amounts never appear here.
export const LANGS = ['en', 'ro', 'ur'];
const T = {
  said: { en: ['{n} says: paid!', '{w}. Check your account, then press “Got it”.'], ro: ['{n} ne kaha: de diye!', '{w}. Apna account check karein, phir “Mil gaye” dabayein.'], ur: ['{n} نے کہا: دے دیے!', '{w}۔ اپنا اکاؤنٹ دیکھیں، پھر ”مل گئے“ دبائیں۔'] },
  time: { en: ['{n} needs a little more time', '{w}. Tap to see the date.'], ro: ['{n} ko thora time chahiye', '{w}. Tareekh dekhne ke liye tap karein.'], ur: ['{n} کو تھوڑا وقت چاہیے', '{w}۔ تاریخ دیکھنے کے لیے ٹیپ کریں۔'] },
  dispute: { en: ['{n} says this isn’t right', '{w}. Tap to read why.'], ro: ['{n} ke mutabiq yeh ghalat hai', '{w}. Wajah parhne ke liye tap karein.'], ur: ['{n} کے مطابق یہ غلط ہے', '{w}۔ وجہ پڑھنے کے لیے ٹیپ کریں۔'] },
  card: { en: ['{n} sent you a card', 'Open it. It’s a funny one.'], ro: ['{n} ne aap ko card bheja hai', 'Kholo, mazedar hai.'], ur: ['{n} نے آپ کو کارڈ بھیجا ہے', 'کھولیں، مزیدار ہے۔'] },
  got: { en: ['{n} got your money', '{w}. Your certificate is ready.'], ro: ['{n} ko paisay mil gaye', '{w}. Aap ka certificate tayyar hai.'], ur: ['{n} کو پیسے مل گئے', '{w}۔ آپ کا سرٹیفکیٹ تیار ہے۔'] },
  friend: { en: ['{n} is now your friend on Gimme', 'Say salam.'], ro: ['{n} ab Gimme par aap ke dost hain', 'Salam bolein.'], ur: ['{n} اب Gimme پر آپ کے دوست ہیں', 'سلام بولیں۔'] },
  text: { en: ['{n}', '{t}'], ro: ['{n}', '{t}'], ur: ['{n}', '{t}'] },
};
export function note(kind, lang, d) {
  const fill = { n: d.name, w: d.what || '', t: [...(d.text || '')].slice(0, 140).join('') };
  const [title, body] = (T[kind][lang] || T[kind].en).map(s => s.replace(/\{([nwt])\}/g, (_, k) => fill[k]));
  return { kind, title, body, tag: d.chat ? 'chat-' + d.chat : 'debt-' + d.id, url: d.chat ? '/#c-' + d.chat : '/#p-' + d.id, lang, dir: lang === 'ur' ? 'rtl' : 'ltr' };
}

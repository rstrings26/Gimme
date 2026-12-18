// Original truck-art drawings, all made in code. Used on screen and inside the card pictures.
export const C = { ink:'#2b0a14', red:'#d9161f', pink:'#d91a6a', rose:'#ff6fa5', yellow:'#ffc50f', orange:'#ff7a12', green:'#0b7d45', leaf:'#63c132', sea:'#007f86', aqua:'#2cc4c4', blue:'#1742a0', sky:'#49c7ee', white:'#fffaf0' };

const R = n => Math.round(n * 10) / 10;
const petal = (r, w) => `M0 0C${R(-w)} ${R(-r * .35)} ${R(-w)} ${R(-r)} 0 ${R(-r)}C${R(w)} ${R(-r)} ${R(w)} ${R(-r * .35)} 0 0Z`;
const at = (x, y, s, inner, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${inner}</g>`;

// A painted flower: dark edge, two tones per petal, one white brush dab, like the real thing.
export function gul(x, y, r, a = C.red, b = C.orange, mid = C.yellow, n = 9) {
  const w = r * 2.5 / n * 1.35, ring = (k, fn) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${R(i * 360 / n + k)})">${fn}</g>`).join('');
  return `<g transform="translate(${R(x)} ${R(y)})">`
    + ring(0, `<path d="${petal(r, w)}" fill="${a}" stroke="${C.ink}" stroke-width="${R(r * .045)}"/><path d="${petal(r * .84, w * .6)}" fill="${b}"/><path d="M0 ${R(-r * .9)}V${R(-r * .66)}" stroke="${C.white}" stroke-width="${R(r * .06)}" stroke-linecap="round"/>`)
    + ring(180 / n, `<path d="${petal(r * .58, w * .62)}" fill="${C.white}" stroke="${C.ink}" stroke-width="${R(r * .03)}"/><path d="${petal(r * .5, w * .3)}" fill="${a}"/>`)
    + `<circle r="${R(r * .2)}" fill="${mid}" stroke="${C.ink}" stroke-width="${R(r * .04)}"/><circle r="${R(r * .08)}" fill="${a}"/></g>`;
}
function leaf(x, y, l, rot, a = C.green, b = C.leaf) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="${petal(l, l * .32)}" fill="${a}" stroke="${C.ink}" stroke-width="${R(l * .03)}"/><path d="M0 0C${R(l * .3)} ${R(-l * .35)} ${R(l * .28)} ${R(-l * .9)} 0 ${R(-l * .97)}Z" fill="${b}"/>${[.3, .5, .7].map(k => `<path d="M${R(l * .03)} ${R(-l * k)}l${R(l * .11)} ${R(-l * .1)}" stroke="${C.white}" stroke-width="${R(l * .03)}" stroke-linecap="round"/>`).join('')}</g>`;
}
const spray = (x, y, r, rot, a, b) => `<g transform="translate(${x} ${y}) rotate(${rot})">${leaf(0, 0, r * 2, -62)}${leaf(0, 0, r * 2.2, -22)}${leaf(0, 0, r * 2.2, 22)}${leaf(0, 0, r * 2, 62)}${gul(0, 0, r, a, b)}</g>`;

// Border of mirror diamonds (chamak patti) with a scalloped inner edge.
function frame(W, H, bg, band, d1, d2, sc1, sc2) {
  const s = 54, B = 54; let o = `<rect width="${W}" height="${H}" fill="${bg}"/>`, sc = '', di = '';
  const put = (x, y, i) => { sc += `<circle cx="${x}" cy="${y}" r="30" fill="${sc1}" stroke="${C.ink}" stroke-width="5"/><circle cx="${x}" cy="${y}" r="17" fill="${sc2}"/>`; };
  for (let x = B + s / 2; x < W - B; x += s) { put(x, B); put(x, H - B); }
  for (let y = B + s / 2; y < H - B; y += s) { put(B, y); put(W - B, y); }
  const dia = (x, y, i) => `<path d="M${x} ${y - 20}l20 20-20 20-20-20Z" fill="${i % 2 ? d1 : d2}"/><path d="M${x} ${y - 20}l20 20h-40Z" fill="#fff" opacity=".35"/>`;
  for (let x = s / 2, i = 0; x < W; x += s, i++) di += dia(x, 27, i) + dia(x, H - 27, i);
  for (let y = s * 1.5, i = 1; y < H - s; y += s, i++) di += dia(27, y, i) + dia(W - 27, y, i);
  return { bg: o, edge: sc + `<path fill-rule="evenodd" d="M0 0H${W}V${H}H0ZM${B} ${B}V${H - B}H${W - B}V${B}Z" fill="${band}" stroke="${C.ink}" stroke-width="5"/>` + di };
}

export const art = {
  // Sweet: a homesick note with a suitcase
  note: (happy) => `<g stroke="${C.ink}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-110 120v92h-44M100 120v92h44" fill="none" stroke-width="17"/>
    <path d="M250 10q70 ${happy ? -40 : 20} 74 ${happy ? -130 : 92}" fill="none" stroke-width="17"/>
    <path d="M-250 0q-76 -30 -72 -124" fill="none" stroke-width="17"/><circle cx="-322" cy="-136" r="24" fill="${C.yellow}"/>
    ${happy ? `<circle cx="324" cy="-136" r="24" fill="${C.yellow}"/>` : `<g transform="translate(330 150)"><path d="M-30 -42v-24h60v24" fill="none" stroke-width="13"/><rect x="-82" y="-42" width="164" height="112" rx="12" fill="${C.orange}"/><path d="M-82 -6h164" /><rect x="-58" y="-42" width="20" height="112" fill="${C.red}" stroke-width="6"/><rect x="38" y="-42" width="20" height="112" fill="${C.red}" stroke-width="6"/></g>`}
    <path d="M-262 -128q131 -36 262 0t262 0v250q-131 36 -262 0t-262 0Z" fill="${C.aqua}"/>
    <path d="M-236 -104q118 -30 236 0t236 0v200q-118 30 -236 0t-236 0Z" fill="none" stroke="${C.yellow}" stroke-width="8"/>
    </g>${gul(-196, 0, 46, C.red, C.orange)}${gul(196, 0, 46, C.red, C.orange)}
    <g stroke="${C.ink}" stroke-width="8" stroke-linecap="round"><ellipse cx="0" cy="0" rx="118" ry="106" fill="${C.white}"/>
    ${happy ? `<path d="M-66 -14q22 -34 44 0M22 -14q22 -34 44 0" fill="none" stroke-width="11"/><path d="M-50 22q50 70 100 0Z" fill="${C.red}"/>`
      : `<ellipse cx="-42" cy="-12" rx="24" ry="30" fill="#fff"/><ellipse cx="42" cy="-12" rx="24" ry="30" fill="#fff"/><circle cx="-36" cy="-4" r="14" fill="${C.ink}" stroke="none"/><circle cx="48" cy="-4" r="14" fill="${C.ink}" stroke="none"/><circle cx="-31" cy="-11" r="5" fill="#fff" stroke="none"/><circle cx="53" cy="-11" r="5" fill="#fff" stroke="none"/><path d="M-72 -50l34 -16M72 -50l-34 -16" fill="none"/><path d="M-26 46q26 -20 52 0" fill="none" stroke-width="10"/>`}
    </g><circle cx="-80" cy="28" r="16" fill="${C.rose}"/><circle cx="80" cy="28" r="16" fill="${C.rose}"/>`,

  biryani: () => `<g stroke="${C.ink}" stroke-width="8" stroke-linejoin="round"><path d="M-130 20q130 -190 260 0Z" fill="${C.yellow}"/><path d="M-60 -40q60 -60 110 -6q-20 40 -60 34Z" fill="${C.orange}"/><circle cx="58" cy="-8" r="20" fill="${C.white}"/><path d="M-160 14h320q-30 74 -160 74t-160 -74Z" fill="${C.blue}"/></g><path d="M-128 34h256" stroke="${C.yellow}" stroke-width="8" stroke-dasharray="4 20" stroke-linecap="round"/><path d="M-84 -8l22 -12M-20 0l24 -8M20 -46l20 12M-40 -52l-14 18" stroke="${C.red}" stroke-width="8" stroke-linecap="round"/>`,

  // Drama: the big painted eyes from the back of a truck, with biryani in the pupils
  eyes: () => { const eye = (m) => `<g transform="scale(${m} 1)"><path d="M-196 20C-120 -120 90 -130 210 -30C120 100 -90 120 -196 20Z" fill="${C.white}" stroke="${C.ink}" stroke-width="16" stroke-linejoin="round"/>
    <circle cx="8" cy="-10" r="92" fill="${C.green}" stroke="${C.ink}" stroke-width="10"/><circle cx="8" cy="-10" r="76" fill="none" stroke="${C.yellow}" stroke-width="9" stroke-dasharray="12 10"/><circle cx="8" cy="-10" r="60" fill="${C.ink}"/>
    <path d="M-206 18C-120 -140 100 -150 222 -34C110 -112 -100 -104 -206 18Z" fill="${C.ink}"/>
    <path d="M222 -34l62 -46M186 -62l52 -56M140 -86l36 -62M86 -102l20 -62" stroke="${C.ink}" stroke-width="13" stroke-linecap="round"/>
    <path d="M-190 -120C-80 -250 120 -250 250 -160C120 -200 -60 -190 -190 -120Z" fill="${C.ink}"/></g><g transform="translate(${8 * m} -2) scale(.3)">${art.biryani()}</g><circle cx="${8 * m + 30}" cy="-44" r="13" fill="#fff"/>`;
    return at(-222, 0, .82, eye(-1)) + at(222, 0, .82, eye(1)) + `<path d="M250 84c-40 66 -52 92 -52 118a52 52 0 0 0 104 0c0 -26 -12 -52 -52 -118Z" fill="${C.sky}" stroke="${C.ink}" stroke-width="10"/><path d="M222 208q4 30 26 34" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`; },

  // Mum mode: the look. Glasses down, one eyebrow up.
  mum: () => `<g stroke="${C.ink}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-330 250C-330 90 -230 70 -214 -30C-216 -170 -120 -236 0 -236S216 -170 214 -30C230 70 330 90 330 250Z" fill="${C.red}"/>
    <path d="M-158 10C-158 -150 -90 -206 0 -206S158 -150 158 10C158 130 70 196 0 196S-158 130 -158 10Z" fill="#c98250"/>
    <path d="M-172 60C-200 -150 -90 -276 0 -276S200 -150 172 60C166 -60 80 -110 0 -164C-80 -110 -166 -60 -172 60Z" fill="${C.ink}"/><path d="M-60 -220q30 -30 50 -34M-100 -170q16 -26 30 -36" stroke="#8a5a68" stroke-width="8" fill="none"/>
    <path d="M-120 -62q44 -26 88 -2" fill="none" stroke-width="15"/><path d="M30 -92q50 -44 98 -4" fill="none" stroke-width="15"/>
    <circle cx="-70" cy="22" r="54" fill="${C.white}"/><circle cx="70" cy="22" r="54" fill="${C.white}"/><path d="M-16 18q16 -14 32 0M-124 14l-32 -14M124 14l32 -14" fill="none"/>
    <path d="M-124 10a54 54 0 0 1 108 0ZM16 -2a54 54 0 0 1 108 0Z" fill="#b06f40"/>
    <circle cx="-58" cy="28" r="18" fill="${C.ink}" stroke="none"/><circle cx="82" cy="20" r="20" fill="${C.ink}" stroke="none"/>
    <path d="M-6 64q10 26 22 2" fill="none"/><path d="M-40 122q40 -26 82 -4" fill="none" stroke="${C.red}" stroke-width="18"/>
    <path d="M-46 190v60h92v-60q-46 14 -92 0Z" fill="#b06f40"/><path d="M-330 250C-250 170 -130 190 -46 214Q0 262 46 214C130 190 250 170 330 250Z" fill="${C.pink}"/>
    <path d="M-164 66v26M164 66v26" fill="none"/><path d="M-188 122q24 -58 48 0ZM140 122q24 -58 48 0Z" fill="${C.yellow}"/></g><path d="M-178 134h28M150 134h28" stroke="${C.ink}" stroke-width="8" stroke-dasharray="2 11" stroke-linecap="round"/><path d="M-262 210C-240 110 -196 70 -186 -30C-198 -90 -186 -130 -172 -150M172 -150C186 -130 198 -90 186 -30C196 70 240 110 262 210" fill="none" stroke="${C.yellow}" stroke-width="15" stroke-dasharray="2 27" stroke-linecap="round"/>
    ${gul(-268, 214, 40, C.yellow, C.orange, C.red)}${gul(268, 214, 40, C.yellow, C.orange, C.red)}`,

  // Official-ish notice: a very serious cooking pot
  pot: () => `<g stroke="${C.ink}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-226 -20h-56v70h62M226 -20h56v70h-62" fill="none" stroke-width="22"/>
    <path d="M-216 -70h432C250 60 230 214 0 214S-250 60 -216 -70Z" fill="${C.orange}"/><path d="M110 -66h104C246 60 226 190 60 210C150 150 140 20 110 -66Z" fill="${C.red}" stroke="none"/>
    <path d="M-216 -70h432C250 60 230 214 0 214S-250 60 -216 -70Z" fill="none"/>
    <rect x="-250" y="-110" width="500" height="48" rx="22" fill="${C.yellow}"/>
    <path d="M-150 -112C-176 -236 176 -236 150 -112Z" fill="${C.green}"/><path d="M-196 -112q196 -50 392 0q-60 34 -196 34t-196 -34Z" fill="${C.ink}"/>
    <path d="M-128 -14l82 22M128 -14l-82 22" stroke-width="18"/>
    <ellipse cx="-74" cy="38" rx="34" ry="28" fill="#fff"/><ellipse cx="74" cy="38" rx="34" ry="28" fill="#fff"/><circle cx="-66" cy="42" r="13" fill="${C.ink}"/><circle cx="66" cy="42" r="13" fill="${C.ink}"/></g>
    <path d="M0 84C-40 60 -90 76 -112 112C-134 142 -176 132 -184 96C-196 164 -130 190 -78 166C-40 150 -14 130 0 112C14 130 40 150 78 166C130 190 196 164 184 96C176 132 134 142 112 112C90 76 40 60 0 84Z" fill="${C.ink}"/><path d="M-100 128q44 8 80 -24M100 128q-44 8 -80 -24" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".6"/>${gul(0, -164, 40, C.red, C.orange)}`,

  // Straight: a polite cup of chai
  chai: () => `<g stroke="${C.ink}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"><path d="M-50 -150q-34 -40 0 -78t0 -70M44 -150q-34 -40 0 -78t0 -70" fill="none" stroke="${C.white}" stroke-width="17"/>
    <path d="M150 -70c112 -26 112 130 -24 128" fill="none" stroke-width="34"/><path d="M150 -70c112 -26 112 130 -24 128" fill="none" stroke="${C.yellow}" stroke-width="15"/>
    <path d="M-170 -106h340C176 60 120 140 0 140S-176 60 -170 -106Z" fill="${C.white}"/><ellipse cx="0" cy="-106" rx="170" ry="36" fill="#b5652b"/><path d="M-260 138q260 -34 520 0q-60 56 -260 56t-260 -56Z" fill="${C.red}"/></g>
    <path d="M-206 154q206 -22 412 0" stroke="${C.yellow}" stroke-width="9" stroke-dasharray="2 22" stroke-linecap="round" fill="none"/>${leaf(0, 22, 92, -78)}${leaf(0, 22, 92, 78)}${gul(0, 22, 62, C.pink, C.rose)}`,

  // A partridge, the truck painter's favourite bird, bringing a note home
  bird: () => `<g stroke="${C.ink}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"><path d="M-20 130v66h-34M-20 196h30M40 126v70h-34M40 196h30" fill="none" stroke="${C.red}" stroke-width="13"/>
    <path d="M-110 60L-290 120L-262 70L-306 40L-240 18L-262 -30L-90 -20Z" fill="${C.blue}"/><path d="M-250 96l130 -46M-264 44l140 -16M-226 -10l100 14" stroke="${C.yellow}" stroke-width="10"/>
    <path d="M-150 20C-130 -70 0 -70 50 -110C70 -190 190 -190 190 -100C190 20 150 140 10 140C-90 140 -150 90 -150 20Z" fill="${C.white}"/><path d="M60 -120C90 -190 190 -180 190 -100C190 -70 180 -40 170 -10C120 10 70 -30 60 -120Z" fill="${C.red}"/>
    <path d="M-150 20C-120 -50 -10 -50 40 -10C20 90 -90 110 -150 20Z" fill="${C.green}"/><path d="M-110 20q60 -40 120 -14M-90 48q50 -20 90 -10" fill="none" stroke="${C.yellow}" stroke-width="10"/>
    <path d="M186 -120l62 22l-60 20Z" fill="${C.orange}"/><circle cx="140" cy="-116" r="17" fill="#fff"/><circle cx="144" cy="-115" r="7" fill="${C.ink}"/><path d="M120 -172q10 -50 50 -44q-30 14 -22 44" fill="${C.yellow}"/></g>
    <path d="M30 60l20 14M60 30l22 12M20 100l22 8M84 70l20 8" stroke="${C.red}" stroke-width="10" stroke-linecap="round"/>
    <g transform="translate(290 -80) rotate(14)"><rect x="-62" y="-34" width="124" height="68" rx="6" fill="${C.aqua}" stroke="${C.ink}" stroke-width="8"/><circle r="17" fill="${C.white}" stroke="${C.ink}" stroke-width="5"/></g>`,
};
export const svg = (vb, inner, cls = '') => `<svg class="${cls}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
const rays = (cx, cy, n, col) => Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n, b = a + Math.PI / n, r = 1500; return `<path d="M${cx} ${cy}L${R(cx + r * Math.cos(a))} ${R(cy + r * Math.sin(a))}L${R(cx + r * Math.cos(b))} ${R(cy + r * Math.sin(b))}Z" fill="${col}"/>`; }).join('');

// ---------- the five cards + certificate ----------
export const MOODS = {
  sweet: { bg: C.pink, ui: C.pink, head: C.yellow, paint: () => `${gul(540, 600, 385, '#e63c84', '#ee5596', C.yellow, 12)}` + at(526, 590, 1.06, art.note(), -5), edge: [C.yellow, C.red, C.sea, C.aqua, C.blue] },
  drama: { bg: C.red, ui: C.red, head: C.yellow, paint: () => rays(540, 590, 18, '#a80d1c') + at(540, 610, 1, art.eyes()), edge: [C.ink, C.yellow, C.orange, C.yellow, C.red] },
  mum: { bg: C.sea, ui: C.sea, head: C.yellow, paint: () => gul(540, 590, 385, '#0a9299', '#16a3a8', C.yellow, 14) + at(540, 600, .98, art.mum()), edge: [C.red, C.yellow, C.white, C.yellow, C.pink] },
  notice: { bg: C.blue, ui: C.blue, head: C.yellow, paint: () => rays(540, 600, 12, '#1d4db8') + at(540, 600, 1.02, art.pot()), edge: [C.yellow, C.green, C.red, C.white, C.red] },
  straight: { bg: C.green, ui: C.green, head: C.white, paint: () => spray(180, 640, 62, -20, C.red, C.orange) + spray(900, 640, 62, 20, C.red, C.orange) + at(530, 640, .98, art.chai()), edge: [C.white, C.red, C.green, C.yellow, C.orange] },
  cert: { bg: C.yellow, ui: C.orange, head: C.red, paint: () => rays(540, 600, 16, '#ffd84a') + spray(170, 800, 76, -18, C.pink, C.rose) + spray(910, 800, 76, 18, C.pink, C.rose) + at(540, 620, .95, art.note(true), 4), edge: [C.red, C.yellow, C.aqua, C.sea, C.white] },
};
const cache = {};
function cardArt(m) {
  return cache[m] ||= new Promise((ok, no) => {
    const M = MOODS[m], f = frame(1080, 1350, M.bg, ...M.edge), im = new Image();
    im.onload = () => ok(im); im.onerror = no;
    im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">${f.bg}${M.paint()}${f.edge}</svg>`);
  });
}
const HEADF = '400 100px Shrikhand', NAST = '"Noto Nastaliq Urdu"', BODYF = '"Baloo Bhaijaan 2"';
const fontsReady = Promise.all([document.fonts.load(HEADF), document.fonts.load(`700 60px ${NAST}`, 'ابج'), document.fonts.load(`800 60px ${BODYF}`), document.fonts.load(`800 60px ${BODYF}`, 'ابج')]);

// Shrink the text until it fits its box. Breaks very long words too.
function fit(g, text, font, max, min, w, h, lh) {
  for (let s = max; ; s -= 3) {
    g.font = font(s); const lines = []; let cur = '', cut = false;
    for (let word of text.split(/[ \n\t]+/)) {
      while (g.measureText(word).width > w && word.length > 1) { cut = true; let k = word.length - 1; while (k > 1 && g.measureText(word.slice(0, k)).width > w) k--; if (cur) { lines.push(cur); cur = ''; } lines.push(word.slice(0, k)); word = word.slice(k); }
      const t = cur ? cur + ' ' + word : word;
      if (g.measureText(t).width > w) { lines.push(cur); cur = word; } else cur = t;
    }
    if (cur) lines.push(cur);
    if (lines.length * s * lh <= h && (!cut || s < max * .55) || s <= min) return { s, lines: s <= min ? lines.slice(0, Math.max(1, Math.floor(h / (s * lh)))) : lines };
  }
}
function lettering(g, t, x, y, fill, depth) { // sign-painter letters with a thick side
  g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = C.ink; g.lineWidth = 16;
  for (let i = depth; i >= 0; i -= 2) g.strokeText(t, x + i * .5, y + i);
  g.fillStyle = fill; g.fillText(t, x, y);
}
// c: {mood, lang, h, b, amt, from, stamp, foot}
export async function drawCard(cv, c) {
  const job = cv._job = (cv._job || 0) + 1;
  const [im] = await Promise.all([cardArt(c.mood), fontsReady]);
  if (cv._job !== job) return;
  cv.width = 1080; cv.height = 1350;
  const g = cv.getContext('2d'), ur = c.lang === 'ur', M = MOODS[c.mood];
  g.drawImage(im, 0, 0); g.textAlign = 'center'; g.direction = ur ? 'rtl' : 'ltr';
  // headline
  const hf = s => ur ? `700 ${s}px ${NAST}` : `400 ${s}px Shrikhand`, hl = ur ? 1.75 : .98;
  const H = fit(g, c.h, hf, ur ? 108 : 176, 44, 850, ur ? 250 : 235, hl);
  const top = (ur ? 112 : 100) + ((ur ? 250 : 235) - H.lines.length * H.s * hl) / 2;
  g.textBaseline = 'alphabetic';
  H.lines.forEach((l, i) => lettering(g, l, 540, top + (i + (ur ? .62 : .8)) * H.s * hl, M.head, ur ? 8 : 16));
  // the amount, as a truck number plate
  const plateY = 848, amt = c.amt;
  g.direction = 'ltr'; g.font = '400 112px Shrikhand';
  const pf = ur ? (s => `700 ${s * .72}px ${NAST}`) : (s => `400 ${s}px Shrikhand`);
  let ps = 112; g.font = pf(ps); while (g.measureText(amt).width > 720) g.font = pf(ps -= 4);
  if (ur) g.direction = 'rtl';
  const pw = Math.max(430, g.measureText(amt).width + 130);
  g.save(); g.translate(540, plateY + 70); g.rotate(-.025);
  g.fillStyle = C.ink; g.beginPath(); g.roundRect(-pw / 2 - 8, -70, pw + 16, 160, 26); g.fill();
  g.fillStyle = c.mood === 'cert' ? C.red : C.yellow; g.beginPath(); g.roundRect(-pw / 2, -70, pw, 140, 20); g.fill();
  g.strokeStyle = c.mood === 'cert' ? C.yellow : C.ink; g.lineWidth = 5; g.beginPath(); g.roundRect(-pw / 2 + 12, -58, pw - 24, 116, 12); g.stroke();
  g.fillStyle = c.mood === 'cert' ? C.white : C.ink; [-1, 1].forEach(k => { g.beginPath(); g.arc(k * (pw / 2 - 36), 0, 9, 0, 7); g.fill(); });
  g.fillText(amt, 0, ur ? ps * .2 : ps * .33); g.restore();
  // the joke
  g.direction = ur ? 'rtl' : 'ltr';
  const bf = s => ur ? `700 ${s}px ${NAST}` : `800 ${s}px ${BODYF}`, bl = ur ? 1.95 : 1.06, bh = 196;
  const B = fit(g, c.b, bf, ur ? 46 : 64, 26, 850, bh, bl), bt = 1014 + (bh - B.lines.length * B.s * bl) / 2;
  g.fillStyle = c.mood === 'cert' ? C.ink : C.white;
  B.lines.forEach((l, i) => g.fillText(l, 540, bt + (i + (ur ? .62 : .78)) * B.s * bl));
  // who, and the app
  g.direction = ur ? 'rtl' : 'ltr'; g.fillStyle = c.mood === 'cert' ? C.ink : C.yellow;
  let fs = 34; g.font = `800 ${fs}px ${BODYF}`; while (g.measureText(c.foot).width > 800 && fs > 18) g.font = `800 ${--fs}px ${BODYF}`;
  g.fillText(c.foot, 540, 1250);
  if (c.stamp) { // keeps the notice clearly a joke
    g.save(); g.translate(822, 420); g.rotate(.2); g.fillStyle = C.white; g.strokeStyle = C.red; g.lineWidth = 9;
    g.beginPath(); g.roundRect(-160, -66, 320, 132, 18); g.fill(); g.stroke(); g.fillStyle = C.red;
    c.stamp.forEach((t, i) => { let s = 42; g.font = `800 ${s}px ${BODYF}`; while (g.measureText(t).width > 280) g.font = `800 ${--s}px ${BODYF}`; g.fillText(t, 0, -10 + i * 46); }); g.restore();
  }
}

export const COL = [[C.red, C.orange], [C.pink, C.rose], [C.blue, C.sky], [C.sea, C.aqua], [C.green, C.leaf], [C.orange, C.yellow]];
export const moodArt = { sweet: ['-400 -260 830 520', art.note()], drama: ['-460 -190 920 460', art.eyes()], mum: ['-340 -280 680 560', art.mum()], notice: ['-310 -240 620 470', art.pot()], straight: ['-280 -310 560 520', art.chai()] };

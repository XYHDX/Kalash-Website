// The Arabic letters: a square Kufic with round bends, the script that was woven into cloth. Drawn on a grid where a stroke is 110 wide.
import { S, H, F, J, line, ring, stop, above, below, rightOf, leftOf, move, tip } from './pen.mjs';

const Y = H, TALL = 760, TOOTH = 335, LOW = -150, DEEP = -240, TAIL = -130, EYE = 305, R = 92;  // middle of the base line; heights and depths of the middle of a stroke
const Q = 40 + S * .62, plain = { ...F, plain: true }, dot = (x, y) => line([[x - Q / 2, y], [x + Q / 2, y]], plain, plain, { w: Q, dot: true });
/** One, two or three dots. y: the edge they keep away from. */
const over = (n, x, y) => n === 1 ? [dot(x, y + 104)] : n === 2 ? [dot(x - 71, y + 104), dot(x + 71, y + 104)] : [dot(x - 71, y + 104), dot(x + 71, y + 104), dot(x, y + 246)], under = (n, x, y) => over(n, x, 0).map(d => ({ ...d, pts: d.pts.map(([a, b]) => [a, y - b]) }));
const base = to => line([[to, Y], [0, Y]], J, J), stub = (x, top = TOOTH) => line([[x, S], [x, top]], above(S), F), into = (x, to) => line([[to, Y], [x, Y]], J, rightOf(x));
const small = { n: 3, w: S * .49 }, hamza = (x, y) => move([line([[160, 157], [42, 157, 46], [42, S * .49]], F, above(S * .49), small), line([[172, S * .245], [0, S * .245]], F, F, small)], x - 86, y), madda = (x, y) => move([line([[0, 24], [62, 74, 44], [158, 24, 44], [220, 74]], F, F, { n: 3, w: S * .455 })], x - 110, y);

/* ---------- the bodies. x = 0 is where the next letter begins; build.mjs gives the others their room */
const tooth = { init: [line([[125, TOOTH], [125, Y, R], [0, Y]], F, J)], medi: [base(230), stub(115)] };
const boat = { isol: [line([[440, TOOTH], [440, Y, R], [0, Y, R], [0, TOOTH]])], fina: [line([[505, Y], [0, Y, R], [0, TOOTH]], J, F)] };
const bowl = (top = TOOTH, w = 330) => line([[w, top], [w, LOW, 130], [0, LOW, 130], [0, 235]]);
const jaw = line([[560, Y], [0, Y, 132], [0, DEEP, 132], [385, DEEP]], J, F), jawFree = to => line([[to, Y], [0, Y, 132], [0, DEEP, 132], [385, DEEP]]);
const eye = (x, y = EYE, w = 230, r = 113) => line([[x, S], [x, y, r], [x + w, y, r], [x + w, S]], above(S), above(S)), wedge = x => line([[x + 88, S], [x, 292, 62], [x + 326, 292, 62], [x + 238, S]], above(S), above(S));
const loop = (x, y = 245) => line([[x + H, y], [x + 345, y, 95], [x + 345, S]], rightOf(x + H), above(S));

const X3 = 178, bodies = {
  alef: { isol: [line([[0, 0], [0, TALL]])], fina: [line([[125, Y], [0, Y, R], [0, TALL]], J, F)] },
  alefLow: { isol: [line([[0, 0], [0, 560]])], fina: [line([[125, Y], [0, Y, R], [0, 560]], J, F)] },
  beh: { ...boat, ...tooth },
  noon: { isol: [bowl()], fina: [bowl(), into(330 + H, 450)], ...tooth },
  yeh: { isol: [line([[430, 300], [165, 300, 103], [165, 92, 103], [378, 92, 103], [378, -116, 103], [0, -116, 103], [0, 60]])], fina: [line([[520, Y], [360, Y, 86], [360, -125, 86], [0, -125, 103], [0, 60]], J, F)], ...tooth },
  hah: { isol: [line([[95, 352], [440, Y, 64], [0, Y, 132], [0, DEEP, 132], [395, DEEP]])], fina: [jaw, line([[130, 352], [430, S]], F, above(S))], init: [line([[62, 352], [410, Y, 64], [0, Y]], F, J)], medi: [base(480), line([[88, 352], [388, S]], F, above(S))] },
  dal: { isol: [line([[195, 400], [318, Y, 76], [0, Y]])], fina: [line([[410, Y], [0, Y]], J, F), line([[170, 405], [284, S]], F, above(S))] },
  reh: { isol: [line([[215, 290], [215, TAIL, 120], [0, TAIL]])], fina: [line([[335, Y], [215, Y, 91], [215, TAIL, 91], [0, TAIL]], J, F)] },
  seen: { isol: [bowl(), line([[330 + 2 * X3, TOOTH], [330 + 2 * X3, Y, R], [330 + H, Y]], F, rightOf(330 + H)), stub(330 + X3)], fina: [bowl(), into(330 + H, 330 + 2 * X3 + 100), stub(330 + X3), stub(330 + 2 * X3)], init: [line([[100 + 2 * X3, TOOTH], [100 + 2 * X3, Y, R], [0, Y]], F, J), stub(100), stub(100 + X3)], medi: [base(200 + 2 * X3), stub(100), stub(100 + X3), stub(100 + 2 * X3)] },
  sad: { isol: [bowl(370), line([[330 + H, Y], [675, Y, 95], [675, 245, 95], [330 + H, 245]], rightOf(330 + H), rightOf(330 + H))], fina: [bowl(370), into(330 + H, 780), loop(330)], init: [line([[0, Y], [445, Y, 95], [445, 245, 95], [100 + H, 245]], J, rightOf(100 + H)), stub(100, 370)], medi: [base(545), stub(100, 370), loop(100)] },
  tah: { isol: [line([[0, Y], [470, Y, 95], [470, 245, 95], [125 + H, 245]], F, rightOf(125 + H)), stub(125, TALL)], fina: [line([[575, Y], [0, Y]], J, F), stub(125, TALL), loop(125)], init: [line([[0, Y], [445, Y, 95], [445, 245, 95], [100 + H, 245]], J, rightOf(100 + H)), stub(100, TALL)], medi: [base(545), stub(100, TALL), loop(100)] },
  ain: { isol: [jawFree(390), line([[165, S], [165, 288, 92], [385, 288]], above(S), F)], fina: [jaw, wedge(125)], init: [line([[425, Y], [0, Y]], F, J), line([[125, S], [125, 288, 92], [385, 288]], above(S), F)], medi: [base(506), wedge(90)] },
  feh: { isol: [line([[0, TOOTH], [0, Y, R], [520, Y, 113], [520, EYE, 113], [290, EYE, 113], [290, S]], F, above(S))], fina: [line([[620, Y], [0, Y, R], [0, TOOTH]], J, F), eye(290)], init: [line([[0, Y], [330, Y, 113], [330, EYE, 113], [100, EYE, 113], [100, S]], J, above(S))], medi: [base(430), eye(100)] },
  qaf: { isol: [line([[0, 235], [0, LOW, 130], [350, LOW, 130], [350, EYE, 113], [120, EYE, 113], [120, Y, 113], [350 - H, Y]], F, leftOf(350 - H))], fina: [line([[0, 235], [0, LOW, 130], [350, LOW, 130], [350, EYE, 113], [120, EYE, 113], [120, Y, 113], [350 - H, Y]], F, leftOf(350 - H)), into(350 + H, 470)] },
  kaf: { isol: [line([[0, TOOTH], [0, Y, R], [520, Y, 100], [520, 295, 100], [175, 295, 64], [480, TALL]])], fina: [line([[625, Y], [0, Y, R], [0, TOOTH]], J, F), line([[520, S], [520, 295, 95], [175, 295, 64], [480, TALL]], above(S), F)], init: [line([[0, Y], [405, Y, 100], [405, 295, 100], [58, 295, 64], [363, TALL]], J, F)], medi: [base(505), line([[405, S], [405, 295, 95], [58, 295, 64], [363, TALL]], above(S), F)] },
  lam: { isol: [bowl(TALL)], fina: [bowl(TALL), into(330 + H, 450)], init: [line([[125, TALL], [125, Y, R], [0, Y]], F, J)], medi: [base(230), stub(115, TALL)] },
  meem: { isol: [line([[0, -290], [0, 255, 98], [215, 255, 98], [215, Y, 98], [H, Y]], F, rightOf(H))], fina: [line([[0, -290], [0, 255, 98], [215, 255, 98], [215, S]], F, above(S)), into(H, 320)], init: [line([[0, Y], [305, Y, 98], [305, 255, 98], [98, 255, 98], [98, S]], J, above(S))], medi: [base(405), eye(98, 255, 208, 98)] },
  heh: { isol: [ring([[0, Y, 122], [250, Y, 122], [250, EYE, 122], [0, EYE, 122]])], fina: [line([[335, Y], [0, Y, 113], [0, EYE, 113], [230, EYE, 113], [230, S]], J, above(S))], init: [line([[0, Y], [450, Y, 135], [450, 345, 135], [100, 345, 135], [100, S]], J, above(S)), line([[275, S], [275, 345 - H]], above(S), below(345 - H), { n: 3, w: S * .6 })], medi: [base(430), eye(100, 290, 230, 113), line([[100, 0], [100, -180, 113], [330, -180, 113], [330, 0]], below(0), below(0))] },
  waw: { isol: [line([[0, TAIL], [300, TAIL, 120], [300, EYE, 113], [70, EYE, 113], [70, Y, 113], [300 - H, Y]], F, leftOf(300 - H))], fina: [line([[0, TAIL], [300, TAIL, 120], [300, EYE, 113], [70, EYE, 113], [70, Y, 113], [300 - H, Y]], F, leftOf(300 - H)), into(300 + H, 415)] }
};
bodies.qaf.init = bodies.feh.init; bodies.qaf.medi = bodies.feh.medi;
/* lam and alef: one ribbon that crosses itself, over and under */
const knot = (top, w = 372) => {
  const k = top => w * (TALL - top) / (TALL - Y), n = [(TALL - Y), -w], l = Math.hypot(...n), u = n.map(v => v / l), c = [w / 2, (TALL + Y) / 2], right = stop([c[0] + u[0] * H, c[1] + u[1] * H], u), left = stop([c[0] - u[0] * H, c[1] - u[1] * H], [-u[0], -u[1]]), slope = w / (TALL - Y);
  return { isol: [line([[w, TALL], [0, Y, 80], [w, Y, 80], c], F, right), line([c, [k(top), top]], left, F)], fina: [line([[w + 130, Y], [0, Y, 80], [w, TALL]], J, F), line([[k(top), top], c], F, left), line([c, [w - slope * H, S]], right, above(S))] };
};
bodies.lamalef = knot(TALL); bodies.lamalefLow = knot(590);

/* ---------- the letters: code, name, body, then what is set above (a) or below (b), measured from the middle of the body */
const mid = { beh: { isol: 220, fina: 220, init: 118, medi: 115 }, noon: { isol: 165, fina: 165, init: 118, medi: 115 }, yeh: { isol: 185, fina: 170, init: 118, medi: 115 }, hah: { isol: 215, fina: 215, init: 215, medi: 240 }, dal: { isol: 200, fina: 178 }, reh: { isol: 215, fina: 215 }, seen: { isol: 508, fina: 508, init: 278, medi: 278 }, sad: { isol: 535, fina: 535, init: 305, medi: 305 }, tah: { isol: 335, fina: 335, init: 312, medi: 312 }, ain: { isol: 270, fina: 288, init: 250, medi: 253 }, feh: { isol: 405, fina: 405, init: 215, medi: 215 }, qaf: { isol: 235, fina: 235, init: 215, medi: 215 }, heh: { isol: 125, fina: 115 }, waw: { isol: 185, fina: 185 }, alefLow: { isol: 0, fina: 0 }, alef: { isol: 0, fina: 0 }, kaf: { isol: 350, fina: 350, init: 230, medi: 230 } };
const top = { beh: TOOTH, noon: TOOTH, yeh: TOOTH, hah: 390, dal: 420, reh: 290, seen: TOOTH, sad: 300, tah: 300, ain: 343, feh: 360, qaf: 360, heh: 360, waw: 360 };
const L = [];  // { code, name, form, strokes }
const add = (code, name, body, forms, extra = () => []) => { for (const f of forms.split(' ')) L.push({ code: f === 'isol' ? code : 0, name, form: f, strokes: [...bodies[body][f], ...extra(f, mid[body]?.[f], body)] }); };
const four = 'isol fina init medi', two = 'isol fina', up = n => (f, x, b) => over(n, x, f === 'fina' && b === 'reh' ? S : b === 'noon' && f.length && /isol|fina/.test(f) ? 160 : /beh/.test(b) && /isol|fina/.test(f) ? 175 : top[b]), down = n => (f, x) => under(n, x, 0);
add(0x627, 'alef', 'alef', two); add(0x623, 'alefHamza', 'alefLow', two, (f, x) => hamza(x, 610)); add(0x625, 'alefHamzaLow', 'alef', two, (f, x) => hamza(x, -234)); add(0x622, 'alefMadda', 'alefLow', two, (f, x) => madda(x, 640));
add(0x628, 'beh', 'beh', four, down(1)); add(0x62a, 'teh', 'beh', four, up(2)); add(0x62b, 'theh', 'beh', four, up(3)); add(0x67e, 'peh', 'beh', four, (f, x) => [dot(x - 71, -104), dot(x + 71, -104), dot(x, -246)]);
add(0x62c, 'jeem', 'hah', four, (f, x) => /isol|fina/.test(f) ? [dot(230, (Y + DEEP) / 2)] : under(1, x, 0)); add(0x686, 'tcheh', 'hah', four, (f, x) => /isol|fina/.test(f) ? [dot(170, -92), dot(312, -92)] : [dot(x - 71, -104), dot(x + 71, -104), dot(x, -246)]); add(0x62d, 'hah', 'hah', four); add(0x62e, 'khah', 'hah', four, up(1));
add(0x62f, 'dal', 'dal', two); add(0x630, 'thal', 'dal', two, up(1)); add(0x631, 'reh', 'reh', two); add(0x632, 'zain', 'reh', two, up(1)); add(0x698, 'jeh', 'reh', two, up(3));
add(0x633, 'seen', 'seen', four); add(0x634, 'sheen', 'seen', four, up(3)); add(0x635, 'sad', 'sad', four); add(0x636, 'dad', 'sad', four, up(1)); add(0x637, 'tah', 'tah', four); add(0x638, 'zah', 'tah', four, up(1)); add(0x639, 'ain', 'ain', four); add(0x63a, 'ghain', 'ain', four, up(1));
add(0x641, 'feh', 'feh', four, up(1)); add(0x6a4, 'veh', 'feh', four, up(3)); add(0x642, 'qaf', 'qaf', four, up(2)); add(0x643, 'kaf', 'kaf', four); add(0x6a9, 'keheh', 'kaf', four); add(0x6af, 'gaf', 'kaf', four, (f, x) => [line([[x - 120, 560], [x + 40, 800]], F, F, { n: 3, w: S * .55 })]); add(0x644, 'lam', 'lam', four); add(0x645, 'meem', 'meem', four);
add(0x646, 'noon', 'noon', four, up(1)); add(0x647, 'heh', 'heh', four); add(0x629, 'tehMarbuta', 'heh', two, up(2)); add(0x648, 'waw', 'waw', two); add(0x624, 'wawHamza', 'waw', two, (f, x) => hamza(x, 410));
const bottom = f => f === 'isol' ? -171 : f === 'fina' ? -180 : 0; add(0x649, 'alefMaksura', 'yeh', four); add(0x64a, 'yeh', 'yeh', four, (f, x) => under(2, x, bottom(f))); add(0x6cc, 'farsiYeh', 'yeh', four, (f, x) => /isol|fina/.test(f) ? [] : under(2, x, 0)); add(0x626, 'yehHamza', 'yeh', four, (f, x) => hamza(f === 'isol' ? 290 : x, f === 'fina' ? 160 : f === 'isol' ? 405 : 385));
const lig = (name, body, extra) => add(0, name, body, two, extra); lig('lamAlef', 'lamalef'); lig('lamAlefHamza', 'lamalefLow', () => hamza(88, 640)); lig('lamAlefHamzaLow', 'lamalef', () => hamza(186, -234)); lig('lamAlefMadda', 'lamalefLow', () => madda(92, 672));
L.push({ code: 0x621, name: 'hamza', form: 'isol', strokes: [line([[290, 290], [60, 290, 80], [60, S * .9]], F, above(S * .9), { w: S * .9 }), line([[320, S * .45], [0, S * .45]], F, F, { w: S * .9 })] });
L.push({ code: 0x640, name: 'kashida', form: 'isol', strokes: [base(200)] });
export const letters = L;

/* signs over and under the letters: small strokes of two threads. They have no width; build.mjs finds their place */
const thin = { n: 2, w: S * .37 }, fatha = (x = 0, y = 0) => line([[x, y], [x + 130, y + 52]], F, F, thin), damma = (x = 0, y = 0) => line([[x, y], [x + 78, y, 34], [x + 78, y + 128, 32], [x + 8, y + 128, 32], [x + 8, y + 66, 32], [x + 58, y + 66]], F, leftOf(x + 58), thin);
export const marks = [
  { code: 0x64e, name: 'fatha', up: true, strokes: [fatha()] }, { code: 0x650, name: 'kasra', up: false, strokes: [fatha()] }, { code: 0x64f, name: 'damma', up: true, strokes: [damma()] }, { code: 0x652, name: 'sukun', up: true, strokes: [ring([[0, 20, 38], [80, 20, 38], [80, 100, 38], [0, 100, 38]], thin)] },
  { code: 0x651, name: 'shadda', up: true, strokes: [line([[0, 110], [0, 20, 32], [150, 20, 32], [150, 110]], F, F, thin), line([[75, 40], [75, 110]], above(40), F, thin)] },
  { code: 0x64b, name: 'fathatan', up: true, strokes: [fatha(), fatha(0, 78)] }, { code: 0x64d, name: 'kasratan', up: false, strokes: [fatha(), fatha(0, 78)] }, { code: 0x64c, name: 'dammatan', up: true, strokes: [damma(), damma(140, 0)] },
  { code: 0x670, name: 'alefAbove', up: true, strokes: [line([[0, 0], [0, 170]], F, F, thin)] }, { code: 0x653, name: 'maddaAbove', up: true, strokes: madda(110, 0) }, { code: 0x654, name: 'hamzaAbove', up: true, strokes: hamza(86, 0) }, { code: 0x655, name: 'hamzaBelow', up: false, strokes: hamza(86, 0) }
];
const comma = [line([[0, 0], [0, 108, 62], [74, 206]])];
export const signs = [
  { code: 0x60c, name: 'arabicComma', strokes: comma }, { code: 0x61b, name: 'arabicSemicolon', strokes: [...move(comma, 0, 160), dot(0, 54)] },
  { code: 0x61f, name: 'arabicQuestion', strokes: [line([[285, 500], [285, 645, 130], [0, 645, 130], [0, 380, 120], [150, 380, 92], [150, 210]]), dot(150, 54)] },
  { code: 0x66a, name: 'arabicPercent', strokes: [line([[0, 0], [330, 700]], F, F, { n: 3, w: S * .6 }), dot(40, 600), dot(290, 100)] }, { code: 0x66b, name: 'arabicDecimal', strokes: [line([[0, -90], [60, 90]])] }, { code: 0x66c, name: 'arabicThousands', strokes: [line([[0, 560], [60, 740]])] },
  { code: 0x660, name: 'ar0', strokes: [dot(0, 330)] }, { code: 0x661, name: 'ar1', strokes: [line([[0, 0], [0, 700]])] }, { code: 0x662, name: 'ar2', strokes: [line([[0, 0], [0, 645, 92], [280, 645, 92], [280, 500]])] }, { code: 0x663, name: 'ar3', strokes: [line([[0, 0], [0, 645, 92], [340, 645, 92], [340, 480]]), line([[170, 480], [170, 645 - H]], F, below(645 - H))] },
  { code: 0x664, name: 'ar4', strokes: [line([[280, 645], [0, 645, 100], [0, 365, 100], [260, 365]]), line([[0, 365 - H], [0, H, 100], [280, H]], below(365 - H), F)] }, { code: 0x665, name: 'ar5', strokes: [ring([[0, 120, 130], [290, 120, 130], [290, 580, 130], [0, 580, 130]])] },
  { code: 0x666, name: 'ar6', strokes: [line([[0, 645], [280, 645, 92], [280, 0]])] }, { code: 0x667, name: 'ar7', strokes: [line([[0, 700], tip(340, 700, 0), [340, 700]])] }, { code: 0x668, name: 'ar8', strokes: [line([[0, 0], tip(340, 0, 700, 62, -1), [340, 0]])] }, { code: 0x669, name: 'ar9', strokes: [line([[285, 0], [285, 645, 130], [0, 645, 130], [0, 340, 130], [285 - H, 340]], F, leftOf(285 - H))] }
];
export const square = dot;

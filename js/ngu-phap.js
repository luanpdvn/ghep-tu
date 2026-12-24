// Bảng công thức ngữ pháp và cách nhận ra công thức của các câu ví dụ trong bộ từ.
// Phần nhận dạng chỉ dành cho câu ngắn trong du-lieu/tu-1.js đến tu-4.js, không dùng cho câu bất kỳ.
import boCongThuc from '../du-lieu/cong-thuc.js';

export function docCongThuc(vanBan) {
  const ds = [];
  for (const dong of vanBan.split('\n')) {
    const s = dong.trim();
    if (!s) continue;
    if (s[0] === '#') {
      const [nhom, ten] = s.slice(1).split('|').map(x => x.trim());
      ds.push({ nhom, ten, dong: [], ghi: [] });
    } else if ('*?!'.includes(s[0])) ds.at(-1).ghi.push({ loai: s[0], chu: s.slice(1).trim() });
    else {
      const [nhan, congThuc, vd, dich] = s.split('|').map(x => x.trim());
      ds.at(-1).dong.push({ nhan, congThuc, vd, dich });
    }
  }
  return ds;
}
export const CONG_THUC = docCongThuc(boCongThuc);
export const NHOM_CONG_THUC = [...new Set(CONG_THUC.map(c => c.nhom))];
export const timCongThuc = ten => CONG_THUC.find(c => c.ten === ten);

const T = {
  htd: 'Hiện tại đơn: việc thường làm', do: "Don't, doesn't, do, does", httd: 'Thì hiện tại tiếp diễn',
  was: 'Quá khứ với was, were', qkd: 'Quá khứ đơn', did: "Didn't và câu hỏi với did", will: 'Tương lai với will và going to',
  be: 'I am, you are, he is', beHoi: 'Câu phủ định và câu hỏi với be', there: 'There is, there are', can: "Can, can't",
  yc: 'Câu yêu cầu và lời mời', like: 'Like, want, need', ss: 'So sánh hơn và hơn nhất', must: 'Must, have to, should',
  noi: 'And, but, or, so, because', bd: 'Câu bị động', ingTo: 'Động từ thêm ing hay to',
};
const bo = s => new Set(s.split(' '));
const QK_BQT = bo('came got hit lost bit broke cut caught had ate drank bought took wrote found went won brought quit ran threw stole saw gave fell sat met heard forgot said slept left made hurt felt');
const NGOI_BA = bo('cooks works has tells likes runs wears hurts helps eats sleeps needs lives grows opens starts takes rises sets gives rides smells speaks studies teaches leads costs makes loves feels fears walks plays earns reads drives paints changes looks');
const GOC = bo('love live hurt like have work need visit eat buy want grow drink rent sit play wear go study learn read take lose get fly cross climb ran run sleep make see hear feel hope hate think know remember understand agree believe promise sell decide change build wake walk save spend watch listen shop come call meet read rest use cook smoke look write exercise arrive bloom clean');
const RA_LENH = bo('wash close open raise call take drink eat pass add boil cut put turn look bring use keep write give send ask sign print show wait stop reduce go meet walk protect plant pick check forget live stay come sit stand run listen speak tell finish start try share choose explain describe compare push pull carry hold throw catch follow join save visit leave create click press watch change download search copy install update kick enjoy say draw practice water do have help see feed study wear lend');
const HOI = bo('what where when why how who which');

// Câu -> { ten, dong } với dong là dòng công thức đúng dạng câu; trả về null nếu chỉ là câu nói cố định.
export function phanTich(cau) {
  const s = cau.toLowerCase().replace(/\bi'm\b/g, 'i am').replace(/\b(it|he|she|that|what)'s\b/g, '$1 is').replace(/'ll\b/g, ' will').replace(/'d like\b/g, ' would like');
  const w = s.replace(/^hello, /, '').replace(/[^a-z' -]/g, '').split(/\s+/).filter(Boolean), co = x => w.includes(x);
  const hoi = cau.endsWith('?'), wh = HOI.has(w[0]), kq = (ma, i = null) => ({ ten: T[ma], dong: i });

  if (w[0] === "let's") return kq('yc', 2);
  if (/would you like/.test(s)) return kq('yc', 3);
  if (/would like/.test(s)) return kq('like');
  if (/^(please |be careful, )?don't /.test(s)) return kq('yc', 1);
  if (/^although/.test(s)) return kq('noi', 4);
  if (/ because /.test(s)) return kq('noi', 3);
  if (/, so /.test(s)) return kq('noi', 2);
  if (/ but /.test(s)) return kq('noi', 1);
  if (/\bis there\b|\bare there\b/.test(s)) return kq('there', 3);
  if (/\bthere (is|are)\b/.test(s) && w[0] === 'there') return kq('there', co('is') ? 0 : 1);
  if (co('will')) return kq('will', hoi ? 2 : 0);
  if (co('must')) return kq('must', 0);
  if (co("can't")) return kq('can', 1);
  if (co('can')) return kq('can', hoi ? 2 : 0);
  if (hoi) {
    if (co('did')) return kq('did', wh ? 2 : 1);
    if (co('do') || co('does')) return kq('do', wh ? 3 : 2);
    if (co('is') || co('are') || co('am')) return kq('beHoi', wh ? 2 : 1);
    return w.some(x => QK_BQT.has(x) || x.endsWith('ed')) ? kq('qkd', 0) : null;
  }
  if (co("doesn't")) return kq('do', 1);
  if (co("don't")) return kq('do', 0);
  if (/\b(refused|promise|promised) to\b/.test(s)) return kq('ingTo', 1);
  if (/\b(want|wants|need) to\b/.test(s)) return kq('like', 1);
  if (/\bhate waiting\b/.test(s)) return kq('like', 0);
  if (/\bare not allowed\b/.test(s)) return kq('bd', 0);
  if (/\b(am|is|are) (still )?(?!interesting|fishing)[a-z]+ing\b/.test(s)) return kq('httd', 0);
  if (/\b(is|are) the (best|biggest)\b/.test(s)) return kq('ss', 2);
  if (/^(please )?be /.test(s)) return kq('yc', 0);
  if (/\b(am|is|are) (not|against not)\b/.test(s)) return kq('beHoi', 0);
  if (RA_LENH.has(w[0] === 'please' ? w[1] : w[0]) && !NGOI_BA.has(w[1]) && !['is', 'are'].includes(w[1])) return kq('yc', 0);
  if (co('am')) return kq('be', 0);
  if (co('is')) return kq('be', 1);
  if (co('are')) return kq('be', 2);
  if (co('was') || co('were')) return kq('was', 0);
  if (w.slice(1).some(x => QK_BQT.has(x))) return kq('qkd', 1);
  if (w.slice(1).some(x => /[a-z]{2,}ed$/.test(x) && !['need', 'bed', 'red', 'seed', 'hundred'].includes(x))) return kq('qkd', 0);
  if (w.slice(1).some(x => NGOI_BA.has(x))) return kq('htd', 1);
  if (w[0] !== 'nice' && (/^i do \w/.test(s) || w.slice(1).some(x => GOC.has(x)))) return kq('htd', 0);
  return null;
}
// Một câu giải thích ngắn: tên công thức và công thức của dạng câu đó.
export function giaiCau(cau) {
  const p = phanTich(cau);
  if (!p) return null;
  const c = timCongThuc(p.ten), d = p.dong === null ? null : c.dong[p.dong];
  return { ten: p.ten, congThuc: d && d.congThuc, nhan: d && d.nhan };
}

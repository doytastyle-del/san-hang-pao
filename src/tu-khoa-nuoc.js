// Quét Thư viện quảng cáo ở nhiều nước: danh sách nước và từ khóa của từng nước.
//
// Từ khóa tiếng Việt không tìm ra bài ở Mông Cổ hay Kazakhstan, nên mỗi nước có bộ từ khóa riêng bằng tiếng nước đó.
// Lần đầu bật một nước, Claude Code của anh (gói Claude) dịch từ khóa của các ngách đang bật sang các từ người bán
// nước đó hay viết trong quảng cáo. Anh sửa được ở Cài đặt; đã sửa tay thì máy không dịch đè lên nữa.
//
// du-lieu/tu-khoa-nuoc.json: { [mã nước]: { chu: "…", nguon: "<dấu của bộ từ khóa Việt lúc dịch>", sua: true|false } }
// "chu": mỗi dòng một từ khóa, dòng "# Tên ngách" mở một ngách (bài tìm ra bằng từ khóa dưới nó thuộc ngách đó).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { THU_MUC } from './tien-ich.js';
import { docNgach } from './ngach.js';
import { timClaude, hoiClaudeChu } from './claude-sua-video.js';

/** Nước quét được. ngonNgu: tiếng người bán nước đó viết quảng cáo (để Claude dịch từ khóa) */
export const NUOC = {
  VN: { ten: 'Việt Nam', co: '🇻🇳', ngonNgu: 'Vietnamese' },
  MN: { ten: 'Mông Cổ', co: '🇲🇳', ngonNgu: 'Mongolian (Cyrillic script)' },
  KZ: { ten: 'Kazakhstan', co: '🇰🇿', ngonNgu: 'Russian, plus the Kazakh words sellers there also use' },
  KG: { ten: 'Kyrgyzstan', co: '🇰🇬', ngonNgu: 'Russian, plus the Kyrgyz words sellers there also use' },
  UZ: { ten: 'Uzbekistan', co: '🇺🇿', ngonNgu: 'Uzbek (Latin script) and Russian, both as sellers there write them' },
  TJ: { ten: 'Tajikistan', co: '🇹🇯', ngonNgu: 'Russian, plus the Tajik words sellers there also use' },
  BY: { ten: 'Belarus', co: '🇧🇾', ngonNgu: 'Russian' },
  UA: { ten: 'Ukraina', co: '🇺🇦', ngonNgu: 'Ukrainian' },
  AM: { ten: 'Armenia', co: '🇦🇲', ngonNgu: 'Armenian and Russian, both as sellers there write them' },
  GE: { ten: 'Gruzia', co: '🇬🇪', ngonNgu: 'Georgian' },
  AZ: { ten: 'Azerbaijan', co: '🇦🇿', ngonNgu: 'Azerbaijani (Latin script)' },
  MD: { ten: 'Moldova', co: '🇲🇩', ngonNgu: 'Romanian and Russian, both as sellers there write them' },
  RU: { ten: 'Nga', co: '🇷🇺', ngonNgu: 'Russian' },
};
export const MA_NUOC = Object.keys(NUOC);

const FILE = path.join(THU_MUC.duLieu, 'tu-khoa-nuoc.json');

function docFile() {
  try {
    const d = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    return d && typeof d === 'object' ? d : {};
  } catch {
    return {};
  }
}
function ghiFile(d) {
  const tam = FILE + '.partial';
  fs.writeFileSync(tam, JSON.stringify(d, null, 1) + '\n');
  fs.renameSync(tam, FILE);
}

// Ngách đang bật và từ khóa tiếng Việt của chúng: nguồn để dịch
function nguonViet() {
  const d = docNgach();
  const ngach = d.ngach.filter((n) => n.bat && n.tuKhoa.length).map((n) => ({ ma: n.ma, ten: n.ten, tuKhoa: n.tuKhoa }));
  const dau = createHash('sha1').update(JSON.stringify(ngach.map((n) => [n.ma, n.tuKhoa]))).digest('hex').slice(0, 12);
  return { ngach, dau };
}

/** Đọc chữ từ khóa của một nước: [{ tk, ngach }] (ngach: mã ngách hoặc '') */
export function tachTuKhoaNuoc(chu) {
  const tenMa = Object.fromEntries(docNgach().ngach.map((n) => [n.ten.trim().toLowerCase(), n.ma]));
  const ra = [];
  const daCo = new Set();
  let ngach = '';
  for (const dong of String(chu || '').split('\n')) {
    const t = dong.trim();
    if (!t) continue;
    if (t.startsWith('#')) {
      ngach = tenMa[t.replace(/^#+/, '').trim().toLowerCase()] || '';
      continue;
    }
    const k = t.toLowerCase();
    if (daCo.has(k) || t.length > 120) continue;
    daCo.add(k);
    ra.push({ tk: t, ngach });
  }
  return ra.slice(0, 300);
}

/** { [mã nước]: { chu, sua } } của mọi nước đã có từ khóa (để trang Cài đặt hiện) */
export function docTuKhoaCacNuoc() {
  const d = docFile();
  return Object.fromEntries(Object.entries(d).filter(([ma]) => NUOC[ma]).map(([ma, v]) => [ma, { chu: v.chu || '', sua: !!v.sua }]));
}

/** Anh sửa tay từ khóa một nước. chu rỗng = xóa, lần quét sau Claude dịch lại */
export function luuTuKhoaNuoc(ma, chu) {
  if (!NUOC[ma] || ma === 'VN') throw new Error('Nước không hợp lệ');
  const d = docFile();
  const t = String(chu || '').replace(/\r\n?/g, '\n').trim();
  if (t.length > 30_000) throw new Error('Danh sách từ khóa quá dài');
  if (!t) delete d[ma];
  else d[ma] = { ...(d[ma] || {}), chu: t + '\n', sua: true };
  ghiFile(d);
}

/** Từ khóa để quét một nước: [{ tk, ngach }]. Việt Nam dùng từ khóa của Trung tâm săn (dsViet). */
export function tuKhoaNuoc(ma, dsViet) {
  if (ma === 'VN') return dsViet.map((tk) => ({ tk, ngach: '' }));
  return tachTuKhoaNuoc(docFile()[ma]?.chu);
}

/** { [mã nước]: { [từ khóa thường]: mã ngách } } để chấm điểm biết bài nước ngoài thuộc ngách nào */
export function ngachTheoTuKhoa() {
  const ra = {};
  for (const [ma, v] of Object.entries(docFile())) {
    const m = {};
    for (const x of tachTuKhoaNuoc(v.chu)) if (x.ngach) m[x.tk.toLowerCase()] = x.ngach;
    ra[ma] = m;
  }
  return ra;
}

const LOI_DAN = `You write Facebook Ad Library search keywords for a product-sourcing tool.
The user sells cash-on-delivery products to buyers in one country. Given Vietnamese keywords grouped by product niche,
write the search terms that sellers IN THAT COUNTRY actually put in their Facebook ads for the same kinds of products,
in the language(s) named. Not word-for-word translations: short, common product words and selling phrases a local
shop would write (2-4 words each), correct spelling. For a Vietnamese legal phrase or slogan, give local selling phrases
for that niche instead. 5 to 8 terms per niche: the most common, broadest ones that find the most shop ads; no duplicates, no hashtags, no brand names, no emoji.
Answer with JSON only, no prose: {"<niche code>": ["term", ...], ...} using exactly the niche codes given.`;

/** Dịch từ khóa cho một nước bằng Claude. Trả chu (định dạng file) */
async function dichMotNuoc(ma, nguon, claude) {
  const n = NUOC[ma];
  const noiDung = JSON.stringify({
    country: `${n.ten} (${ma})`,
    language: n.ngonNgu,
    niches: Object.fromEntries(nguon.ngach.map((x) => [x.ma, { name_vi: x.ten, keywords_vi: x.tuKhoa.slice(0, 60) }])),
  });
  const tra = await hoiClaudeChu({
    claude,
    loiDan: LOI_DAN,
    noiDung,
    moHinh: 'opus', // từ khóa phải đúng chữ người bán nước đó viết: Opus, không để Haiku
    hanMs: 300_000,
    thuMucLam: path.join(THU_MUC.duLieu, 'claude'),
  });
  const m = String(tra || '').match(/\{[\s\S]*\}/);
  if (!m) throw new Error('Claude không trả danh sách từ khóa');
  const j = JSON.parse(m[0]);
  const dong = [];
  for (const x of nguon.ngach) {
    const ds = Array.isArray(j[x.ma]) ? j[x.ma].map((t) => String(t).replace(/\s+/g, ' ').trim()).filter((t) => t && t.length <= 80) : [];
    if (!ds.length) continue;
    dong.push(`# ${x.ten}`, ...[...new Set(ds)].slice(0, 10), '');
  }
  if (!dong.length) throw new Error('Claude trả danh sách rỗng');
  return dong.join('\n');
}

/**
 * Bảo đảm các nước cần quét có từ khóa: nước chưa có, hoặc ngách tiếng Việt đã đổi mà anh chưa sửa tay, thì Claude dịch.
 * Dịch không được (không có Claude, hết lượt...) thì nước đó giữ bộ cũ, hoặc bỏ qua nếu chưa có. Trả { [ma]: lỗi } của nước hỏng.
 */
export async function damBaoTuKhoaNuoc(dsMa, ghiLog = () => {}) {
  const nuoc = dsMa.filter((ma) => ma !== 'VN' && NUOC[ma]);
  const nguon = nguonViet();
  const d = docFile();
  const can = nuoc.filter((ma) => !d[ma]?.chu || (!d[ma].sua && d[ma].nguon !== nguon.dau));
  const loi = {};
  if (!can.length) return loi;
  if (!nguon.ngach.length) {
    for (const ma of can) loi[ma] = 'chưa bật ngách nào có từ khóa';
    return loi;
  }
  const claude = await timClaude();
  if (!claude) {
    for (const ma of can) loi[ma] = 'không tìm thấy Claude Code để dịch từ khóa';
    return loi;
  }
  for (const ma of can) {
    ghiLog(`Claude dịch từ khóa cho ${NUOC[ma].ten}…`);
    try {
      const chu = await dichMotNuoc(ma, nguon, claude);
      const moi = docFile();
      moi[ma] = { chu, nguon: nguon.dau, sua: false };
      ghiFile(moi);
      ghiLog(`  ${NUOC[ma].ten}: ${tachTuKhoaNuoc(chu).length} từ khóa`);
    } catch (e) {
      loi[ma] = e.message;
      ghiLog(`  ${NUOC[ma].ten}: không dịch được từ khóa (${e.message})`);
    }
  }
  return loi;
}

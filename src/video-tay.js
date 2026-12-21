// Video nhập tay: anh dán link video Facebook (reel, video, watch, fb.watch, link chia sẻ, link Thư viện quảng cáo),
// máy đọc thông tin video bằng yt-dlp (không cần đăng nhập, không cần mở PAO) rồi tải video về ket-qua/video-tay/.
// Danh sách nằm trong du-lieu/video-tay.json; ảnh bìa ở ket-qua/anh-tay/. Mỗi lần tải một video, các video sau xếp hàng.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { THU_MUC } from './tien-ich.js';
import { moNguCanh, paoDangMo } from './trinh-duyet-pao.js';
import { trangThaiDangNhap } from './dang-nhap.js';

export const THU_MUC_VIDEO_TAY = path.join(THU_MUC.ketQua, 'video-tay');
export const THU_MUC_ANH_TAY = path.join(THU_MUC.ketQua, 'anh-tay');
const FILE_DS = path.join(THU_MUC.duLieu, 'video-tay.json');
const MA = /^\d{5,25}$/;
const TOI_DA_MUC = 1000;
const TOI_DA_LINK_MOT_LAN = 20;
const DAI_TOI_DA = 60 * 60; // giây: video dài hơn thì không tải
const DAI_GIAM_CHAT = 10 * 60; // dài hơn 10 phút thì tải 720p cho nhẹ
const MA_HINH_GIU = new Set(['h264', 'hevc']); // mã hình PAO và trang phát tốt; mã khác (AV1, VP9) chuyển sang H.264
const HAN_QUET_MS = 60_000;
const HAN_TAI_MS = 20 * 60_000;

for (const d of [THU_MUC_VIDEO_TAY, THU_MUC_ANH_TAY]) fs.mkdirSync(d, { recursive: true });

export const fileVideoTay = (id) => path.join(THU_MUC_VIDEO_TAY, `${id}.mp4`);
const fileAnhTay = (id) => path.join(THU_MUC_ANH_TAY, `${id}.jpg`);

// yt-dlp và ffmpeg của Homebrew: máy chủ có thể được PAO mở nên PATH không có /opt/homebrew/bin
function timLenh(ten) {
  for (const d of ['/opt/homebrew/bin', '/usr/local/bin', ...String(process.env.PATH || '').split(':')]) {
    const f = d && path.join(d, ten);
    if (f && fs.existsSync(f)) return f;
  }
  return null;
}
const moiTruong = () => ({ ...process.env, PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || '/usr/bin:/bin'}` });

const chuoi = (v, max) => String(v ?? '').normalize('NFC').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
const so = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : null);

// ---------- Danh sách ----------
let ds = docDs();
function docDs() {
  try {
    const d = JSON.parse(fs.readFileSync(FILE_DS, 'utf8'));
    return Array.isArray(d) ? d.filter((m) => m && MA.test(String(m.id))) : [];
  } catch {
    return [];
  }
}
function ghiDs() {
  const tam = FILE_DS + '.tam';
  fs.writeFileSync(tam, JSON.stringify(ds, null, 1) + '\n');
  fs.renameSync(tam, FILE_DS);
}
const timMuc = (id) => ds.find((m) => m.id === id) || null;

// Gửi cho trang: thẻ đang đọc link + video, mới dán trên đầu, cùng một lần dán thì theo thứ tự link
export function dsVideoTay() {
  const tat = [...dangDoc.values()].map((x) => ({ ...x })).concat(ds.map((m) => ({ ...m, coFile: m.trangThai === 'xong' && fs.existsSync(fileVideoTay(m.id)) })));
  return tat.sort((a, b) => (b.themLuc || 0) - (a.themLuc || 0) || (a.thuTu || 0) - (b.thuTu || 0));
}

// ---------- Link ----------
const MIEN_FB = /(^|\.)(facebook\.com|fb\.com|fb\.watch)$/i;
// Lấy các link Facebook trong chữ anh dán (một hay nhiều link, cách nhau bằng dấu cách hoặc xuống dòng)
export function tachLinkFacebook(chu) {
  const ra = [];
  // Ô nhập một dòng bỏ dấu xuống dòng nên nhiều link dán vào có thể dính liền nhau: tách trước mỗi "http(s)://"
  const tach = String(chu || '').replace(/(?=https?:\/\/)/gi, ' ');
  for (const tho of tach.match(/(?:https?:\/\/)?(?:[\w-]+\.)*(?:facebook\.com|fb\.com|fb\.watch)\/[^\s"'<>]*/gi) || []) {
    let u;
    try {
      u = new URL(/^https?:\/\//i.test(tho) ? tho : 'https://' + tho);
    } catch {
      continue;
    }
    if (!MIEN_FB.test(u.hostname)) continue;
    u.protocol = 'https:';
    u.hash = '';
    // Bỏ tham số theo dõi, giữ tham số chỉ ra video (v, id, story_fbid, fbid)
    for (const k of [...u.searchParams.keys()]) if (!['v', 'id', 'story_fbid', 'fbid'].includes(k)) u.searchParams.delete(k);
    const link = u.toString();
    if (!ra.includes(link)) ra.push(link);
  }
  return ra.slice(0, TOI_DA_LINK_MOT_LAN);
}

// ---------- Chạy yt-dlp ----------
function chayYtDlp(doiSo, { han, moiDong, khiChay } = {}) {
  const lenh = timLenh('yt-dlp');
  if (!lenh) return Promise.reject(new Error('Máy này chưa có yt-dlp (cài bằng: brew install yt-dlp)'));
  return new Promise((ok, hong) => {
    const con = spawn(lenh, doiSo, { env: moiTruong(), stdio: ['ignore', 'pipe', 'pipe'] });
    let ra = '';
    let loi = '';
    let du = '';
    const hen = setTimeout(() => con.kill('SIGKILL'), han || HAN_QUET_MS);
    con.stdout.on('data', (b) => {
      if (!moiDong) {
        if (ra.length < 30_000_000) ra += b;
        return;
      }
      du += b;
      let i;
      while ((i = du.indexOf('\n')) >= 0) {
        moiDong(du.slice(0, i));
        du = du.slice(i + 1);
      }
    });
    con.stderr.on('data', (b) => {
      if (loi.length < 20_000) loi += b;
    });
    con.on('error', (e) => {
      clearTimeout(hen);
      hong(e);
    });
    con.on('close', (ma, tinHieu) => {
      clearTimeout(hen);
      if (ma === 0) return ok(ra);
      const e = new Error(loiDeHieu(loi, tinHieu));
      // Video chỉ người đã đăng nhập xem được (giới hạn độ tuổi, riêng tư): thử lại bằng nick Facebook
      e.canNick = CAN_NICK.test(loi);
      e.thuNick = e.canNick || /Cannot parse data/i.test(loi);
      hong(e);
    });
    khiChay?.(con);
  });
}

const CAN_NICK = /age-restricted|requires authentication|login|log in|logged-in|--cookies|checkpoint/i;

// Lỗi yt-dlp -> câu dễ hiểu
function loiDeHieu(loi, tinHieu) {
  if (tinHieu === 'SIGKILL') return 'Facebook trả lời quá lâu, thử lại sau';
  const s = String(loi);
  if (/age-restricted/i.test(s)) return 'Video này Facebook giới hạn độ tuổi, cần nick Facebook đã đăng nhập mới tải được';
  if (/login|log in|logged-in|cookies|checkpoint/i.test(s)) return 'Video này cần đăng nhập Facebook mới xem được (video riêng tư hoặc trong nhóm kín)';
  if (/Unsupported URL|is not a valid URL/i.test(s)) return 'Link này không phải link video Facebook';
  if (/No video formats|no video|Cannot parse data|Unable to extract/i.test(s)) return 'Không tìm thấy video trong link này (bài không có video, hoặc video đã bị xóa)';
  if (/HTTP Error 404|not found|content isn.t available|This content isn't available/i.test(s)) return 'Video không còn trên Facebook (đã bị xóa hoặc ẩn)';
  if (/timed out|Connection|Network|getaddrinfo|resolve/i.test(s)) return 'Mạng có vấn đề, không gọi được Facebook';
  const dong = s.split('\n').map((x) => x.replace(/^ERROR:\s*(\[[^\]]+\]\s*)?/, '').trim()).filter((x) => x && !/^WARNING/.test(x)).pop();
  return dong ? `Không đọc được video: ${dong.slice(0, 200)}` : 'Không đọc được video từ link này';
}

// ---------- Nick Facebook ----------
// Video giới hạn độ tuổi hoặc riêng tư: lấy phiên của nick Facebook đã đăng nhập trong Săn hàng (hồ sơ "facebook"
// trong trình duyệt PAO), ghi ra file tạm chỉ máy này đọc được cho yt-dlp, dùng xong xóa ngay.
function loiNick(lyDo) {
  const dau = 'Video này Facebook chỉ cho người đã đăng nhập xem (giới hạn độ tuổi hoặc riêng tư).';
  return new Error(
    lyDo === 'mo-pao'
      ? `${dau} Mở PAO rồi thêm lại để máy dùng nick Facebook đã đăng nhập.`
      : `${dau} Đăng nhập nick Facebook ở Cài đặt › Tài khoản rồi thêm lại.`,
  );
}
async function fileCookieFacebook() {
  if (!trangThaiDangNhap().facebook?.daDangNhap) throw loiNick('dang-nhap');
  if (!(await paoDangMo())) throw loiNick('mo-pao');
  const nc = await moNguCanh({ hoSo: 'facebook', an: true });
  let ds;
  try {
    ds = await nc.cookies();
  } finally {
    await nc.close().catch(() => {});
  }
  ds = ds.filter((c) => /(^|\.)(facebook\.com|fbcdn\.net)$/i.test(String(c.domain || '').replace(/^\./, '')));
  if (!ds.some((c) => c.name === 'c_user' && c.value)) throw loiNick('dang-nhap');
  const dong = ['# Netscape HTTP Cookie File'];
  for (const c of ds) {
    const mien = String(c.domain);
    const ten = String(c.name || '');
    const gt = String(c.value ?? '');
    if (!ten || /[\t\r\n]/.test(mien + ten + gt)) continue;
    const het = Number(c.expires) > 0 ? Math.floor(c.expires) : 0;
    dong.push([(c.httpOnly ? '#HttpOnly_' : '') + mien, mien.startsWith('.') ? 'TRUE' : 'FALSE', c.path || '/', c.secure ? 'TRUE' : 'FALSE', het, ten, gt].join('\t'));
  }
  const f = path.join(THU_MUC.duLieu, `.cookie-fb-${crypto.randomBytes(6).toString('hex')}.txt`);
  fs.writeFileSync(f, dong.join('\n') + '\n', { mode: 0o600 });
  return f;
}
// Chạy yt-dlp với phiên nick Facebook, xóa file phiên khi xong
async function voiNick(doiSo, tuyChon) {
  const ck = await fileCookieFacebook();
  try {
    return await chayYtDlp(['--cookies', ck, ...doiSo], tuyChon);
  } finally {
    fs.rmSync(ck, { force: true });
  }
}

// Thông tin một link (yt-dlp -J). Bài có nhiều video thì lấy video đầu. Trả { d, canNick }.
async function quetLink(link) {
  const doiSo = ['-J', '--no-warnings', '--no-playlist', '--socket-timeout', '20', link];
  let ra;
  let canNick = false;
  try {
    ra = await chayYtDlp(doiSo);
  } catch (e) {
    if (!e.thuNick) throw e;
    try {
      ra = await voiNick(doiSo);
      canNick = true;
    } catch (e2) {
      // e2 của yt-dlp (đã thử bằng nick) hoặc của bước lấy nick (chưa đăng nhập, PAO chưa mở).
      // Chưa có nick mà lỗi gốc không chắc do cần đăng nhập: báo lỗi gốc.
      const daThuNick = e2.thuNick !== undefined;
      throw daThuNick || e.canNick ? e2 : e;
    }
  }
  let d;
  try {
    d = JSON.parse(ra);
  } catch {
    throw new Error('yt-dlp trả dữ liệu lạ, thử lại sau');
  }
  const laDs = Array.isArray(d.entries);
  if (laDs) d = { ...d.entries.find((e) => e && (e.formats || e.url)), ...{ playlistTitle: d.title } };
  const id = String(d?.id || '');
  if (!MA.test(id)) throw new Error('Không tìm thấy video trong link này');
  return { d, canNick, info: laDs ? JSON.stringify(d) : ra };
}

// Số kiểu Facebook trong tiêu đề: "23K", "1.2M", "6,5 N"
function soFb(chu) {
  const k = /^([\d.,]+)\s*([KMBN]|Tr)?$/i.exec(String(chu).trim());
  if (!k) return null;
  const nhan = { k: 1e3, n: 1e3, m: 1e6, tr: 1e6, b: 1e9 }[String(k[2] || '').toLowerCase()] || 1;
  const so = nhan > 1 ? Number(k[1].replace(',', '.')) : Number(k[1].replace(/[.,]/g, ''));
  return Number.isFinite(so) ? Math.round(so * nhan) : null;
}

// Tiêu đề yt-dlp của reel có dạng "23K views · 86 reactions | caption | Tên page": tách số ra, bỏ tên page
function tachTieuDe(d) {
  let phan = chuoi(d.title, 1000).split(' | ').map((x) => x.trim()).filter(Boolean);
  let luotXem = null;
  let luotThich = null;
  phan = phan.filter((x) => {
    const xem = /^([\d.,]+\s*[KMBN]?)\s+(views|lượt xem)\b/i.exec(x);
    const thich = /([\d.,]+\s*[KMBN]?)\s+(reactions|cảm xúc)\b/i.exec(x);
    if (!xem && !thich) return true;
    if (xem) luotXem = soFb(xem[1]);
    if (thich) luotThich = soFb(thich[1]);
    return false;
  });
  const page = chuoi(d.uploader, 300);
  if (phan.length > 1 && phan[phan.length - 1] === page) phan.pop();
  return { tieuDe: phan.join(' | '), luotXem, luotThich };
}

// Tên thẻ: tiêu đề của Facebook, hoặc dòng đầu caption khi tiêu đề chỉ là "VIDEO by …"
function tenTu(d, tieuDe) {
  const moTa = chuoi(d.description, 5000);
  const page = chuoi(d.uploader || d.channel, 200);
  const chung = !tieuDe || /^facebook$/i.test(tieuDe) || /^(video|reel|reels|livestream|watch)\b.*\bby\b/i.test(tieuDe) || tieuDe === page;
  if (!chung) return chuoi(tieuDe, 300);
  const dau = moTa.split('\n').map((x) => x.trim()).find(Boolean);
  if (dau) return chuoi(dau, 200);
  if (page) return `Video của ${page}`;
  return chuoi(/^facebook$/i.test(tieuDe) ? '' : tieuDe, 200) || 'Video Facebook';
}

function mucTu(d, link) {
  const id = String(d.id);
  const ts = so(d.timestamp);
  const td = tachTieuDe(d);
  const lon = (a, b) => (a == null ? b : b == null ? a : Math.max(a, b));
  return {
    id,
    link,
    ten: tenTu(d, td.tieuDe),
    moTa: chuoi(d.description, 5000),
    page: chuoi(d.uploader || d.channel, 200),
    linkPage: /^https:\/\/(www\.)?facebook\.com\//.test(String(d.uploader_url || '')) ? String(d.uploader_url) : '',
    thoiLuong: so(d.duration),
    luotXem: lon(so(d.view_count), td.luotXem),
    luotThich: lon(so(d.like_count), td.luotThich),
    binhLuan: so(d.comment_count),
    chiaSe: so(d.repost_count),
    dangLuc: ts ? ts * 1000 : null,
    rong: so(d.width),
    cao: so(d.height),
    anh: '',
    themLuc: Date.now(),
    trangThai: 'cho',
    tienDo: 0,
    loi: '',
  };
}

// Ảnh bìa: link fbcdn sống vài ngày nên lưu luôn về máy
async function luuAnh(id, url) {
  try {
    const u = new URL(String(url || ''));
    if (u.protocol !== 'https:' || !/(\.fbcdn\.net|\.facebook\.com)$/.test(u.hostname)) return '';
    const r = await fetch(u, { signal: AbortSignal.timeout(30_000) });
    if (!r.ok || !String(r.headers.get('content-type') || '').startsWith('image/')) return '';
    const b = Buffer.from(await r.arrayBuffer());
    if (b.length > 8 * 1024 * 1024) return '';
    fs.writeFileSync(fileAnhTay(id), b);
    return `anh-tay/${id}.jpg`;
  } catch {
    return '';
  }
}

// ---------- Thêm link ----------
// Dán link là trả lời ngay: mỗi link có một thẻ "Đang đọc link" (chỉ trong bộ nhớ), máy đọc tối đa 4 link cùng lúc.
// Đọc xong, thẻ thành video thật (đúng chỗ theo thứ tự đã dán) và bắt đầu tải; lỗi thì thẻ ghi lý do, có Thử lại.
const DOC_CUNG_LUC = 4;
const TAI_CUNG_LUC = 2;
export const MA_DOC = /^doc-[0-9a-f]{8}$/;
const dangDoc = new Map(); // mã tạm -> { id, link, trangThai: 'dang-doc' | 'loi-doc', loi, themLuc, thuTu }
const infoTam = new Map(); // id -> { json, luc }: thông tin yt-dlp vừa đọc, lúc tải khỏi mở lại trang Facebook
const INFO_SONG_MS = 30 * 60_000; // link tải trong thông tin này sống vài giờ; để chắc chỉ dùng trong 30 phút

// Hàng đợi chạy tối đa n việc cùng lúc; trả Promise xong khi việc xong (lỗi cũng coi là xong)
function taoHang(n) {
  let dang = 0;
  const cho = [];
  const tiep = () => {
    while (dang < n && cho.length) {
      dang++;
      const { viec, xong } = cho.shift();
      Promise.resolve()
        .then(viec)
        .catch(() => {})
        .finally(() => {
          dang--;
          xong();
          tiep();
        });
    }
  };
  return (viec) => new Promise((xong) => {
    cho.push({ viec, xong });
    tiep();
  });
}
const hangDoc = taoHang(DOC_CUNG_LUC);
const hangTai = taoHang(TAI_CUNG_LUC);

// Trả { soLink: số link bắt đầu đọc }
export function themLinkTay(chu) {
  const links = tachLinkFacebook(chu);
  if (!links.length) throw new Error('Không thấy link Facebook nào. Dán link video, reel hoặc link Thư viện quảng cáo');
  const luc = Date.now();
  let soLink = 0, soTrung = 0, soDangDoc = 0;
  const dua = [];
  links.forEach((link, thuTu) => {
    // Link đã có trong danh sách: khỏi đọc lại, đưa thẻ lên chỗ vừa dán (đang lỗi thì tải lại)
    const co = ds.find((x) => x.link === link);
    if (co) {
      soTrung++;
      dua.push([co, thuTu]);
      return;
    }
    if ([...dangDoc.values()].some((x) => x.link === link && x.trangThai === 'dang-doc')) {
      soDangDoc++;
      return;
    }
    const tam = { id: `doc-${crypto.randomBytes(4).toString('hex')}`, link, trangThai: 'dang-doc', loi: '', themLuc: luc, thuTu };
    dangDoc.set(tam.id, tam);
    soLink++;
    hangDoc(() => docMot(tam));
  });
  for (const [co, thuTu] of dua) {
    ds.splice(ds.indexOf(co), 1);
    Object.assign(co, { themLuc: luc, thuTu });
    chen(co);
    if (co.trangThai === 'loi') datTai(co);
  }
  if (dua.length) ghiDs();
  // Cùng video mà link khác dạng (link chia sẻ, fb.watch…) thì sau khi đọc mới biết: docMot gộp vào thẻ cũ
  return { soLink, soTrung, soDangDoc };
}

// Chèn theo lúc dán (mới trên đầu), cùng một lần dán thì theo thứ tự link
function chen(m) {
  const i = ds.findIndex((x) => (x.themLuc || 0) < m.themLuc || ((x.themLuc || 0) === m.themLuc && (x.thuTu || 0) > (m.thuTu || 0)));
  ds.splice(i < 0 ? ds.length : i, 0, m);
}

async function docMot(tam) {
  try {
    const { d, canNick, info } = await quetLink(tam.link);
    if (!dangDoc.has(tam.id)) return; // anh đã xóa thẻ trong lúc đọc
    const id = String(d.id);
    const co = timMuc(id);
    if (co) {
      // Video đã có: đưa lên chỗ vừa dán cho anh thấy; đang lỗi thì tải lại
      dangDoc.delete(tam.id);
      ds.splice(ds.indexOf(co), 1);
      Object.assign(co, { themLuc: tam.themLuc, thuTu: tam.thuTu });
      chen(co);
      ghiDs();
      if (co.trangThai === 'loi') datTai(co);
      return;
    }
    if (so(d.duration) && d.duration > DAI_TOI_DA) throw new Error(`Video dài ${Math.round(d.duration / 60)} phút, quá 60 phút nên không tải`);
    const m = mucTu(d, tam.link);
    Object.assign(m, { themLuc: tam.themLuc, thuTu: tam.thuTu });
    if (canNick) m.canNick = true;
    m.anh = await luuAnh(id, d.thumbnail);
    if (!dangDoc.has(tam.id) || timMuc(id)) return dangDoc.delete(tam.id);
    dangDoc.delete(tam.id);
    if (info) infoTam.set(id, { json: info, luc: Date.now() });
    chen(m);
    if (ds.length > TOI_DA_MUC) for (const cu of ds.splice(TOI_DA_MUC)) xoaFile(cu.id);
    ghiDs();
    datTai(m);
  } catch (e) {
    if (dangDoc.has(tam.id)) Object.assign(tam, { trangThai: 'loi-doc', loi: e.message });
  }
}

// ---------- Tải video (tối đa 2 video cùng lúc) ----------
const choTai = new Map(); // id -> Promise<file>
const conDangTai = new Map(); // id -> tiến trình yt-dlp/ffmpeg đang chạy, để xóa thì dừng luôn
function datTai(m) {
  if (choTai.has(m.id)) return choTai.get(m.id);
  m.trangThai = 'cho';
  m.tienDo = 0;
  m.loi = '';
  ghiDs();
  const p = hangTai(() => taiMot(m.id)).then(() => {
    const x = timMuc(m.id);
    if (x?.trangThai === 'xong' && fs.existsSync(fileVideoTay(m.id))) return fileVideoTay(m.id);
    throw new Error(x?.loi || 'Video đã bị xóa khỏi danh sách');
  });
  p.catch(() => {});
  choTai.set(m.id, p);
  p.finally(() => choTai.delete(m.id)).catch(() => {});
  return p;
}

async function taiMot(id) {
  const m = timMuc(id);
  if (!m) return;
  const dich = fileVideoTay(id);
  if (fs.existsSync(dich)) {
    await boSungTuFile(m, dich);
    Object.assign(m, { trangThai: 'xong', tienDo: 100, loi: '', kichThuoc: fs.statSync(dich).size });
    return ghiDs();
  }
  m.trangThai = 'dang-tai';
  m.tienDo = 0;
  ghiDs();
  const tam = path.join(THU_MUC_VIDEO_TAY, `.tam-${id}`);
  fs.rmSync(tam, { recursive: true, force: true });
  fs.mkdirSync(tam, { recursive: true });
  const ffmpeg = timLenh('ffmpeg');
  const net = m.thoiLuong && m.thoiLuong > DAI_GIAM_CHAT ? 720 : 1080;
  // Có ffmpeg: bản nét nhất tới 1080p (ưu tiên H.264) ghép với tiếng. Không có: bản HD có sẵn tiếng của Facebook.
  const chon = ffmpeg ? 'bv*+ba/hd/sd/b' : 'hd/sd/b[ext=mp4]/b';
  const doiSo = [
    '--no-warnings', '--no-playlist', '--socket-timeout', '30', '--newline', '--no-mtime',
    '-f', chon, ...(ffmpeg ? ['-S', `res:${net},vcodec:h264`] : []), '--merge-output-format', 'mp4', '--max-filesize', '500M',
    '--progress-template', 'download:TIEN-DO %(progress.downloaded_bytes)s %(progress.total_bytes)s %(progress.total_bytes_estimate)s',
    '-o', path.join(tam, 'v.%(ext)s'),
  ];
  if (ffmpeg) doiSo.push('--ffmpeg-location', ffmpeg);
  // Thông tin vừa đọc lúc dán link: tải thẳng, khỏi mở lại trang Facebook (nhanh hơn ~1,5 giây).
  // File nằm trong du-lieu, chỉ máy này đọc được (thông tin của video phải dùng nick có cookie), xong là xóa.
  const info = infoTam.get(id);
  infoTam.delete(id);
  const fileInfo = info && Date.now() - info.luc < INFO_SONG_MS ? path.join(THU_MUC.duLieu, `.info-tay-${id}.json`) : null;
  if (fileInfo) fs.writeFileSync(fileInfo, info.json, { mode: 0o600 });
  let phan = 0; // tải hình rồi tải tiếng: hình 0–90%, tiếng 90–100%
  let truoc = 0;
  let ghiLuc = 0;
  const chay = (nguonTai) => (m.canNick ? voiNick : chayYtDlp)([...doiSo, ...nguonTai], {
    han: HAN_TAI_MS,
    khiChay: (con) => conDangTai.set(id, con),
    moiDong: (dong) => {
      const k = /^TIEN-DO (\d+) (\S+) (\S+)/.exec(dong.trim());
      if (!k) return;
      const da = Number(k[1]);
      const tong = Number(k[2]) || Number(k[3]) || 0;
      if (da < truoc) phan = 1;
      truoc = da;
      if (!tong) return;
      const pt = Math.min(1, da / tong);
      m.tienDo = Math.round(phan ? 90 + pt * 10 : pt * (chon.startsWith('bv') ? 90 : 100));
      if (Date.now() - ghiLuc > 1500) {
        ghiLuc = Date.now();
        ghiDs();
      }
    },
  });
  try {
    try {
      await chay(fileInfo ? ['--load-info-json', fileInfo] : [m.link]);
    } catch (e) {
      // Link tải trong thông tin cũ đã hết hạn: đọc lại trang rồi tải
      if (!fileInfo || !timMuc(id)) throw e;
      for (const x of fs.readdirSync(tam)) fs.rmSync(path.join(tam, x), { recursive: true, force: true });
      phan = 0;
      truoc = 0;
      await chay([m.link]);
    }
    const f = fs.readdirSync(tam).find((x) => /^v\.(mp4|mov|m4v|webm|mkv)$/.test(x));
    if (!f) throw new Error('Video lớn quá 500 MB nên không tải');
    if (!timMuc(id)) return; // đã bị xóa trong lúc tải
    let vao = path.join(tam, f);
    const hinh = ffmpeg ? await thongTinHinh(vao) : null;
    if (hinh && !MA_HINH_GIU.has(hinh.ma)) {
      Object.assign(m, { trangThai: 'chuyen-ma', tienDo: 100 });
      ghiDs();
      const ra = path.join(tam, 'h264.mp4');
      await chuyenH264(ffmpeg, vao, ra, hinh, (con) => conDangTai.set(id, con));
      vao = ra;
    }
    if (!timMuc(id)) return;
    fs.renameSync(vao, dich);
    await boSungTuFile(m, dich);
    Object.assign(m, { trangThai: 'xong', tienDo: 100, loi: '', kichThuoc: fs.statSync(dich).size });
  } catch (e) {
    Object.assign(m, { trangThai: 'loi', loi: e.message });
  } finally {
    conDangTai.delete(id);
    if (fileInfo) fs.rmSync(fileInfo, { force: true });
    fs.rmSync(tam, { recursive: true, force: true });
    if (timMuc(id)) ghiDs();
  }
}

// Chạy một lệnh, đợi xong. Trả stdout.
function chayLenh(lenh, doiSo, han, khiChay) {
  return new Promise((ok, hong) => {
    const con = spawn(lenh, doiSo, { env: moiTruong(), stdio: ['ignore', 'pipe', 'pipe'] });
    let ra = '';
    let loi = '';
    const hen = setTimeout(() => con.kill('SIGKILL'), han);
    con.stdout.on('data', (b) => {
      if (ra.length < 1_000_000) ra += b;
    });
    con.stderr.on('data', (b) => {
      if (loi.length < 20_000) loi += b;
    });
    con.on('error', (e) => {
      clearTimeout(hen);
      hong(e);
    });
    con.on('close', (ma) => {
      clearTimeout(hen);
      if (ma === 0) ok(ra);
      else hong(new Error(String(loi).trim().split('\n').pop() || `${path.basename(lenh)} dừng với mã ${ma}`));
    });
    khiChay?.(con);
  });
}

// Mã hình và tốc độ bit của file video (ffprobe đi kèm ffmpeg)
async function thongTinHinh(file) {
  const ffprobe = timLenh('ffprobe');
  if (!ffprobe) return null;
  try {
    const d = JSON.parse(
      await chayLenh(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,bit_rate,height,width:format=bit_rate,duration', '-of', 'json', file], 30_000),
    );
    const h = d.streams?.[0];
    return h
      ? {
          ma: String(h.codec_name || ''),
          bit: Number(h.bit_rate) || Number(d.format?.bit_rate) || 0,
          rong: Number(h.width) || null,
          cao: Number(h.height) || null,
          giay: Number(d.format?.duration) || null,
        }
      : null;
  } catch {
    return null;
  }
}

// Facebook trả thiếu (video phải dùng nick thường không có ảnh bìa, thời lượng): lấy từ chính file đã tải.
// Kích thước lấy theo file thật. Không có ảnh bìa thì cắt một khung hình ở giây thứ 1.
async function boSungTuFile(m, file) {
  const tt = await thongTinHinh(file);
  if (tt) {
    if (!m.thoiLuong && tt.giay) m.thoiLuong = Math.round(tt.giay * 10) / 10;
    if (tt.rong && tt.cao) Object.assign(m, { rong: tt.rong, cao: tt.cao });
  }
  const ffmpeg = timLenh('ffmpeg');
  if (m.anh || !ffmpeg) return;
  const giay = tt?.giay && tt.giay < 2 ? '0' : '1';
  try {
    await chayLenh(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', giay, '-i', file, '-frames:v', '1', '-vf', 'scale=540:-2', '-q:v', '3', fileAnhTay(m.id)], 60_000);
    m.anh = `anh-tay/${m.id}.jpg`;
  } catch {}
}

// AV1/VP9 -> H.264 bằng bộ mã hóa phần cứng của Mac (vài giây cho một reel), hỏng thì dùng libx264. Tiếng giữ nguyên.
async function chuyenH264(ffmpeg, vao, ra, hinh, khiChay) {
  const bit = Math.min(12_000_000, Math.max(4_000_000, Math.round((hinh.bit || 0) * 1.6)));
  const chung = ['-hide_banner', '-loglevel', 'error', '-y', '-i', vao, '-map', '0:v:0', '-map', '0:a:0?'];
  const sau = ['-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', ra];
  try {
    await chayLenh(ffmpeg, [...chung, '-c:v', 'h264_videotoolbox', '-b:v', String(bit), '-maxrate', String(Math.round(bit * 1.5)), '-bufsize', String(bit * 2), '-profile:v', 'high', ...sau], HAN_TAI_MS, khiChay);
  } catch {
    await chayLenh(ffmpeg, [...chung, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', ...sau], HAN_TAI_MS, khiChay);
  }
}

// File video của một mục (Duyệt video, Làm video): chưa tải xong thì đợi
export async function damBaoVideoTay(id) {
  const m = timMuc(id);
  if (!m) throw Object.assign(new Error('Video này không có trong mục Video nhập tay'), { ma: 404 });
  if (fs.existsSync(fileVideoTay(id))) return fileVideoTay(id);
  return choTai.get(id) || datTai(m);
}

export function taiLaiTay(id) {
  const tam = dangDoc.get(id);
  if (tam) {
    if (tam.trangThai === 'loi-doc') {
      Object.assign(tam, { trangThai: 'dang-doc', loi: '' });
      hangDoc(() => docMot(tam));
    }
    return tam;
  }
  const m = timMuc(id);
  if (!m) return null;
  if (!choTai.has(id)) datTai(m);
  return m;
}

function xoaFile(id) {
  fs.rmSync(fileVideoTay(id), { force: true });
  fs.rmSync(fileAnhTay(id), { force: true });
}
export function xoaTay(id) {
  if (dangDoc.has(id)) return dangDoc.delete(id);
  const i = ds.findIndex((m) => m.id === id);
  if (i < 0) return false;
  ds.splice(i, 1);
  ghiDs();
  conDangTai.get(id)?.kill('SIGKILL');
  infoTam.delete(id);
  xoaFile(id);
  return true;
}

// Mở máy chủ lại: video đang tải dở thì tải tiếp
for (const m of ds) if (m.trangThai === 'cho' || m.trangThai === 'dang-tai' || m.trangThai === 'chuyen-ma') datTai(m);

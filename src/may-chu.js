// Máy chủ nhỏ để xem và điều khiển máy săn qua trình duyệt (mặc định chỉ máy này mở được).
//   node src/may-chu.js            mở ở http://127.0.0.1:3200
//   node src/may-chu.js --lan      mở cho điện thoại cùng mạng Wi-Fi (in ra link để mở trên điện thoại)
//   PORT=3300 node src/may-chu.js  đổi cổng
//
// Việc máy chủ làm thêm ngoài phát trang và ảnh:
//   - Đánh dấu test: lưu vào du-lieu/danh-dau.json để máy tính và điện thoại thấy cùng một danh sách
//     (đánh dấu bài nào thì tải luôn video bài đó về máy vì link video Facebook chỉ sống vài giờ tới vài ngày).
//   - Quét: bấm Quét / Dừng cho từng máy săn (Facebook, Douyin), xem tiến độ (đọc từ nhật ký của máy săn đó).
//   - Cài đặt: sửa cau-hinh.json và tu-khoa.txt ngay trên trang.
//   - Video: phát video ads, lưu về ket-qua/video/ (Facebook), ket-qua/video-douyin/ (Douyin).
//   - Làm video: tạo dự án PAO có sẵn video trên timeline trong ~/Desktop/PAO rồi mở trong PAO
//     (SAN_HANG_KHONG_MO_PAO=1 node src/may-chu.js: chỉ tạo dự án, không mở PAO, để thử).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { spawn, execFile, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { Readable, pipeline } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import { GOC, THU_MUC, docCauHinh, docTuKhoa, hanVideo, FILE_TU_KHOA_DOUYIN, docTuKhoaDouyin } from './tien-ich.js';
import { docNgach, ghiNgach, xuatNgachChoTrang, NGACH_CO_SAN, FILE_NGACH_TRANG } from './ngach.js';
import { taoTuDong } from './tu-dong.js';
import { NEN as NEN_DANG_NHAP, trangThaiDangNhap, moDangNhap, kiemTraDangNhap, dangXuat, dongCuaSo, nenDangBan } from './dang-nhap.js';
import { FILE_CSDL_DOUYIN } from './csdl-douyin.js';
import { FILE_DU_LIEU_DOUYIN, fileVideoDouyin, taiVideoDouyin, linkVideoDouyinHopLe } from './bao-cao-douyin.js';
import { linkPhatDouyin } from './quet-douyin.js';
import { paoDangMo } from './trinh-duyet-pao.js';
import { timClaude, suaVideo, vietCaption, ghiChatDuAn, voiceTuDuAn, dichLoiVoice, MO_HINH } from './claude-sua-video.js';
import { NUOC, MA_NUOC, docTuKhoaCacNuoc, luuTuKhoaNuoc, damBaoTuKhoaNuoc } from './tu-khoa-nuoc.js';
import { dsVideoTay, themLinkTay, taiLaiTay, xoaTay, damBaoVideoTay, fileVideoTay, MA_DOC } from './video-tay.js';

const PORT = Number(process.env.PORT) || 3200;
const MO_LAN = process.argv.includes('--lan');
const HOST = MO_LAN ? '0.0.0.0' : '127.0.0.1';

const FILE_DANH_DAU = path.join(THU_MUC.duLieu, 'danh-dau.json');
const FILE_LOI_NEN = path.join(THU_MUC.duLieu, 'quet-nen.log');
const FILE_CSDL = path.join(THU_MUC.duLieu, 'san-hang.db');
const FILE_CAU_HINH = path.join(GOC, 'cau-hinh.json');
const FILE_TU_KHOA = path.join(GOC, 'tu-khoa.txt');
const FILE_BAO_CAO = path.join(THU_MUC.ketQua, 'danh-sach-bai-win.html');
const THU_MUC_VIDEO = path.join(THU_MUC.ketQua, 'video');
const VIDEO_TOI_DA = 300 * 1024 * 1024;

// Các máy săn độc lập: khóa, nhật ký, chương trình, file kết quả riêng
const MAY = {
  fb: {
    ten: 'Thư viện QC',
    khoa: path.join(THU_MUC.duLieu, '.dang-chay'),
    log: path.join(THU_MUC.duLieu, 'nhat-ky.log'),
    chay: path.join(GOC, 'src', 'chay.js'),
    nhanLenh: /src\/chay\.js(\s|$)/,
    ketQua: FILE_BAO_CAO,
  },
  douyin: {
    ten: 'Douyin',
    khoa: path.join(THU_MUC.duLieu, '.dang-chay-douyin'),
    log: path.join(THU_MUC.duLieu, 'nhat-ky-douyin.log'),
    chay: path.join(GOC, 'src', 'chay-douyin.js'),
    nhanLenh: /src\/chay-douyin\.js(\s|$)/,
    ketQua: FILE_DU_LIEU_DOUYIN,
  },
};

const LOAI = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const IP_LAN = MO_LAN
  ? Object.values(os.networkInterfaces())
      .flat()
      .filter((n) => n && n.family === 'IPv4' && !n.internal)
      .map((n) => n.address)
  : [];
// Chỉ trả lời khi trình duyệt gọi đúng địa chỉ của máy chủ này (chặn trang web lạ đổi tên miền để đọc trộm)
const HOST_HOP_LE = new Set(['127.0.0.1', 'localhost', ...IP_LAN].map((h) => `${h}:${PORT}`));
const MA_BAI = /^\d{5,25}$/;

// ---------- Tiện ích trả lời ----------

function traJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function docThan(req, gioiHan = 10_000) {
  return new Promise((ok, hong) => {
    let than = '';
    req.setEncoding('utf8');
    req.on('data', (c) => {
      than += c;
      if (than.length > gioiHan) {
        hong(new Error('Dữ liệu gửi lên quá lớn'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        ok(than ? JSON.parse(than) : {});
      } catch {
        hong(new Error('Dữ liệu gửi lên không đọc được'));
      }
    });
    req.on('error', hong);
  });
}

// Gửi file, hỗ trợ tua (Range) để video phát và tua được
function guiFile(req, res, file, { taiVe = null, luuDem = false } = {}) {
  const kich = fs.statSync(file).size;
  const dau = {
    'Content-Type': LOAI[path.extname(file)] || 'application/octet-stream',
    'Cache-Control': luuDem ? 'private, max-age=86400' : 'no-cache',
    'Accept-Ranges': 'bytes',
  };
  if (taiVe) dau['Content-Disposition'] = `attachment; filename="${taiVe}"`;
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (m && (m[1] || m[2])) {
    const tu = m[1] === '' ? Math.max(0, kich - Number(m[2])) : Number(m[1]);
    const den = m[1] !== '' && m[2] ? Math.min(Number(m[2]), kich - 1) : kich - 1;
    if (tu > den || tu >= kich) {
      res.writeHead(416, { 'Content-Range': `bytes */${kich}` });
      return res.end();
    }
    res.writeHead(206, { ...dau, 'Content-Range': `bytes ${tu}-${den}/${kich}`, 'Content-Length': den - tu + 1 });
    if (req.method === 'HEAD') return res.end();
    return fs.createReadStream(file, { start: tu, end: den }).pipe(res);
  }
  res.writeHead(200, { ...dau, 'Content-Length': kich });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

const moCsdlDoc = () => new DatabaseSync(FILE_CSDL, { readOnly: true });
const moCsdlDouyinDoc = () => new DatabaseSync(FILE_CSDL_DOUYIN, { readOnly: true });

// ---------- Đánh dấu test ----------

function docDanhDau() {
  try {
    return JSON.parse(fs.readFileSync(FILE_DANH_DAU, 'utf8'));
  } catch {
    return {};
  }
}

async function xuLyDanhDau(req, res) {
  if (req.method === 'GET') return traJson(res, 200, docDanhDau());
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận GET hoặc POST' });
  const yeuCau = await docThan(req);
  const id = String(yeuCau.id || '');
  if (!MA_BAI.test(id)) return traJson(res, 400, { loi: 'Mã bài không hợp lệ' });
  const ds = docDanhDau();
  if (yeuCau.bat) ds[id] = { luc: new Date().toISOString() };
  else delete ds[id];
  fs.writeFileSync(FILE_DANH_DAU, JSON.stringify(ds, null, 1));
  traJson(res, 200, ds);
  // Bài đã đánh dấu test thì giữ video lại, kẻo link hết hạn (Facebook vài ngày)
  if (yeuCau.bat) {
    try {
      const dy = timLinkVideoDouyin(id);
      if (dy) taiVideoDouyin(id, dy).catch(() => {});
      else {
        const v = timLinkVideo(id);
        if (v?.url) luuVideo(id, v.url).catch(() => {});
      }
    } catch {}
  }
}

// ---------- Video ----------

const fileVideo = (id) => path.join(THU_MUC_VIDEO, id + '.mp4');

// Tìm link video còn hạn của bài (hoặc của bài khác cùng nhóm nội dung)
function timLinkVideo(id) {
  let dong;
  const db = moCsdlDoc();
  try {
    dong = db
      .prepare(
        `SELECT video_url FROM quang_cao
         WHERE video_url IS NOT NULL AND video_url != ''
           AND (ad_id = ? OR nhom_key = (SELECT nhom_key FROM quang_cao WHERE ad_id = ?))
         ORDER BY (ad_id = ?) DESC, lan_cuoi_thay DESC LIMIT 20`
      )
      .all(id, id, id);
  } finally {
    db.close();
  }
  if (!dong.length) return null;
  const conHan = dong.find((d) => {
    const han = hanVideo(d.video_url);
    return !han || han * 1000 > Date.now() + 60_000;
  });
  return conHan ? { url: conHan.video_url } : { het: true };
}

const linkFbHopLe = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && (u.hostname.endsWith('.fbcdn.net') || u.hostname.endsWith('.facebook.com'));
  } catch {
    return false;
  }
};

// ---------- Phát video qua máy chủ ----------
// Máy chủ tự tải video từ Facebook rồi chuyển cho trang, không bảo trình duyệt tự tới lấy:
// tiện ích chặn quảng cáo, chống theo dõi, cookie của trình duyệt không chen vào được
// (Chrome có AdGuard từng báo "không phát được" với link Facebook mà máy chủ vẫn tải bình thường).
const UA_VIDEO = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

// Trả { r, huy } khi máy chủ video trả hình; { ma } khi từ chối (ma = mã lỗi của nó, 0 = lỗi mạng)
async function moVideoTuXa(req, res, url) {
  const ac = new AbortController();
  const huy = () => {
    if (!res.writableFinished) ac.abort();
  };
  res.once('close', huy); // trang đóng / chuyển video khác thì thôi tải
  const hen = setTimeout(() => ac.abort(), 20_000);
  try {
    const dau = { 'User-Agent': UA_VIDEO, 'Accept-Encoding': 'identity' };
    if (/^bytes=\d*-\d*$/.test(req.headers.range || '')) dau.Range = req.headers.range;
    const r = await fetch(url, { headers: dau, signal: ac.signal });
    clearTimeout(hen);
    const loai = r.headers.get('content-type') || '';
    if (!r.ok || !/^(video\/|application\/octet-stream)/.test(loai)) {
      r.body?.cancel().catch(() => {});
      res.off('close', huy);
      return { ma: r.ok ? 415 : r.status };
    }
    return { r, huy };
  } catch {
    clearTimeout(hen);
    res.off('close', huy);
    return { ma: 0 };
  }
}

function guiVideoTuXa(req, res, { r, huy }) {
  const dau = { 'Content-Type': r.headers.get('content-type'), 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
  const dai = r.headers.get('content-length');
  const doan = r.headers.get('content-range');
  if (dai) dau['Content-Length'] = dai;
  if (doan) dau['Content-Range'] = doan;
  res.writeHead(r.status, dau);
  if (req.method === 'HEAD' || !r.body) {
    r.body?.cancel().catch(() => {});
    res.off('close', huy);
    return res.end();
  }
  pipeline(Readable.fromWeb(r.body), res, () => res.off('close', huy));
}

// Máy chủ video từ chối: báo trang lý do bằng lời
function baoLoiVideoTuXa(res, ma, nen) {
  if (res.headersSent || res.destroyed) return;
  if (ma === 416) {
    res.writeHead(416);
    return res.end();
  }
  const tuChoi = ma === 403 || ma === 404 || ma === 410;
  traJson(res, tuChoi ? 410 : 502, {
    loi: tuChoi
      ? `${nen} không cho tải video này nữa, link đã hết hạn.` + (nen === 'Facebook' ? ' Lần quét sau sẽ có link mới.' : '')
      : `Không tải được video từ ${nen}` + (ma ? ` (${nen} trả mã ${ma}).` : ', mạng đang có vấn đề.'),
  });
}

const dangLuu = new Map();
function luuVideo(id, url) {
  const file = fileVideo(id);
  if (fs.existsSync(file)) return Promise.resolve(file);
  if (dangLuu.has(id)) return dangLuu.get(id);
  if (!linkFbHopLe(url)) return Promise.reject(new Error('Link video không phải của Facebook'));
  const viec = (async () => {
    fs.mkdirSync(THU_MUC_VIDEO, { recursive: true });
    const r = await fetch(url, { signal: AbortSignal.timeout(240_000) });
    if (!r.ok) throw new Error(`Facebook trả lỗi ${r.status} (link có thể đã hết hạn)`);
    if (!String(r.headers.get('content-type') || '').startsWith('video/')) throw new Error('Facebook không trả về video');
    if (Number(r.headers.get('content-length') || 0) > VIDEO_TOI_DA) throw new Error('Video quá lớn (trên 300MB)');
    const tam = file + '.dang-tai';
    const ghi = fs.createWriteStream(tam);
    let tong = 0;
    try {
      for await (const manh of r.body) {
        tong += manh.length;
        if (tong > VIDEO_TOI_DA) throw new Error('Video quá lớn (trên 300MB)');
        if (!ghi.write(manh)) await once(ghi, 'drain');
      }
      ghi.end();
      await once(ghi, 'finish');
    } catch (e) {
      ghi.destroy();
      fs.rmSync(tam, { force: true });
      throw e;
    }
    fs.renameSync(tam, file);
    return file;
  })().finally(() => dangLuu.delete(id));
  dangLuu.set(id, viec);
  return viec;
}

async function xuLyVideo(req, res, id, hanhDong) {
  if (!MA_BAI.test(id)) return traJson(res, 400, { loi: 'Mã bài không hợp lệ' });
  const file = fileVideo(id);

  if (hanhDong === 'luu') {
    if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
    if (!fs.existsSync(file)) {
      const v = timLinkVideo(id);
      if (!v) return traJson(res, 404, { loi: 'Bài này không có video' });
      if (v.het) return traJson(res, 410, { loi: 'Link video đã hết hạn. Lần quét sau sẽ có link mới.' });
      await luuVideo(id, v.url);
    }
    return traJson(res, 200, { ok: true, video: 'video/' + id + '.mp4', kichThuoc: fs.statSync(file).size });
  }
  if (hanhDong) return traJson(res, 404, { loi: 'Không có lệnh này' });
  if (req.method !== 'GET' && req.method !== 'HEAD') return traJson(res, 405, { loi: 'Chỉ nhận GET' });

  const tai = new URL(req.url, 'http://x').searchParams.has('tai');
  if (fs.existsSync(file)) return guiFile(req, res, file, { taiVe: tai ? `video-ads-${id}.mp4` : null, luuDem: true });
  const v = timLinkVideo(id);
  if (!v) return traJson(res, 404, { loi: 'Bài này không có video' });
  if (v.het) return traJson(res, 410, { loi: 'Link video đã hết hạn. Lần quét sau sẽ có link mới.' });
  if (tai) {
    await luuVideo(id, v.url);
    return guiFile(req, res, file, { taiVe: `video-ads-${id}.mp4` });
  }
  if (!linkFbHopLe(v.url)) return traJson(res, 404, { loi: 'Link video không hợp lệ' });
  // Chưa lưu về máy: máy chủ tải từ Facebook và chuyển cho trang
  const kq = await moVideoTuXa(req, res, v.url);
  if (kq.r) return guiVideoTuXa(req, res, kq);
  baoLoiVideoTuXa(res, kq.ma, 'Facebook');
}

// Đăng nhập Douyin, Facebook (anh tự đăng nhập trong một cửa sổ của PAO; xem dang-nhap.js)
// GET: trạng thái · POST { nen, viec: 'mo' | 'kiem-tra' | 'dong' | 'thoat' }
async function xuLyDangNhap(req, res) {
  if (req.method === 'GET' || req.method === 'HEAD') return traJson(res, 200, trangThaiDangNhap());
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận GET hoặc POST' });
  let d;
  try {
    d = await docThan(req, 1000);
  } catch (e) {
    return traJson(res, 400, { loi: e.message });
  }
  if (!Object.hasOwn(NEN_DANG_NHAP, d.nen)) return traJson(res, 400, { loi: 'Không có nền tảng này' });
  // Máy săn đang dùng hồ sơ trình duyệt của nền tảng này: mở thêm cửa sổ sẽ tranh nhau hồ sơ
  if (Object.hasOwn(MAY, d.nen) && d.viec !== 'dong' && dangQuet(d.nen) && (canNick(d.nen) || trangThaiDangNhap()[d.nen].daDangNhap)) {
    return traJson(res, 409, { loi: `Máy săn ${MAY[d.nen].ten} đang quét bằng nick này, đợi quét xong rồi làm` });
  }
  try {
    if (d.viec === 'mo') moDangNhap(d.nen);
    else if (d.viec === 'kiem-tra') kiemTraDangNhap(d.nen);
    else if (d.viec === 'dong') await dongCuaSo(d.nen);
    else if (d.viec === 'thoat') await dangXuat(d.nen);
    else return traJson(res, 400, { loi: 'Không có lệnh này' });
  } catch (e) {
    return traJson(res, 409, { loi: e.message });
  }
  traJson(res, 200, trangThaiDangNhap());
}

// Trang báo video không phát được: ghi lại để biết lỗi do link, do mạng hay do trình duyệt
const FILE_LOI_VIDEO = path.join(THU_MUC.duLieu, 'loi-video.log');
async function xuLyLoiVideo(req, res) {
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
  let d;
  try {
    d = await docThan(req, 4000);
  } catch (e) {
    return traJson(res, 400, { loi: e.message });
  }
  const chu = (x, n) => String(x ?? '').replace(/[\r\n]+/g, ' ').slice(0, n);
  const dong = {
    luc: new Date().toISOString(),
    id: chu(d.id, 30),
    nen: d.dy ? 'douyin' : 'facebook',
    ma: Number.isInteger(d.ma) ? d.ma : null,
    lyDo: chu(d.lyDo, 300),
    trinhDuyet: chu(req.headers['user-agent'], 200),
  };
  try {
    // Giữ file nhỏ: quá 200KB thì bắt đầu file mới
    if (fs.existsSync(FILE_LOI_VIDEO) && fs.statSync(FILE_LOI_VIDEO).size > 200_000) fs.renameSync(FILE_LOI_VIDEO, FILE_LOI_VIDEO + '.cu');
    fs.appendFileSync(FILE_LOI_VIDEO, JSON.stringify(dong) + '\n');
  } catch {}
  traJson(res, 200, { ok: true });
}

// Video Douyin: link phát không hết hạn, máy chủ tải từ Douyin rồi chuyển cho trang. Trả link hoặc null.
function timLinkVideoDouyin(id) {
  if (!fs.existsSync(FILE_CSDL_DOUYIN)) return null;
  const db = moCsdlDouyinDoc();
  try {
    const dong = db.prepare('SELECT video_uri FROM douyin_video WHERE id = ?').get(id);
    return dong?.video_uri ? linkPhatDouyin(dong.video_uri) : null;
  } finally {
    db.close();
  }
}

async function xuLyVideoDouyin(req, res, id, hanhDong) {
  if (!MA_BAI.test(id)) return traJson(res, 400, { loi: 'Mã video không hợp lệ' });
  const file = fileVideoDouyin(id);
  const tai = new URL(req.url, 'http://x').searchParams.has('tai');
  if (hanhDong === 'luu') {
    if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
    if (!fs.existsSync(file)) {
      const url = timLinkVideoDouyin(id);
      if (!url) return traJson(res, 404, { loi: 'Video này không có trong kho Douyin' });
      await taiVideoDouyin(id, url);
    }
    return traJson(res, 200, { ok: true, video: 'video-douyin/' + id + '.mp4', kichThuoc: fs.statSync(file).size });
  }
  if (hanhDong) return traJson(res, 404, { loi: 'Không có lệnh này' });
  if (req.method !== 'GET' && req.method !== 'HEAD') return traJson(res, 405, { loi: 'Chỉ nhận GET' });
  if (fs.existsSync(file)) return guiFile(req, res, file, { taiVe: tai ? `video-douyin-${id}.mp4` : null, luuDem: true });
  const url = timLinkVideoDouyin(id);
  if (!url || !linkVideoDouyinHopLe(url)) return traJson(res, 404, { loi: 'Video này không có trong kho Douyin' });
  if (tai) {
    await taiVideoDouyin(id, url);
    return guiFile(req, res, file, { taiVe: `video-douyin-${id}.mp4` });
  }
  const kq = await moVideoTuXa(req, res, url);
  if (kq.r) return guiVideoTuXa(req, res, kq);
  if (res.headersSent || res.destroyed) return;
  if ([403, 404, 410].includes(kq.ma)) return traJson(res, 410, { loi: 'Douyin không trả video này nữa, có thể tác giả đã xóa hoặc để riêng tư.' });
  baoLoiVideoTuXa(res, kq.ma, 'Douyin');
}

function thongKeVideo() {
  let soFile = 0;
  let tongByte = 0;
  for (const thuMuc of [THU_MUC_VIDEO, THU_MUC.videoDouyin]) {
    try {
      for (const f of fs.readdirSync(thuMuc)) {
        if (!f.endsWith('.mp4')) continue;
        soFile++;
        tongByte += fs.statSync(path.join(thuMuc, f)).size;
      }
    } catch {}
  }
  return { soFile, tongByte };
}

// ---------- Làm video (mở trong PAO) ----------
// Bấm "Làm video" ở thẻ video: lấy file video về máy (dùng đúng đường lưu video ở trên), tạo dự án PAO dọc 1080×1920
// trong ~/Desktop/PAO, chép video vào dự án, đặt video lên timeline, rồi mở dự án trong PAO.
// Dự án do chính PAO dựng qua máy chủ MCP của nó (PAO --mcp headless: JSON-RPC 2.0, mỗi tin một dòng qua stdin/stdout).
// PAO chạy ngầm này khóa thư mục dự án (concat.lock) tới khi đóng dự án hoặc tắt, nên phải xong hẳn mới mở cửa sổ PAO.

const PAO_APP = '/Applications/PAO.app';
const PAO_CHAY = path.join(PAO_APP, 'Contents', 'MacOS', 'PAO');
// Thư mục dự án và thư mục Kho video: anh chọn trong Cài đặt (thu_muc_du_an, thu_muc_kho), để trống là mặc định
// ~/Desktop/PAO và <thư mục dự án>/Kho video. Phải nằm trong thư mục nhà: PAO chạy ngầm chỉ ghi được trong đó.
// Đổi thư mục thì dự án, video cũ vẫn ở chỗ cũ: các thư mục đã dùng nhớ trong du-lieu/thu-muc-da-dung.json để
// nút Mở dự án, xóa video... vẫn nhận ra chúng.
const MAC_DINH_DU_AN = path.join(os.homedir(), 'Desktop', 'PAO');
const thuMucDuAn = () => docCauHinh().thu_muc_du_an || MAC_DINH_DU_AN;
const thuMucKho = () => docCauHinh().thu_muc_kho || path.join(thuMucDuAn(), 'Kho video');
const FILE_THU_MUC_DA_DUNG = path.join(THU_MUC.duLieu, 'thu-muc-da-dung.json');
function thuMucDaDung() {
  let d = {};
  try {
    d = JSON.parse(fs.readFileSync(FILE_THU_MUC_DA_DUNG, 'utf8'));
  } catch {}
  return {
    duAn: new Set([MAC_DINH_DU_AN, thuMucDuAn(), ...(Array.isArray(d.duAn) ? d.duAn : [])]),
    kho: new Set([path.join(MAC_DINH_DU_AN, 'Kho video'), thuMucKho(), ...(Array.isArray(d.kho) ? d.kho : [])]),
  };
}
function nhoThuMucDaDung() {
  const d = thuMucDaDung();
  try {
    ghiAnToan(FILE_THU_MUC_DA_DUNG, JSON.stringify({ duAn: [...d.duAn], kho: [...d.kho] }, null, 1) + '\n');
  } catch {}
}
const laGocDuAn = (thu) => thuMucDaDung().duAn.has(thu);
const laGocKho = (thu) => thuMucDaDung().kho.has(thu);
const tenThuMuc = (thu) => thu.replace(os.homedir(), '~');
const KHONG_MO_PAO = process.env.SAN_HANG_KHONG_MO_PAO === '1';
const HAN_PAO_MS = 120_000; // cả lần dựng dự án; quá thì dừng PAO
const CONG_CU_PAO = ['project_create', 'media_import', 'timeline_read', 'track_add', 'clip_add', 'project_save', 'project_close'];
const TEN_NGUON_VIDEO = { fb: 'Facebook', douyin: 'Douyin', tay: 'Facebook' };
let dangLamVideo = null; // tên dự án đang làm: mỗi lần chỉ làm một video

// File video trên máy của một thẻ, chưa có thì tải về. Trả { file } hoặc { ma, loi }.
async function layFileVideo(nguon, id) {
  try {
    if (nguon === 'tay') return { file: await damBaoVideoTay(id) };
    if (nguon === 'douyin') {
      const file = fileVideoDouyin(id);
      if (!fs.existsSync(file)) {
        const url = timLinkVideoDouyin(id);
        if (!url) return { ma: 404, loi: 'Video này không có trong kho Douyin' };
        await taiVideoDouyin(id, url);
      }
      return { file };
    }
    const file = fileVideo(id);
    if (!fs.existsSync(file)) {
      const v = timLinkVideo(id);
      if (!v) return { ma: 404, loi: 'Bài này không có video' };
      if (v.het) return { ma: 410, loi: 'Link video đã hết hạn. Lần quét sau sẽ có link mới.' };
      await luuVideo(id, v.url);
    }
    return { file };
  } catch (e) {
    return { ma: e.ma || 502, loi: `Không tải được video: ${e.message}` };
  }
}

// Tên dự án (cũng là tên thư mục): bỏ ký tự PAO và macOS không cho trong tên thư mục, tối đa 60 ký tự.
// Viết sẵn đúng như PAO sẽ đặt, để thư mục dự án đúng là ~/Desktop/PAO/<tên>.
function tenDuAn(ten, nguon, id) {
  let t = String(ten || '')
    .slice(0, 300)
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f-\u009f<>:"\/\\|?*]/g, ' ')
    .replace(/\s+/g, ' ');
  const chu = Array.from(t.replace(/^[.\s]+|[.\s]+$/g, ''));
  t = chu.slice(0, 60).join('');
  if (chu.length > 60 && t.lastIndexOf(' ') > 30) t = t.slice(0, t.lastIndexOf(' ')); // cắt dài thì cắt ở chỗ hết chữ
  t = t.replace(/[.\s]+$/, '');
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(t.split('.')[0].trim())) t = '_' + t; // tên thiết bị của Windows: PAO tự thêm "_"
  return t || `${TEN_NGUON_VIDEO[nguon]} ${id}`;
}

// Trùng tên dự án đã có thì thêm " 2", " 3"…
// Tên đã chọn cho dự án / file đang dựng mà chưa có trên đĩa: Kho làm nhiều video cùng lúc, hai video cùng tên
// không được chọn trùng một chỗ. Giữ tới khi việc đó xong (bỏ ở chayMotKho).
const tenDangGiu = new Set();
function tenChuaCo(ten, goc = thuMucDuAn()) {
  for (let n = 1; n < 1000; n++) {
    const thu = n === 1 ? ten : `${ten} ${n}`;
    const day = path.join(goc, thu);
    if (!fs.existsSync(day) && !tenDangGiu.has(day)) {
      tenDangGiu.add(day);
      return thu;
    }
  }
  throw new Error(`${tenThuMuc(goc)} đã có quá nhiều dự án tên "${ten}"`);
}

// Bật PAO --mcp headless. hoi(): gửi một yêu cầu, chờ trả lời; congCu(): gọi một công cụ, công cụ từ chối thì báo lỗi;
// dong(): đóng stdin rồi chờ PAO tắt. Quá hanMs thì dừng hẳn PAO, mọi yêu cầu đang chờ báo lỗi.
function chayPaoMcp(hanMs) {
  const con = spawn(PAO_CHAY, ['--mcp', 'headless'], { stdio: ['pipe', 'pipe', 'pipe'] });
  const cho = new Map(); // id yêu cầu -> { ok, hong }
  let soId = 0;
  let duoiLoi = ''; // đuôi nhật ký PAO in ra stderr, để ghi lại khi hỏng
  let hong = null; // lý do không gọi tiếp được nữa
  const dungHet = (e) => {
    hong ||= e;
    for (const v of cho.values()) v.hong(hong);
    cho.clear();
  };
  const tat = new Promise((ok) => {
    con.on('error', (e) => {
      dungHet(e.code === 'ENOENT' ? new Error('Máy này chưa cài PAO') : e);
      ok();
    });
    con.once('close', (ma, tinHieu) => {
      dungHet(new Error(`PAO tắt giữa chừng (${tinHieu || 'mã ' + ma})`));
      ok();
    });
  });
  // PAO tắt sớm thì ghi vào stdin báo lỗi EPIPE: bỏ qua, lỗi thật đã báo qua "close"
  con.stdin.on('error', () => {});
  con.stdout.on('error', () => {});
  con.stderr.on('error', () => {});
  con.stderr.setEncoding('utf8');
  con.stderr.on('data', (c) => (duoiLoi = (duoiLoi + c).slice(-3000)));
  const henGio = setTimeout(() => {
    dungHet(Object.assign(new Error(`PAO chạy quá ${Math.round(hanMs / 60_000)} phút nên đã bị dừng`), { ma: 504 }));
    con.kill('SIGKILL');
  }, hanMs);
  tat.then(() => clearTimeout(henGio));

  readline.createInterface({ input: con.stdout }).on('line', (dong) => {
    let tin;
    try {
      tin = JSON.parse(dong);
    } catch {
      return; // stdout của PAO chỉ có JSON-RPC; dòng lạ thì bỏ qua
    }
    const v = tin?.id != null ? cho.get(tin.id) : null;
    if (!v) return; // thông báo không cần trả lời
    cho.delete(tin.id);
    if (tin.error) v.hong(new Error(tin.error.message || 'PAO báo lỗi'));
    else v.ok(tin.result || {});
  });

  const gui = (tin) => con.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...tin }) + '\n');
  const hoi = (method, params) => {
    if (hong) return Promise.reject(hong);
    const id = ++soId;
    return new Promise((ok, tuChoi) => {
      cho.set(id, { ok, hong: tuChoi });
      gui({ id, method, params });
    });
  };
  const congCu = async (ten, thamSo) => {
    const kq = await hoi('tools/call', { name: ten, arguments: thamSo });
    if (kq.isError) {
      const lyDo = kq.structuredContent?.error?.message || (kq.content || []).map((c) => c.text).join(' ') || 'không rõ lý do';
      throw new Error(`PAO không làm được ${ten}: ${lyDo}`);
    }
    if (kq.structuredContent) return kq.structuredContent;
    try {
      return JSON.parse(kq.content?.[0]?.text || '{}');
    } catch {
      return {};
    }
  };
  // Đóng stdin là PAO tự tắt; chờ tối đa choMs rồi dừng hẳn
  const dong = async (choMs) => {
    con.stdin.end();
    const hen = choMs ? setTimeout(() => con.kill('SIGKILL'), choMs) : null;
    await tat;
    clearTimeout(hen);
  };
  return { hoi, bao: (method) => gui({ method }), congCu, dong, duoiLoi: () => duoiLoi };
}

// Dựng dự án PAO trong thuMuc (= ~/Desktop/PAO/<ten>) có sẵn video trên timeline. Lỗi thì xóa thư mục vừa tạo.
async function taoDuAnPao(ten, thuMuc, fileVideoGoc, tenFile) {
  const pao = chayPaoMcp(HAN_PAO_MS);
  let daTao = false;
  try {
    await pao.hoi('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'san-hang-win', version: '0.1.0' } });
    pao.bao('notifications/initialized');
    const { tools = [] } = await pao.hoi('tools/list', {});
    const thieu = CONG_CU_PAO.filter((t) => !tools.some((x) => x.name === t));
    if (thieu.length) throw new Error(`PAO này thiếu công cụ ${thieu.join(', ')}, cần cập nhật PAO`);

    await pao.congCu('project_create', { location: path.dirname(thuMuc), name: ten, video: { width: 1080, height: 1920, rateNum: 30, rateDen: 1 } });
    daTao = true;
    if (!fs.existsSync(path.join(thuMuc, 'concat.json'))) throw new Error('PAO tạo dự án ở thư mục khác tên');
    // Chép video vào dự án để dự án không phụ thuộc kho video của máy săn (cùng ổ APFS thì chép tức thì)
    const file = path.join(thuMuc, 'nguon', tenFile);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await fs.promises.copyFile(fileVideoGoc, file, fs.constants.COPYFILE_FICLONE);

    const nhap = await pao.congCu('media_import', { path: thuMuc, file });
    const maMedia = nhap.createdId || nhap.media?.find((m) => m.path === file)?.id;
    if (!maMedia) throw new Error('PAO không nhận file video');
    // Làn chính của PAO là làn đầu danh sách; dự án chưa có làn nào thì thêm một làn
    const tl = await pao.congCu('timeline_read', { path: thuMuc });
    let maLan = [...(tl.timeline?.tracks || [])].sort((a, b) => a.index - b.index)[0]?.id;
    if (!maLan) maLan = (await pao.congCu('track_add', { path: thuMuc })).createdId;
    if (!maLan) throw new Error('PAO không tạo được làn video');
    await pao.congCu('clip_add', { path: thuMuc, mediaId: maMedia, trackId: maLan, start: 0 });
    await pao.congCu('project_save', { path: thuMuc });
    await pao.congCu('project_close', { path: thuMuc });
    await pao.dong(); // vẫn trong hạn HAN_PAO_MS
  } catch (e) {
    await pao.dong(5000); // PAO tắt thì nhả khóa dự án, rồi mới xóa được
    if (daTao && laGocDuAn(path.dirname(thuMuc))) fs.rmSync(thuMuc, { recursive: true, force: true });
    console.error(`Làm video "${ten}" bị lỗi: ${e.message}\n${pao.duoiLoi().trim().split('\n').slice(-8).join('\n')}`);
    throw e;
  }
}

function moTrongPao(thuMuc) {
  return new Promise((ok, hong) => {
    execFile('open', ['-a', PAO_APP, thuMuc], { timeout: 30_000 }, (e, _ra, loi) => (e ? hong(new Error(String(loi || e.message).trim())) : ok()));
  });
}

// ---------- Dự án PAO của từng video ----------
// Video đã duyệt (Claude sửa trong Kho, hoặc "Chỉ mở trong PAO") có dự án trong ~/Desktop/PAO: nhớ ở đây theo
// "nguon:ma" để thẻ video có nút Mở dự án. Dự án anh đã xóa hay đổi tên thì thôi không tính.
const FILE_DU_AN_VIDEO = path.join(THU_MUC.duLieu, 'du-an-video.json');
let duAnVideo = null;
function docDuAnVideo() {
  if (duAnVideo) return duAnVideo;
  try {
    duAnVideo = JSON.parse(fs.readFileSync(FILE_DU_AN_VIDEO, 'utf8'));
  } catch {
    // Lần đầu: tìm dự án làm từ trước. Video gốc được chép vào <dự án>/nguon/<nguon>-<ma>.mp4
    duAnVideo = {};
    for (const goc of thuMucDaDung().duAn) {
      let thu = [];
      try {
        thu = fs.readdirSync(goc);
      } catch {}
      for (const ten of thu) {
        let tep = [];
        try {
          tep = fs.readdirSync(path.join(goc, ten, 'nguon'));
        } catch {
          continue;
        }
        for (const f of tep) {
          const m = /^(fb|douyin|tay)-(\d+)\.mp4$/.exec(f);
          if (m) (duAnVideo[`${m[1]}:${m[2]}`] ||= []).push(path.join(goc, ten));
        }
      }
    }
    try {
      ghiAnToan(FILE_DU_AN_VIDEO, JSON.stringify(duAnVideo, null, 1) + '\n');
    } catch {}
  }
  return duAnVideo;
}
function nhoDuAnVideo(nguon, ma, thuMuc) {
  const ds = docDuAnVideo();
  const k = `${nguon}:${ma}`;
  ds[k] = [...(ds[k] || []).filter((x) => x !== thuMuc), thuMuc].slice(-10);
  ghiAnToan(FILE_DU_AN_VIDEO, JSON.stringify(ds, null, 1) + '\n');
}
const coDuAn = (thuMuc) => !!thuMuc && laGocDuAn(path.dirname(thuMuc)) && fs.existsSync(path.join(thuMuc, 'concat.json'));
// Dự án mới nhất còn trên máy của video nguon:ma, hoặc null
function duAnMoiNhat(nguon, ma) {
  const ung = [...(docDuAnVideo()[`${nguon}:${ma}`] || [])];
  for (const m of [...kho.ds].reverse()) if (m.nguon === nguon && m.maVideo === ma && m.thuMuc) ung.push(m.thuMuc);
  let tot = null, luc = -1;
  for (const t of ung) {
    if (!coDuAn(t)) continue;
    const l = fs.statSync(path.join(t, 'concat.json')).mtimeMs;
    if (l > luc) (tot = t), (luc = l);
  }
  return tot;
}
// Các video có dự án còn trên máy: ["douyin:123", …]
function dsDaDuyet() {
  const ra = new Set();
  for (const [k, ds] of Object.entries(docDuAnVideo())) if (ds.some(coDuAn)) ra.add(k);
  for (const m of kho.ds) if (coDuAn(m.thuMuc)) ra.add(`${m.nguon}:${m.maVideo}`);
  return [...ra];
}

// POST /api/mo-du-an { nguon, id }: mở dự án mới nhất của video trong PAO
async function xuLyMoDuAn(req, res) {
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
  let d;
  try {
    d = await docThan(req, 2000);
  } catch (e) {
    return traJson(res, 400, { loi: e.message });
  }
  const nguon = String(d.nguon || ''), id = String(d.id || '');
  if (!Object.hasOwn(TEN_NGUON_VIDEO, nguon) || !MA_BAI.test(id)) return traJson(res, 400, { loi: 'Video không hợp lệ' });
  const thuMuc = duAnMoiNhat(nguon, id);
  if (!thuMuc) return traJson(res, 404, { loi: 'Dự án của video này không còn trên máy (đã xóa, đổi tên hoặc chuyển chỗ)' });
  try {
    await moTrongPao(thuMuc);
  } catch (e) {
    return traJson(res, 502, { loi: `Không mở được PAO: ${e.message}` });
  }
  return traJson(res, 200, { ok: true, ten: path.basename(thuMuc) });
}

// POST { nguon: 'fb' | 'douyin' | 'tay', id, ten } -> { ok, ten, thuMuc, daMo } hoặc { loi }
async function xuLyLamVideo(req, res) {
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
  let d;
  try {
    d = await docThan(req, 4000);
  } catch (e) {
    return traJson(res, 400, { loi: e.message });
  }
  const nguon = String(d.nguon || '');
  const id = String(d.id || '');
  if (!Object.hasOwn(TEN_NGUON_VIDEO, nguon)) return traJson(res, 400, { loi: 'Không rõ video này của nền tảng nào' });
  if (!MA_BAI.test(id)) return traJson(res, 400, { loi: 'Mã video không hợp lệ' });
  if (dangLamVideo) return traJson(res, 409, { loi: `Đang làm video "${dangLamVideo}", đợi xong rồi bấm tiếp` });
  if (!fs.existsSync(PAO_CHAY)) return traJson(res, 500, { loi: 'Máy này chưa cài PAO (cần có PAO trong thư mục Ứng dụng)' });

  dangLamVideo = tenDuAn(d.ten, nguon, id);
  try {
    const v = await layFileVideo(nguon, id);
    if (!v.file) return traJson(res, v.ma, { loi: v.loi });
    const goc = thuMucDuAn();
    fs.mkdirSync(goc, { recursive: true });
    const ten = tenChuaCo(dangLamVideo, goc);
    const thuMuc = path.join(goc, ten);
    try {
      await taoDuAnPao(ten, thuMuc, v.file, `${nguon}-${id}.mp4`);
    } catch (e) {
      return traJson(res, e.ma || 502, { loi: `Không tạo được dự án PAO: ${e.message}` });
    }
    console.log(`Làm video: đã tạo dự án PAO ${thuMuc}`);
    nhoDuAnVideo(nguon, id, thuMuc);
    if (KHONG_MO_PAO) return traJson(res, 200, { ok: true, ten, thuMuc, daMo: false });
    try {
      await moTrongPao(thuMuc);
    } catch (e) {
      return traJson(res, 502, { loi: `Đã tạo dự án "${ten}" trong ${tenThuMuc(goc)} nhưng không mở được PAO: ${e.message}` });
    }
    traJson(res, 200, { ok: true, ten, thuMuc, daMo: true });
  } finally {
    dangLamVideo = null;
  }
}

// ---------- Video nhập tay (video-tay.js) ----------
// GET /api/video-tay: danh sách; POST /api/video-tay { link }: dán một hay nhiều link Facebook (đọc trong nền)
// GET /api/video-tay/<id>: phát (?tai=1 để tải về); POST …/<id>/luu: đợi tải xong; …/<id>/tai-lai; …/<id>/xoa
async function xuLyVideoTay(req, res, id, hanhDong) {
  if (!id) {
    if (req.method === 'GET' || req.method === 'HEAD') return traJson(res, 200, { ds: dsVideoTay() });
    if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận GET hoặc POST' });
    let d;
    try {
      d = await docThan(req, 20_000);
    } catch (e) {
      return traJson(res, 400, { loi: e.message });
    }
    try {
      // Trả lời ngay: các link được đọc trong nền, trang hỏi lại danh sách để thấy thẻ đổi
      const r = themLinkTay(d.link);
      return traJson(res, 200, { ok: true, ...r, ds: dsVideoTay() });
    } catch (e) {
      return traJson(res, 400, { loi: e.message });
    }
  }
  // Thẻ đang đọc link (mã doc-…) chỉ có Thử lại và Xóa
  const laDoc = MA_DOC.test(id) && (hanhDong === 'tai-lai' || hanhDong === 'xoa');
  if (!MA_BAI.test(id) && !laDoc) return traJson(res, 400, { loi: 'Mã video không hợp lệ' });
  if (hanhDong) {
    if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
    if (hanhDong === 'luu') {
      const v = await layFileVideo('tay', id);
      if (!v.file) return traJson(res, v.ma, { loi: v.loi });
      return traJson(res, 200, { ok: true, kichThuoc: fs.statSync(v.file).size });
    }
    if (hanhDong === 'tai-lai') return taiLaiTay(id) ? traJson(res, 200, { ok: true, ds: dsVideoTay() }) : traJson(res, 404, { loi: 'Không có video này' });
    if (hanhDong === 'xoa') return xoaTay(id) ? traJson(res, 200, { ok: true, ds: dsVideoTay() }) : traJson(res, 404, { loi: 'Không có video này' });
    return traJson(res, 404, { loi: 'Không có lệnh này' });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return traJson(res, 405, { loi: 'Chỉ nhận GET' });
  const file = fileVideoTay(id);
  if (!fs.existsSync(file)) return traJson(res, 409, { loi: 'Video chưa tải xong' });
  const tai = new URL(req.url, 'http://x').searchParams.has('tai');
  return guiFile(req, res, file, { taiVe: tai ? `facebook-${id}.mp4` : null, luuDem: true });
}

// ---------- Kho video: Claude sửa video ----------
// Bấm "Duyệt video" rồi gõ lệnh: máy chủ tải video, dựng dự án PAO như Làm video, cho Claude Code của anh sửa dự án
// theo lệnh (claude-sua-video.js), rồi PAO chạy ngầm xuất video vào ~/Desktop/PAO/Kho video. Mỗi lần làm một video,
// các lệnh sau xếp hàng. Danh sách nằm trong du-lieu/kho.json; trang hỏi /api/kho để vẽ màn Kho video.

const FILE_KHO = path.join(THU_MUC.duLieu, 'kho.json');
const THU_MUC_CLAUDE = path.join(THU_MUC.duLieu, 'claude');
const HAN_XUAT_MS = 30 * 60_000;
const DANG_LAM = new Set(['dang-tao', 'dang-sua', 'dang-xuat']);
const MA_KHO = /^k[0-9a-z]{6,20}$/;
const CHU_GIAI_DOAN = { cutout: 'Đang tách nền', stabilize: 'Đang chống rung', 'mixing audio': 'Đang trộn tiếng', muxing: 'Đang ghép file' };

function docKho() {
  try {
    const k = JSON.parse(fs.readFileSync(FILE_KHO, 'utf8'));
    if (Array.isArray(k.ds)) return k;
  } catch {}
  return { ds: [] };
}
const kho = docKho();
// Máy chủ tắt giữa chừng: việc đang làm dở coi như lỗi, bấm Thử lại để làm lại
for (const m of kho.ds) {
  if (DANG_LAM.has(m.trangThai)) Object.assign(m, { trangThai: 'loi', loi: 'Máy chủ Săn hàng tắt giữa chừng. Bấm Thử lại để làm lại.', buoc: '' });
}
// Video Kho đang làm: mã -> { dung(), daDung, giu: [tên giữ chỗ] }. Làm cùng lúc tối đa kho_cung_luc video (Cài đặt).
const khoDangChay = new Map();
const soKhoCungLuc = () => Math.min(10, Math.max(1, Number(docCauHinh().kho_cung_luc) || 3));
let henGhiKho = null;
function ghiKho() {
  clearTimeout(henGhiKho);
  henGhiKho = null;
  ghiAnToan(FILE_KHO, JSON.stringify(kho, null, 1) + '\n');
}
// Bước nhỏ (Claude dùng công cụ, % xuất): gom lại ghi một lần
function ghiKhoTre() {
  henGhiKho ||= setTimeout(ghiKho, 1500);
}
function datBuoc(m, chu) {
  if (m.buoc === chu) return;
  m.buoc = chu;
  m.nhatKy = [...(m.nhatKy || []), { luc: Date.now(), chu }].slice(-60);
  ghiKhoTre();
}

// Tên file chưa có trong Kho video: "<tên>.mp4", trùng thì "<tên> 2.mp4"…
function fileKhoChuaCo(ten, goc = thuMucKho()) {
  for (let n = 1; n < 1000; n++) {
    const f = path.join(goc, `${n === 1 ? ten : `${ten} ${n}`}.mp4`);
    if (!fs.existsSync(f) && !tenDangGiu.has(f)) {
      tenDangGiu.add(f);
      return f;
    }
  }
  throw new Error(`Kho video đã có quá nhiều file tên "${ten}"`);
}

// PAO chạy ngầm mở dự án và xuất video ra file; onTienDo(chu) báo giai đoạn
async function xuatVideoPao(thuMuc, file, onTienDo, datDung) {
  const pao = chayPaoMcp(HAN_XUAT_MS);
  datDung(() => pao.dong(1));
  try {
    await pao.hoi('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'san-hang-win', version: '0.1.0' } });
    pao.bao('notifications/initialized');
    await pao.congCu('project_open', { path: thuMuc });
    const { job } = await pao.congCu('export_start', { path: thuMuc, output: file });
    if (!job) throw new Error('PAO không bắt đầu xuất video');
    for (;;) {
      const st = await pao.congCu('export_wait', { job, timeoutSeconds: 3 });
      if (st.state === 'running') {
        const pt = Math.round(Math.min(1, Math.max(0, st.fraction || 0)) * 100);
        onTienDo(st.stage === 'rendering' || st.stage === 'rendering in software' ? `Đang xuất video ${pt}%` : CHU_GIAI_DOAN[st.stage] || 'Đang xuất video');
        continue;
      }
      if (st.state !== 'done') throw new Error(st.error || (st.state === 'cancelled' ? 'Đã dừng xuất video' : 'PAO không xuất được video'));
      break;
    }
    await pao.congCu('project_close', { path: thuMuc });
    await pao.dong(30_000);
  } catch (e) {
    await pao.dong(5000);
    fs.rmSync(file, { force: true });
    console.error(`Kho: xuất "${thuMuc}" bị lỗi: ${e.message}\n${pao.duoiLoi().trim().split('\n').slice(-8).join('\n')}`);
    throw e;
  }
}

// Lệnh mẫu: lệnh sửa video anh hay dùng, bấm một cái là có trong hộp Duyệt video. Lưu ở du-lieu/lenh-mau.json.
const FILE_LENH_MAU = path.join(THU_MUC.duLieu, 'lenh-mau.json');
const LENH_MAU_GOC = [
  {
    ten: 'Video bán hàng 20 giây',
    lenh: 'Cắt còn khoảng 20 giây, giữ đoạn hay nhất và đoạn thấy rõ sản phẩm; thêm phụ đề tiếng Việt; lồng tiếng Việt giới thiệu sản phẩm; chèn nhạc nền nhỏ dưới lời nói.',
  },
  { ten: 'Phụ đề + lồng tiếng Việt', lenh: 'Dịch lời trong video sang tiếng Việt, thêm phụ đề tiếng Việt và lồng tiếng Việt theo lời đã dịch.' },
  {
    ten: 'Tiêu đề 3 giây đầu',
    lenh: 'Thêm tiêu đề tiếng Việt to, nổi bật ở 3 giây đầu nói lợi ích chính của sản phẩm, rồi thêm phụ đề tiếng Việt cho cả video.',
  },
];
const MAX_LENH_MAU = 30;
function docLenhMau() {
  try {
    const ds = JSON.parse(fs.readFileSync(FILE_LENH_MAU, 'utf8'));
    if (Array.isArray(ds)) return ds.filter((x) => x && typeof x.ten === 'string' && typeof x.lenh === 'string');
  } catch {}
  return LENH_MAU_GOC;
}

const moTaPhut = (ms) => (ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))} giây` : `${Math.round(ms / 60_000)} phút`);

async function lamMucKho(m, chay) {
  if (!fs.existsSync(PAO_CHAY)) throw new Error('Máy này chưa cài PAO (cần có PAO trong thư mục Ứng dụng)');
  const claude = await timClaude();
  if (!claude) throw new Error('Không tìm thấy Claude Code trên máy. Cài Claude Code (hoặc tiện ích Claude Code trong VS Code) và đăng nhập gói Claude.');
  const dat = (trangThai, buoc) => {
    m.trangThai = trangThai;
    datBuoc(m, buoc);
    ghiKho();
  };

  // 1. Dự án PAO: lệnh đầu thì dựng mới; "Sửa tiếp" dùng lại dự án của video trước
  if (!m.thuMuc || !fs.existsSync(path.join(m.thuMuc, 'concat.json'))) {
    if (m.tuId) throw new Error('Dự án PAO của video trước không còn (đã xóa hoặc đổi tên)');
    dat('dang-tao', 'Tải video về máy');
    const v = await layFileVideo(m.nguon, m.maVideo);
    if (!v.file) throw new Error(v.loi);
    datBuoc(m, 'Tạo dự án PAO');
    const goc = thuMucDuAn();
    fs.mkdirSync(goc, { recursive: true });
    const ten = tenChuaCo(tenDuAn(m.ten, m.nguon, m.maVideo), goc);
    const thuMuc = path.join(goc, ten);
    await taoDuAnPao(ten, thuMuc, v.file, `${m.nguon}-${m.maVideo}.mp4`);
    m.thuMuc = thuMuc;
    nhoDuAnVideo(m.nguon, m.maVideo, thuMuc);
  }
  if (chay.daDung) throw Object.assign(new Error('Đã dừng'), { dung: true });

  // 2. Claude sửa
  dat('dang-sua', 'Mở Claude');
  const fileDuAn = path.join(m.thuMuc, 'concat.json');
  const luuTruoc = fs.statSync(fileDuAn).mtimeMs;
  const batDau = Date.now();
  const viec = suaVideo({
    claude,
    thuMuc: m.thuMuc,
    lenh: m.lenh,
    thongTin: { nen: TEN_NGUON_VIDEO[m.nguon] || m.nguon, ten: m.ten, moTa: m.moTa },
    moHinh: m.moHinh,
    thuMucLam: THU_MUC_CLAUDE,
    onBuoc: (chu) => datBuoc(m, chu),
  });
  chay.dung = viec.dung;
  if (chay.daDung) viec.dung();
  let kq;
  try {
    kq = await viec.xong;
  } finally {
    ghiChatDuAn(m.thuMuc, viec.chat);
  }
  m.tomTat = kq.tomTat;
  m.loiVoice = kq.loiVoice || '';
  m.voice = kq.voice || [];
  // Giọng đọc từ titles_read_aloud không có lời trong lệnh gọi: đọc lại từ phụ đề / chữ trong dự án
  if (!m.voice.length) m.voice = voiceTuDuAn(m.thuMuc) || [];
  if (!m.loiVoice && m.voice.length) {
    datBuoc(m, 'Dịch lời voice');
    m.loiVoice = await dichLoiVoice({ claude, thuMucLam: THU_MUC_CLAUDE, voice: m.voice }).catch(() => '');
  }
  m.caption = kq.caption;
  m.captionVi = kq.captionVi || '';
  m.hashtag = kq.hashtag;
  console.log(`Kho: Claude sửa "${path.basename(m.thuMuc)}" xong sau ${moTaPhut(Date.now() - batDau)}, ${kq.soLuot} lượt, ${kq.soLanSua} lần sửa`);
  if (!kq.soLanSua) throw new Error(`Claude không sửa gì${kq.tomTat ? ': ' + kq.tomTat : ''}`);
  if (fs.statSync(fileDuAn).mtimeMs <= luuTruoc) throw new Error('Claude đã sửa nhưng chưa lưu dự án nên chưa xuất được. Bấm Thử lại.');

  // Claude quên viết caption thì Haiku viết riêng; không được thì thôi, bấm Viết caption trên thẻ sau
  if (!m.caption) {
    datBuoc(m, 'Viết caption');
    await vietCaptionMuc(m, claude).catch((e) => console.error(`Kho: không viết được caption cho "${m.ten}": ${e.message}`));
  }

  // 3. Xuất video vào Kho
  dat('dang-xuat', 'Đang xuất video');
  const gocKho = thuMucKho();
  fs.mkdirSync(gocKho, { recursive: true });
  const file = fileKhoChuaCo(path.basename(m.thuMuc), gocKho);
  await xuatVideoPao(m.thuMuc, file, (chu) => datBuoc(m, chu), (dung) => (chay.dung = dung));
  if (chay.daDung) {
    fs.rmSync(file, { force: true });
    throw Object.assign(new Error('Đã dừng'), { dung: true });
  }
  m.file = file;
  ghiFileCaption(m);
}

// Caption + hashtag cho bài đăng: Haiku viết từ thông tin video và việc Claude đã sửa
async function vietCaptionMuc(m, claude) {
  const c = await vietCaption({
    claude,
    thuMucLam: THU_MUC_CLAUDE,
    nen: TEN_NGUON_VIDEO[m.nguon] || m.nguon,
    ten: m.ten,
    moTa: m.moTa,
    tomTat: m.tomTat,
    lenh: m.lenh,
    loiVoice: m.loiVoice,
    voice: m.voice,
  });
  if (!c.caption) throw new Error('Claude không trả caption');
  m.caption = c.caption;
  m.captionVi = c.captionVi || '';
  m.hashtag = c.hashtag;
}
// Caption nằm cạnh video trong Kho video (cùng tên, đuôi .txt) để anh mở ra chép khi đăng
const fileCaption = (file) => file.replace(/\.mp4$/i, '.txt');
function ghiFileCaption(m) {
  if (!m.file || !m.caption || !laGocKho(path.dirname(m.file))) return;
  try {
    fs.writeFileSync(fileCaption(m.file), `${m.caption}\n\n${m.hashtag || ''}\n`.replace(/\n{3,}$/, '\n'));
  } catch (e) {
    console.error(`Kho: không ghi được file caption: ${e.message}`);
  }
}

// Mở thêm việc tới khi đủ số video làm cùng lúc. Lệnh gửi trước làm trước (danh sách xếp mới nhất lên đầu).
// "Sửa tiếp" phải đợi video nó sửa tiếp từ làm xong, và hai việc không bao giờ sửa cùng một dự án một lúc.
function chayHangKho() {
  while (khoDangChay.size < soKhoCungLuc()) {
    const dangSua = new Set([...khoDangChay.keys()].map((id) => kho.ds.find((x) => x.id === id)?.thuMuc).filter(Boolean));
    const m = [...kho.ds].reverse().find((x) => {
      if (x.trangThai !== 'cho') return false;
      if (x.thuMuc && dangSua.has(x.thuMuc)) return false;
      if (x.tuId) {
        const goc = kho.ds.find((y) => y.id === x.tuId);
        if (goc && (khoDangChay.has(goc.id) || goc.trangThai === 'cho')) return false;
      }
      return true;
    });
    if (!m) return;
    chayMotKho(m);
  }
}
async function chayMotKho(m) {
  const chay = { dung: null, daDung: false };
  khoDangChay.set(m.id, chay);
  Object.assign(m, { trangThai: 'dang-tao', batDauLuc: Date.now(), loi: '', tomTat: '', loiVoice: '', voice: [], caption: '', captionVi: '', hashtag: '', nhatKy: [] });
  try {
    await lamMucKho(m, chay);
    Object.assign(m, { trangThai: 'xong', buoc: '', xongLuc: Date.now() });
    console.log(`Kho: xong ${m.file}`);
  } catch (e) {
    Object.assign(m, { trangThai: e.dung ? 'da-dung' : 'loi', loi: e.dung ? '' : e.message, buoc: '', xongLuc: Date.now() });
    if (!e.dung) console.error(`Kho: "${m.ten}" bị lỗi: ${e.message}`);
  } finally {
    khoDangChay.delete(m.id);
    // Tên đã thành thư mục / file thật thì thôi giữ chỗ (fs.existsSync đã đủ chặn trùng)
    for (const t of [...tenDangGiu]) if (t === m.thuMuc || t === m.file || fs.existsSync(t)) tenDangGiu.delete(t);
    ghiKho();
    setImmediate(chayHangKho);
  }
}

// Gửi trang: bỏ đường dẫn đầy đủ, chỉ nói có file / dự án hay không
function mucChoTrang(m) {
  const { thuMuc, file, nhatKy, ...con } = m;
  return {
    ...con,
    coDuAn: !!thuMuc && fs.existsSync(path.join(thuMuc, 'concat.json')),
    tenDuAn: thuMuc ? path.basename(thuMuc) : '',
    coFile: !!file && fs.existsSync(file),
    tenFile: file ? path.basename(file) : '',
    soBuoc: (nhatKy || []).length,
  };
}

const chuoi = (v, max) => String(v ?? '').normalize('NFC').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max);

const MAX_MOT_LUOT = 30;
const maKhoMoi = (luc) => 'k' + luc.toString(36) + Math.random().toString(36).slice(2, 6);
// Một video trên trang -> mục kho (chưa có lệnh)
function mucTuVideo(d) {
  const nguon = String(d.nguon || '');
  const maVideo = String(d.id || '');
  if (!Object.hasOwn(TEN_NGUON_VIDEO, nguon)) return { loi: 'Không rõ video này của nền tảng nào' };
  if (!MA_BAI.test(maVideo)) return { loi: 'Mã video không hợp lệ' };
  // Ảnh bìa để thẻ kho có hình trong lúc chờ: chỉ nhận ảnh đã lưu của máy săn hoặc link https
  const anh = chuoi(d.anh, 600);
  return {
    m: { nguon, maVideo, ten: chuoi(d.ten, 300), moTa: chuoi(d.moTa, 1500), anh: /^(https:\/\/|anh[\w-]*\/)[^\s"'<>]*$/.test(anh) ? anh : '', thuMuc: '' },
  };
}

// POST /api/kho/mau { mau: [{ ten, lenh }] }: thay cả danh sách lệnh mẫu
async function xuLyLenhMau(req, res) {
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
  let d;
  try {
    d = await docThan(req, 80_000);
  } catch (e) {
    return traJson(res, 400, { loi: e.message });
  }
  if (!Array.isArray(d.mau)) return traJson(res, 400, { loi: 'Thiếu danh sách lệnh mẫu' });
  if (d.mau.length > MAX_LENH_MAU) return traJson(res, 400, { loi: `Tối đa ${MAX_LENH_MAU} lệnh mẫu` });
  const mau = [];
  for (const x of d.mau) {
    const lenh = chuoi(x?.lenh, 2000);
    const ten = chuoi(x?.ten, 60) || lenh.slice(0, 40);
    if (!lenh) return traJson(res, 400, { loi: 'Lệnh mẫu không được để trống' });
    if (mau.some((y) => y.ten.toLowerCase() === ten.toLowerCase())) return traJson(res, 400, { loi: `Đã có lệnh mẫu tên "${ten}"` });
    mau.push({ ten, lenh });
  }
  ghiAnToan(FILE_LENH_MAU, JSON.stringify(mau, null, 1) + '\n');
  return traJson(res, 200, { ok: true, mau });
}

// GET /api/kho; POST /api/kho { nguon, id, ten, moTa, lenh, moHinh }, { ds: [{ nguon, id, ten, moTa, anh }], lenh, moHinh }
//   hoặc { tuId, lenh, moHinh }; POST /api/kho/mau (lệnh mẫu); POST /api/kho/<ma>/viet-caption;
// POST /api/kho/<ma>/{dung|thu-lai|xoa|mo-pao|finder}; GET /api/kho/<ma>/video[?tai=1]
async function xuLyKho(req, res, ma, hanhDong) {
  if (!ma) {
    if (req.method === 'GET' || req.method === 'HEAD') {
      const claude = await timClaude();
      return traJson(res, 200, { ds: kho.ds.map(mucChoTrang), coClaude: !!claude, coPao: fs.existsSync(PAO_CHAY), dangChay: [...khoDangChay.keys()], cungLuc: soKhoCungLuc(), thuMucKho: tenThuMuc(thuMucKho()).replace(/\//g, ' › '), mau: docLenhMau(), daDuyet: dsDaDuyet() });
    }
    if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận GET hoặc POST' });
    let d;
    try {
      d = await docThan(req, 12_000);
    } catch (e) {
      return traJson(res, 400, { loi: e.message });
    }
    const lenh = chuoi(d.lenh, 2000);
    if (!lenh) return traJson(res, 400, { loi: 'Anh chưa gõ lệnh sửa video' });
    const moHinh = MO_HINH.includes(d.moHinh) ? d.moHinh : 'opus';
    const luc = Date.now();
    // Nhiều video một lần: cùng lệnh, xếp hàng theo thứ tự anh chọn
    if (Array.isArray(d.ds)) {
      if (!d.ds.length) return traJson(res, 400, { loi: 'Anh chưa chọn video nào' });
      if (d.ds.length > MAX_MOT_LUOT) return traJson(res, 400, { loi: `Mỗi lần gửi tối đa ${MAX_MOT_LUOT} video` });
      const moi = [];
      for (const x of d.ds) {
        const v = mucTuVideo(x || {});
        if (v.loi) return traJson(res, 400, { loi: v.loi });
        moi.push(v.m);
      }
      moi.forEach((m, i) => {
        Object.assign(m, { id: maKhoMoi(luc + i), lenh, moHinh, trangThai: 'cho', buoc: '', taoLuc: luc + i, file: '', loi: '', tomTat: '' });
        kho.ds.unshift(m);
      });
      ghiKho();
      chayHangKho();
      return traJson(res, 200, { ok: true, soMuc: moi.length });
    }
    let m;
    if (d.tuId) {
      const goc = kho.ds.find((x) => x.id === d.tuId);
      if (!goc || !goc.thuMuc) return traJson(res, 404, { loi: 'Không còn video này trong kho' });
      m = { nguon: goc.nguon, maVideo: goc.maVideo, ten: goc.ten, moTa: goc.moTa, anh: goc.anh || '', thuMuc: goc.thuMuc, tuId: goc.id };
    } else {
      const v = mucTuVideo(d);
      if (v.loi) return traJson(res, 400, { loi: v.loi });
      m = v.m;
    }
    Object.assign(m, { id: maKhoMoi(luc), lenh, moHinh, trangThai: 'cho', buoc: '', taoLuc: luc, file: '', loi: '', tomTat: '' });
    kho.ds.unshift(m);
    ghiKho();
    chayHangKho();
    return traJson(res, 200, { ok: true, muc: mucChoTrang(m) });
  }

  if (ma === 'mau') return xuLyLenhMau(req, res);
  if (!MA_KHO.test(ma)) return traJson(res, 400, { loi: 'Mã không hợp lệ' });
  const m = kho.ds.find((x) => x.id === ma);
  if (!m) return traJson(res, 404, { loi: 'Không còn video này trong kho' });

  if (hanhDong === 'video') {
    if (req.method !== 'GET' && req.method !== 'HEAD') return traJson(res, 405, { loi: 'Chỉ nhận GET' });
    if (!m.file || !fs.existsSync(m.file)) return traJson(res, 404, { loi: 'File video không còn trong Kho video' });
    const tai = new URL(req.url, 'http://x').searchParams.get('tai') === '1';
    return guiFile(req, res, m.file, { taiVe: tai ? `pao-${m.nguon}-${m.maVideo}-${m.id}.mp4` : null });
  }
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
  const chayNay = khoDangChay.get(m.id);
  const dangLam = !!chayNay;
  if (hanhDong === 'dung') {
    if (chayNay) {
      chayNay.daDung = true;
      chayNay.dung?.();
    } else if (m.trangThai === 'cho') {
      Object.assign(m, { trangThai: 'da-dung', xongLuc: Date.now() });
      ghiKho();
    }
    return traJson(res, 200, { ok: true });
  }
  if (hanhDong === 'thu-lai') {
    if (m.trangThai !== 'loi' && m.trangThai !== 'da-dung') return traJson(res, 409, { loi: 'Video này không cần làm lại' });
    Object.assign(m, { trangThai: 'cho', loi: '', buoc: '', taoLuc: Date.now() });
    ghiKho();
    chayHangKho();
    return traJson(res, 200, { ok: true });
  }
  if (hanhDong === 'xoa') {
    if (dangLam || DANG_LAM.has(m.trangThai)) return traJson(res, 409, { loi: 'Video đang làm, bấm Dừng trước' });
    // Xóa file trong Kho video; dự án PAO giữ lại (có thể còn video khác sửa tiếp từ nó)
    if (m.file && laGocKho(path.dirname(m.file))) {
      fs.rmSync(m.file, { force: true });
      fs.rmSync(fileCaption(m.file), { force: true });
    }
    kho.ds.splice(kho.ds.indexOf(m), 1);
    ghiKho();
    return traJson(res, 200, { ok: true });
  }
  if (hanhDong === 'mo-pao') {
    if (!m.thuMuc || !fs.existsSync(path.join(m.thuMuc, 'concat.json'))) return traJson(res, 404, { loi: 'Dự án PAO của video này không còn' });
    if (dangLam) return traJson(res, 409, { loi: 'Claude đang sửa dự án này, đợi xong rồi mở' });
    try {
      await moTrongPao(m.thuMuc);
    } catch (e) {
      return traJson(res, 502, { loi: `Không mở được PAO: ${e.message}` });
    }
    return traJson(res, 200, { ok: true });
  }
  if (hanhDong === 'viet-caption') {
    if (m.trangThai !== 'xong') return traJson(res, 409, { loi: 'Video chưa sửa xong' });
    if (m.dangVietCaption) return traJson(res, 409, { loi: 'Claude đang viết caption cho video này' });
    const claude = await timClaude();
    if (!claude) return traJson(res, 409, { loi: 'Không tìm thấy Claude Code trên máy' });
    m.dangVietCaption = true;
    try {
      await vietCaptionMuc(m, claude);
      ghiFileCaption(m);
      ghiKho();
      return traJson(res, 200, { ok: true, caption: m.caption, hashtag: m.hashtag });
    } catch (e) {
      return traJson(res, 502, { loi: e.message });
    } finally {
      delete m.dangVietCaption;
    }
  }
  if (hanhDong === 'finder') {
    const f = m.file && fs.existsSync(m.file) ? m.file : null;
    if (!f) return traJson(res, 404, { loi: 'File video không còn trong Kho video' });
    execFile('open', ['-R', f], () => {});
    return traJson(res, 200, { ok: true });
  }
  traJson(res, 404, { loi: 'Không có địa chỉ này' });
}

// Lệnh còn xếp hàng từ lần chạy trước thì làm tiếp
setTimeout(chayHangKho, 3000);

// Video Kho làm trước khi lưu lời voice: đọc lại lời từ dự án, Haiku dịch sang tiếng Việt. Làm lần lượt, một lần.
async function boSungVoiceCu() {
  const can = kho.ds.filter((m) => m.trangThai === 'xong' && !('loiVoice' in m) && m.thuMuc);
  if (!can.length) return;
  const claude = await timClaude();
  let so = 0;
  for (const m of can) {
    if (khoDangChay.has(m.id) || 'loiVoice' in m) continue;
    const voice = voiceTuDuAn(m.thuMuc);
    if (voice == null) continue; // dự án không còn
    let loi = '';
    if (voice.length && claude) loi = await dichLoiVoice({ claude, thuMucLam: THU_MUC_CLAUDE, voice }).catch(() => '');
    if (voice.length && !loi) continue; // dịch lỗi: để lần khởi động sau thử lại
    Object.assign(m, { voice, loiVoice: loi });
    if (!voice.length && voice.coGiong) m.voiceKhongDoc = true;
    ghiKho();
    so++;
  }
  if (so) console.log(`Kho: đọc lại lời voice cho ${so} video làm trước đây`);
}
setTimeout(() => boSungVoiceCu().catch((e) => console.error(`Kho: không đọc lại được lời voice: ${e.message}`)), 5000);

// ---------- Quét ----------

const tienTrinh = { fb: null, douyin: null }; // lần quét do trang này bấm chạy
let dangXuatBaoCao = false;

// Máy săn đang chạy (đọc pid từ file khóa của máy đó): { pid, batDau } hoặc null
function mayDangQuet(may) {
  let pid;
  try {
    pid = Number(fs.readFileSync(MAY[may].khoa, 'utf8').trim());
  } catch {
    return null;
  }
  if (!Number.isInteger(pid) || pid <= 1) return null;
  try {
    process.kill(pid, 0);
    // Chắc chắn đúng là máy săn này, không phải tiến trình khác dùng lại số pid cũ
    const dong = execFileSync('ps', ['-p', String(pid), '-o', 'etime=,command='], { encoding: 'utf8' }).trim();
    if (!MAY[may].nhanLenh.test(dong)) return null;
    // etime dạng [[ngày-]giờ:]phút:giây = thời gian đã chạy
    const m = /^(?:(\d+)-)?(?:(\d+):)?(\d+):(\d+)/.exec(dong);
    const daChay = m ? ((Number(m[1] || 0) * 24 + Number(m[2] || 0)) * 60 + Number(m[3])) * 60 + Number(m[4]) : 0;
    return { pid, batDau: Date.now() - daChay * 1000 };
  } catch {
    return null;
  }
}
const pidDangQuet = (may) => mayDangQuet(may)?.pid || 0;
const conTienTrinh = (may) => !!tienTrinh[may] && !tienTrinh[may].daThoat;
const dangQuet = (may) => !!pidDangQuet(may) || conTienTrinh(may);

function docCuoiLog(file, soByte = 384 * 1024) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const kich = fs.fstatSync(fd).size;
    const tu = Math.max(0, kich - soByte);
    const buf = Buffer.alloc(kich - tu);
    fs.readSync(fd, buf, 0, buf.length, tu);
    const dong = buf.toString('utf8').split('\n');
    if (tu > 0) dong.shift(); // dòng đầu có thể bị cắt dở
    return dong.filter(Boolean);
  } catch {
    return [];
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

const gioTrongLog = (dong) => {
  const m = /^\[(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})\]/.exec(dong || '');
  return m ? new Date(`${m[1]}T${m[2]}+07:00`).getTime() : 0;
};

// Các dòng kết thúc giống nhau ở cả hai máy săn
function docDongKetThuc(p, d) {
  let m;
  if (d.includes('⏸ Đã nhận lệnh dừng')) p.dangDung = true;
  else if (d.includes('=== Xong sau')) {
    p.ketQua = p.ketQua || 'xong';
    p.ketThuc = gioTrongLog(d);
  } else if (d.includes('⏹ Đã dừng theo yêu cầu')) p.ketQua = 'dung';
  else if ((m = /⛔ Dừng sớm: (.*?)\. Lần sau/.exec(d))) {
    p.ketQua = 'chan';
    p.ghiChu = m[1];
    p.ketThuc = gioTrongLog(d); // giờ bị chặn, không lấy giờ dòng báo cáo xuất lại về sau
  } else if (d.includes('⛔ Dừng ngay')) {
    p.ketQua = 'dung';
    p.ketThuc = gioTrongLog(d);
  } else if (d.includes('❌ Lỗi')) {
    p.ketQua = 'loi';
    p.ghiChu = d.replace(/^\[[^\]]+\] ❌ Lỗi:\s*/, '').slice(0, 200);
    p.ketThuc = gioTrongLog(d);
  } else return false;
  return true;
}

function hoanTatTienDo(p, dong, dangChay, tyLe) {
  if (!dangChay && !p.ketQua) p.ketQua = 'ngat'; // tiến trình tắt mà không kịp ghi dòng kết thúc
  if (!dangChay && !p.ketThuc) p.ketThuc = gioTrongLog(dong.at(-1));
  if (p.ketQua === 'xong') tyLe = 1;
  p.phanTram = Math.round(tyLe * 100);
  const daChay = (p.ketThuc || Date.now()) - p.batDau;
  p.daChayGiay = Math.max(0, Math.round(daChay / 1000));
  p.conLaiGiay = dangChay && tyLe > 0.04 && tyLe < 1 ? Math.round(((daChay / tyLe) * (1 - tyLe)) / 1000) : null;
  p.dong = dong.slice(-6).map((d) => ({ gio: d.slice(12, 20), chu: d.replace(/^\[[^\]]+\]\s?/, '').trim() }));
  return p;
}

// Facebook: đọc nhật ký từ lần "Bắt đầu quét" gần nhất để biết đang tới đâu
function tienDoFb(dangChay) {
  const tatCa = docCuoiLog(MAY.fb.log);
  const iDau = tatCa.findLastIndex((d) => d.includes('=== Bắt đầu quét'));
  if (iDau < 0) return null;
  const dong = tatCa.slice(iDau);
  const cfg = docCauHinh();
  const soVong = Number(!!cfg.vong_1_hien_thi_cao.bat) + Number(!!cfg.vong_2_moi_nhat.bat) || 1;
  const coVong3 = !!cfg.vong_3_theo_doi_page.bat;

  const p = {
    batDau: gioTrongLog(dong[0]),
    soTuKhoa: Number(/quét (\d+) từ khóa/.exec(dong[0])?.[1]) || 0,
    tuKhoaXong: 0,
    luotXong: 0,
    tuKhoaGanNhat: '',
    nuoc: '',
    soPage: 0,
    pageXong: 0,
    soAds: 0,
    giaiDoan: 'tu-khoa',
    dangDung: false,
    ketQua: null,
    ghiChu: '',
    ketThuc: 0,
  };
  for (const d of dong) {
    let m;
    // "[3/50] MN "từ khóa" (hiển thị cao): 12 ads": nước ngoài có mã nước trước từ khóa
    if ((m = /^\[[^\]]+\] \[(\d+)\/(\d+)\](?: ([A-Z]{2}))? "(.*)" \(.*\): (\d+) ads/.exec(d))) {
      p.giaiDoan = 'tu-khoa'; // báo cáo xuất giữa chừng (từ trang) không phải là đã quét xong
      p.tuKhoaXong++;
      p.tuKhoaGanNhat = (m[3] && p.nuoc ? p.nuoc + ' · ' : '') + m[4];
      p.luotXong++;
      p.soAds += Number(m[5]);
    } else if ((m = /^\[[^\]]+\] --- \S* ?(.+): \d+ từ khóa ---/.exec(d))) {
      p.nuoc = m[1].trim();
    } else if ((m = /Vòng 3: kiểm tra lại (\d+) page/.exec(d))) {
      p.giaiDoan = 'page';
      p.soPage = Number(m[1]);
    } else if ((m = /\[page (\d+)\/(\d+)\] .*: (\d+) ads đang chạy/.exec(d))) {
      p.pageXong = Number(m[1]);
      p.soAds += Number(m[3]);
    } else if (d.includes('] Báo cáo:')) {
      p.giaiDoan = 'bao-cao';
    } else docDongKetThuc(p, d);
  }
  p.tuKhoaXong = Math.min(p.soTuKhoa, Math.ceil(p.tuKhoaXong / soVong));
  // Phần trăm: từ khóa chiếm phần lớn, vòng 3 phần sau, xuất báo cáo phần cuối
  const phanTk = coVong3 ? 0.8 : 0.96;
  const tyTk = p.soTuKhoa ? Math.min(1, p.luotXong / (p.soTuKhoa * soVong)) : 0;
  let tyLe = tyTk * phanTk;
  if (p.giaiDoan === 'page') tyLe = phanTk + (p.soPage ? p.pageXong / p.soPage : 1) * (0.96 - phanTk);
  if (p.giaiDoan === 'bao-cao') tyLe = 0.98;
  return hoanTatTienDo(p, dong, dangChay, tyLe);
}

// Douyin: lướt mục Đề xuất tới khi đọc đủ số video -> (Douyin: dịch mô tả) -> lưu ảnh, xuất danh sách.
// soTuKhoa / tuKhoaXong ở đây là số video định đọc / đã đọc (giữ tên trường chung với các máy săn khác).
function tienDoDeXuat(may, ten, dangChayMay) {
  const tatCa = docCuoiLog(MAY[may].log);
  const iDau = tatCa.findLastIndex((d) => d.includes(`=== Bắt đầu lướt Đề xuất ${ten}`));
  if (iDau < 0) return null;
  const dong = tatCa.slice(iDau);
  const p = {
    batDau: gioTrongLog(dong[0]),
    soTuKhoa: Number(new RegExp(`${ten} (\\d+) video`).exec(dong[0])?.[1]) || 0,
    tuKhoaXong: 0,
    tuKhoaGanNhat: '',
    soAds: 0,
    giaiDoan: 'luot',
    dangDung: false,
    ketQua: null,
    ghiChu: '',
    ketThuc: 0,
  };
  for (const d of dong) {
    let m;
    if ((m = /\] \[Đề xuất\] (\d+)\/(\d+) video/.exec(d))) {
      p.tuKhoaXong = Number(m[1]);
      p.soAds = Number(m[1]);
    } else if (d.includes(`] Đề xuất ${ten}: đọc `)) {
      p.giaiDoan = 'luu';
      p.soAds = Number(/: đọc (\d+) video/.exec(d)?.[1]) || p.soAds;
    } else if (d.includes('] Dịch mô tả ')) {
      p.giaiDoan = 'dich';
    } else if (d.includes(`] Báo cáo ${ten}:`)) {
      p.giaiDoan = 'bao-cao';
    } else docDongKetThuc(p, d);
  }
  let tyLe = (p.soTuKhoa ? Math.min(1, p.tuKhoaXong / p.soTuKhoa) : 0) * 0.88;
  if (p.giaiDoan === 'luu') tyLe = 0.9;
  if (p.giaiDoan === 'dich') tyLe = 0.93;
  if (p.giaiDoan === 'bao-cao') tyLe = 0.98;
  return hoanTatTienDo(p, dong, dangChayMay, tyLe);
}
const tienDoDouyin = (dangChayMay) => tienDoDeXuat('douyin', 'Douyin', dangChayMay);

const SQL_LAN_CUOI = {
  fb: 'SELECT id, bat_dau, ket_thuc, so_tu_khoa, so_ads, so_bai_win, trang_thai, ghi_chu FROM lan_chay ORDER BY id DESC LIMIT 1',
  douyin: 'SELECT id, bat_dau, ket_thuc, so_tu_khoa, so_video AS so_ads, so_bai_dat AS so_bai_win, trang_thai, ghi_chu FROM douyin_lan_chay ORDER BY id DESC LIMIT 1',
};
const KHO = { douyin: [FILE_CSDL_DOUYIN, moCsdlDouyinDoc] };

function lanQuetCuoi(may) {
  try {
    if (KHO[may] && !fs.existsSync(KHO[may][0])) return null;
    const db = KHO[may] ? KHO[may][1]() : moCsdlDoc();
    try {
      return db.prepare(SQL_LAN_CUOI[may]).get() || null;
    } finally {
      db.close();
    }
  } catch {
    return null;
  }
}

function trangThaiMay(may) {
  const chay = mayDangQuet(may);
  const conChay = conTienTrinh(may);
  const dangChay = !!chay || conChay;
  let baoCaoLuc = 0;
  try {
    baoCaoLuc = Math.round(fs.statSync(MAY[may].ketQua).mtimeMs);
  } catch {}
  const tienDo = { fb: tienDoFb, douyin: tienDoDouyin }[may];
  let phien = tienDo(dangChay);
  // Lần đang chạy chưa kịp ghi "Bắt đầu quét": nhật ký còn là của lần trước, đừng hiện nhầm
  const batDauMay = chay?.batDau || (conChay ? tienTrinh[may].batDau : 0);
  if (dangChay && phien && batDauMay && phien.batDau < batDauMay - 5000) phien = null;
  return {
    dangChay,
    kieu: conChay ? tienTrinh[may].kieu : null,
    dangXuatBaoCao,
    phien,
    lanCuoi: lanQuetCuoi(may),
    baoCaoLuc,
    // Douyin quét bằng nick: chưa đăng nhập thì trang mời đăng nhập thay vì nút quét
    ...(canNick(may) ? { canDangNhap: !trangThaiDangNhap()[may].daDangNhap, nick: trangThaiDangNhap()[may].nick || '' } : {}),
  };
}
const trangThaiQuet = () => Object.fromEntries(Object.keys(MAY).map((m) => [m, trangThaiMay(m)]));
// Máy săn bắt buộc đăng nhập mới quét được (Douyin)
const canNick = (may) => Object.hasOwn(NEN_DANG_NHAP, may) && NEN_DANG_NHAP[may].batBuoc !== false;

function batQuet(may, kieu) {
  const loiRa = fs.openSync(FILE_LOI_NEN, 'a');
  const them = { thu: ['--thu'], 'tu-dong': ['--tu-dong'] }[kieu] || [];
  const con = spawn(process.execPath, [MAY[may].chay, ...them], {
    cwd: GOC,
    detached: true, // tắt máy chủ thì máy săn vẫn chạy tiếp
    stdio: ['ignore', 'ignore', loiRa],
  });
  fs.closeSync(loiRa);
  const tt = { pid: con.pid, kieu, batDau: Date.now(), daThoat: false };
  con.on('exit', (ma) => Object.assign(tt, { daThoat: true, maThoat: ma }));
  con.on('error', () => (tt.daThoat = true));
  con.unref();
  tienTrinh[may] = tt;
}

const tenMay = (v) => (Object.hasOwn(MAY, v) ? v : 'fb');

async function xuLyQuet(req, res, hanhDong) {
  if (req.method === 'GET' && !hanhDong) return traJson(res, 200, trangThaiQuet());
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
  const yeuCau = await docThan(req);
  const may = tenMay(yeuCau.may);

  if (!hanhDong) {
    if (dangQuet(may)) return traJson(res, 409, { loi: `Máy săn ${MAY[may].ten} đang chạy rồi` });
    if (dangXuatBaoCao) return traJson(res, 409, { loi: 'Đang lọc lại danh sách, đợi chút rồi bấm lại' });
    if (Object.hasOwn(NEN_DANG_NHAP, may)) {
      const ten = MAY[may].ten;
      if (canNick(may) && !trangThaiDangNhap()[may].daDangNhap) return traJson(res, 409, { loi: `Chưa đăng nhập ${ten}. Vào Cài đặt › Tài khoản để đăng nhập` });
      if (nenDangBan(may)) return traJson(res, 409, { loi: `Cửa sổ đăng nhập hoặc Tìm thử ${ten} đang mở, đợi xong rồi quét` });
    }
    batQuet(may, yeuCau.kieu === 'thu' ? 'thu' : 'day-du');
    await new Promise((r) => setTimeout(r, 400)); // chờ máy săn ghi file khóa
    return traJson(res, 200, trangThaiQuet());
  }
  if (hanhDong === 'dung') {
    const pid = pidDangQuet(may);
    if (!pid) return traJson(res, 409, { loi: `Máy săn ${MAY[may].ten} không quét` });
    process.kill(pid, 'SIGTERM');
    return traJson(res, 200, { ok: true });
  }
  traJson(res, 404, { loi: 'Không có lệnh này' });
}

// Lọc lại danh sách theo cài đặt mới (không quét). Máy nào đang quét thì bỏ qua, xong quét nó tự xuất.
async function xuatLai(may) {
  const con = spawn(process.execPath, [MAY[may].chay, '--chi-bao-cao'], { cwd: GOC, stdio: 'ignore' });
  const hetGio = setTimeout(() => con.kill('SIGKILL'), 5 * 60_000);
  const [ma] = await once(con, 'exit');
  clearTimeout(hetGio);
  return ma === 0;
}

async function xuLyBaoCao(req, res) {
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
  const yeuCau = await docThan(req);
  const cacMay = Object.hasOwn(MAY, yeuCau.may) ? [yeuCau.may] : Object.keys(MAY);
  const lam = cacMay.filter((m) => !dangQuet(m));
  if (!lam.length) return traJson(res, 409, { loi: 'Máy săn đang quét, xong sẽ tự cập nhật danh sách' });
  if (dangXuatBaoCao) return traJson(res, 409, { loi: 'Đang lọc lại danh sách rồi' });
  dangXuatBaoCao = true;
  try {
    const hong = [];
    for (const m of lam) if (!(await xuatLai(m))) hong.push(MAY[m].ten);
    if (hong.length) return traJson(res, 500, { loi: `Lọc lại danh sách ${hong.join(', ')} bị lỗi, xem nhật ký trong du-lieu/` });
    traJson(res, 200, { ok: true, daLam: lam, boQua: cacMay.filter((m) => !lam.includes(m)) });
  } finally {
    dangXuatBaoCao = false;
  }
}

// ---------- Cài đặt ----------

const soNguyen = (ten, min, max) => (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${ten}: nhập số nguyên từ ${min} đến ${max}`);
  return n;
};
// Số thực (kg) từ min tới max, tối đa 1 chữ số lẻ; trống là 0
const soThuc = (ten, min, max) => (v) => {
  const n = v == null || v === '' ? 0 : Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${ten}: nhập số từ ${min} đến ${max}`);
  return Math.round(n * 10) / 10;
};
const batTat = (v) => {
  if (typeof v !== 'boolean') throw new Error('Giá trị bật/tắt không hợp lệ');
  return v;
};
const danhSachChu = (ten) => (v) => {
  if (!Array.isArray(v)) throw new Error(`${ten}: phải là danh sách`);
  const ds = [...new Set(v.map((x) => String(x).trim()).filter(Boolean))];
  if (ds.length > 500) throw new Error(`${ten}: tối đa 500 dòng`);
  if (ds.some((x) => x.length > 120)) throw new Error(`${ten}: mỗi dòng tối đa 120 ký tự`);
  return ds;
};

// Chỉ những mục này được sửa từ trang; mục khác trong cau-hinh.json giữ nguyên
// POST /api/tu-khoa-nuoc { ma, chu }: lưu từ khóa anh sửa của một nước.
// { ma, dich: true }: bỏ bộ cũ, Claude dịch lại ngay (chờ tới khi xong, khoảng nửa phút tới vài phút).
let dangDichNuoc = '';
async function xuLyTuKhoaNuoc(req, res) {
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
  const d = await docThan(req, 60_000);
  const ma = String(d.ma || '');
  if (!NUOC[ma] || ma === 'VN') return traJson(res, 400, { loi: 'Nước không hợp lệ' });
  try {
    if (d.dich) {
      if (dangDichNuoc) return traJson(res, 409, { loi: `Claude đang dịch từ khóa cho ${NUOC[dangDichNuoc].ten}` });
      dangDichNuoc = ma;
      try {
        luuTuKhoaNuoc(ma, '');
        const loi = await damBaoTuKhoaNuoc([ma]);
        if (loi[ma]) return traJson(res, 502, { loi: `Không dịch được: ${loi[ma]}` });
      } finally {
        dangDichNuoc = '';
      }
    } else {
      luuTuKhoaNuoc(ma, typeof d.chu === 'string' ? d.chu : '');
    }
  } catch (e) {
    return traJson(res, 400, { loi: e.message });
  }
  return traJson(res, 200, { ok: true, tuKhoaNuoc: docTuKhoaCacNuoc() });
}

// Nút "Chọn…" của ô thư mục: hộp chọn thư mục của macOS (anh bấm thì mới hiện). Trả { thuMuc } hoặc { huy: true }.
let dangChonThuMuc = false;
async function xuLyChonThuMuc(req, res) {
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
  const d = await docThan(req, 10_000);
  if (dangChonThuMuc) return traJson(res, 409, { loi: 'Hộp chọn thư mục đang mở' });
  let dau = typeof d.tu === 'string' && path.isAbsolute(d.tu) ? d.tu : thuMucDuAn();
  while (!fs.existsSync(dau) && dau !== path.dirname(dau)) dau = path.dirname(dau);
  const loiNhac = typeof d.ten === 'string' ? d.ten.slice(0, 80) : 'Chọn thư mục';
  dangChonThuMuc = true;
  try {
    const kq = await new Promise((xong) => {
      execFile(
        'osascript',
        ['-e', 'on run argv', '-e', 'tell application "System Events"', '-e', 'activate',
          '-e', 'set f to choose folder with prompt (item 1 of argv) default location (POSIX file (item 2 of argv))',
          '-e', 'end tell', '-e', 'return POSIX path of f', '-e', 'end run', loiNhac, dau],
        { timeout: 600_000 },
        (loi, out, err) => xong({ loi, out: String(out || '').trim(), err: String(err || '') }),
      );
    });
    if (kq.loi) {
      if (/-128|User canceled|cancel/i.test(kq.err)) return traJson(res, 200, { huy: true });
      return traJson(res, 502, { loi: `Không mở được hộp chọn thư mục: ${kq.err.trim() || kq.loi.message}` });
    }
    return traJson(res, 200, { thuMuc: kq.out.replace(/\/+$/, '') });
  } finally {
    dangChonThuMuc = false;
  }
}

// Ô thư mục trong Cài đặt: '' là mặc định; còn lại phải là thư mục trong thư mục nhà, tạo được, ghi được
function thuMucCaiDat(ten) {
  return (v) => {
    if (v == null || v === '') return '';
    if (typeof v !== 'string' || v.length > 1000) throw new Error(`${ten}: đường dẫn không hợp lệ`);
    let thu = v.trim().replace(/^~(?=\/|$)/, os.homedir());
    if (!path.isAbsolute(thu)) throw new Error(`${ten}: cần đường dẫn đầy đủ`);
    thu = path.resolve(thu).replace(/\/+$/, '');
    const nha = os.homedir();
    if (!thu.startsWith(nha + path.sep)) throw new Error(`${ten}: phải nằm trong thư mục ${nha} (PAO chỉ ghi được trong đó)`);
    if (thu === path.join(nha, 'Library') || thu.startsWith(path.join(nha, 'Library') + path.sep)) throw new Error(`${ten}: không dùng thư mục Library`);
    try {
      fs.mkdirSync(thu, { recursive: true });
      fs.accessSync(thu, fs.constants.W_OK);
    } catch {
      throw new Error(`${ten}: không tạo hoặc không ghi được vào ${thu}`);
    }
    if (!fs.statSync(thu).isDirectory()) throw new Error(`${ten}: ${thu} không phải thư mục`);
    return thu === MAC_DINH_DU_AN && ten === 'Thư mục dự án' ? '' : thu;
  };
}
const LUAT = {
  an_trinh_duyet: batTat,
  kho_cung_luc: soNguyen('Kho video làm cùng lúc', 1, 10),
  thu_muc_du_an: thuMucCaiDat('Thư mục dự án'),
  quoc_gia_quet: (v) => {
    if (!Array.isArray(v)) throw new Error('Nước quét: cần danh sách nước');
    const ds = [...new Set(v.map(String))].filter((x) => MA_NUOC.includes(x));
    if (!ds.length) throw new Error('Nước quét: chọn ít nhất 1 nước');
    return ds;
  },
  thu_muc_kho: thuMucCaiDat('Thư mục Kho video'),
  can_nang_toi_da: soThuc('Cân nặng tối đa', 0, 100),
  'vong_1_hien_thi_cao.bat': batTat,
  'vong_1_hien_thi_cao.so_lan_cuon': soNguyen('Số lần cuộn vòng 1', 1, 40),
  'vong_2_moi_nhat.bat': batTat,
  'vong_2_moi_nhat.so_lan_cuon': soNguyen('Số lần cuộn vòng 2', 1, 40),
  'vong_3_theo_doi_page.bat': batTat,
  'vong_3_theo_doi_page.so_page_toi_da': soNguyen('Số page kiểm tra tối đa', 1, 200),
  'vong_3_theo_doi_page.so_lan_cuon': soNguyen('Số lần cuộn vòng 3', 1, 40),
  nghi_giua_tu_khoa_giay: (v) => {
    if (!Array.isArray(v) || v.length !== 2) throw new Error('Nghỉ giữa từ khóa: cần 2 số');
    const [a, b] = v.map(soNguyen('Nghỉ giữa từ khóa', 2, 600));
    if (a > b) throw new Error('Nghỉ giữa từ khóa: số đầu phải nhỏ hơn hoặc bằng số sau');
    return [a, b];
  },
  dung_lai_sau_so_tu_khoa_rong: soNguyen('Dừng sau số lượt rỗng', 1, 20),
  'dieu_kien_win.so_ngay_chay_toi_thieu': soNguyen('Số ngày chạy tối thiểu', 1, 90),
  'dieu_kien_win.chi_tinh_ads_thay_trong_so_ngay': soNguyen('Chỉ tính ads thấy trong', 1, 365),
  page_ca_map_toi_thieu_so_bai_win: soNguyen('Page cá mập từ', 2, 50),
  so_bai_toi_da_moi_page: soNguyen('Số bài tối đa mỗi page', 1, 100),
  so_ads_nhan_ban_toi_thieu: soNguyen('Số ads nhân bản tối thiểu', 1, 100),
  page_toi_thieu_so_luot_thich: soNguyen('Lượt thích page tối thiểu', 0, 100_000_000),
  bo_qua_page_tren_so_luot_thich: soNguyen('Bỏ qua page trên', 1_000, 1_000_000_000),
  bo_qua_quang_cao_catalog: batTat,
  bo_qua_page: danhSachChu('Page bỏ qua'),
  bo_qua_nganh_page: danhSachChu('Loại page bỏ qua'),
  'douyin.so_video': soNguyen('Douyin: số video mỗi lần lướt', 10, 1000),
  'douyin.nghi_moi_video_giay': (v) => {
    if (!Array.isArray(v) || v.length !== 2) throw new Error('Douyin: xem mỗi video cần 2 số');
    const [a, b] = v.map(soNguyen('Douyin: xem mỗi video', 1, 120));
    if (a > b) throw new Error('Douyin: xem mỗi video: số đầu phải nhỏ hơn hoặc bằng số sau');
    return [a, b];
  },
  'douyin.luot_thich_toi_thieu': soNguyen('Douyin: lượt thích tối thiểu', 0, 100_000_000),
  'douyin.chi_tinh_video_thay_trong_so_ngay': soNguyen('Douyin: chỉ tính video thấy trong', 1, 365),
  'douyin.dich_tieng_viet': batTat,
  'douyin.claude_loc': batTat,

};

const layTheoDuong = (o, duong) => duong.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
function ganTheoDuong(o, duong, v) {
  const k = duong.split('.');
  let x = o;
  for (const p of k.slice(0, -1)) x = x[p] && typeof x[p] === 'object' ? x[p] : (x[p] = {});
  x[k.at(-1)] = v;
}
function ghiAnToan(file, noiDung) {
  const tam = file + '.tam';
  fs.writeFileSync(tam, noiDung);
  fs.renameSync(tam, file);
}
const demTuKhoa = (chu) =>
  chu
    .split('\n')
    .map((d) => d.trim())
    .filter((d) => d && !d.startsWith('#')).length;

async function xuLyCaiDat(req, res) {
  if (req.method === 'GET') {
    let tuKhoa = '';
    let tuKhoaDouyin = '';
    try {
      tuKhoa = fs.readFileSync(FILE_TU_KHOA, 'utf8');
    } catch {}
    try {
      tuKhoaDouyin = fs.readFileSync(FILE_TU_KHOA_DOUYIN, 'utf8');
    } catch {}
    return traJson(res, 200, {
      cauHinh: docCauHinh(),
      thuMuc: { duAn: thuMucDuAn(), kho: thuMucKho(), macDinhDuAn: MAC_DINH_DU_AN },
      nuoc: NUOC,
      tuKhoaNuoc: docTuKhoaCacNuoc(),
      tuKhoa,
      tuKhoaDouyin,
      nganh: Object.fromEntries(docNgach().ngach.map((n) => [n.ma, n.ten])),
      soTuKhoaFb: docTuKhoa().length,
      video: thongKeVideo(),
      dangQuet: dangQuet('fb'),
      dangQuetDouyin: dangQuet('douyin'),
    });
  }
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận GET hoặc POST' });
  const yeuCau = await docThan(req, 200_000);

  let cfgGoc = {};
  try {
    cfgGoc = JSON.parse(fs.readFileSync(FILE_CAU_HINH, 'utf8'));
  } catch {}
  const moi = yeuCau.cauHinh || {};
  try {
    for (const [duong, kiem] of Object.entries(LUAT)) {
      const v = layTheoDuong(moi, duong);
      if (v !== undefined) ganTheoDuong(cfgGoc, duong, kiem(v));
    }
  } catch (e) {
    return traJson(res, 400, { loi: e.message });
  }

  let tuKhoa = null;
  if (typeof yeuCau.tuKhoa === 'string') {
    tuKhoa = yeuCau.tuKhoa.replace(/\r\n?/g, '\n');
    if (tuKhoa.length > 50_000) return traJson(res, 400, { loi: 'Danh sách từ khóa quá dài' });
    if (!demTuKhoa(tuKhoa)) return traJson(res, 400, { loi: 'Cần ít nhất 1 từ khóa' });
    if (!tuKhoa.endsWith('\n')) tuKhoa += '\n';
  }
  let tuKhoaDouyin = null;
  if (typeof yeuCau.tuKhoaDouyin === 'string') {
    tuKhoaDouyin = yeuCau.tuKhoaDouyin.replace(/\r\n?/g, '\n');
    if (tuKhoaDouyin.length > 50_000) return traJson(res, 400, { loi: 'Danh sách từ khóa Douyin quá dài' });
    if (!docTuKhoaDouyin(tuKhoaDouyin).length) return traJson(res, 400, { loi: 'Douyin: cần ít nhất 1 từ khóa' });
    if (!tuKhoaDouyin.endsWith('\n')) tuKhoaDouyin += '\n';
  }

  nhoThuMucDaDung(); // thư mục cũ: dự án, video đã làm ở đó vẫn được nhận
  ghiAnToan(FILE_CAU_HINH, JSON.stringify(cfgGoc, null, 2) + '\n');
  nhoThuMucDaDung();
  if (tuKhoa !== null) ghiAnToan(FILE_TU_KHOA, tuKhoa);
  if (tuKhoaDouyin !== null) ghiAnToan(FILE_TU_KHOA_DOUYIN, tuKhoaDouyin);
  traJson(res, 200, {
    ok: true,
    soTuKhoa: tuKhoa !== null ? demTuKhoa(tuKhoa) : null,
    dangQuet: dangQuet('fb'),
    dangQuetDouyin: dangQuet('douyin'),
  });
}

// ---------- Ngách săn ----------
// Ngách có sẵn và ngách anh tự thêm, mỗi ngách một danh sách từ khóa. Facebook tìm theo từ khóa của các ngách đang bật;
// Douyin lướt Đề xuất rồi xếp video vào ngách theo từ khóa đó.
async function xuLyNgach(req, res) {
  if (req.method === 'GET') {
    const d = docNgach();
    return traJson(res, 200, {
      ...d,
      coSan: NGACH_CO_SAN.map((n) => ({ ma: n.ma, ten: n.ten, tenNgan: n.tenNgan, mau: n.mau, tuKhoa: n.tuKhoa })),
    });
  }
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận GET hoặc POST' });
  const yeuCau = await docThan(req, 200_000);
  try {
    const d = ghiNgach(yeuCau);
    return traJson(res, 200, { ok: true, ...d });
  } catch (e) {
    return traJson(res, 400, { loi: e.message });
  }
}

// ---------- Chạy liên tục ----------

// Máy săn dùng trình duyệt của PAO: PAO đóng thì chạy liên tục đợi PAO mở lại, không mở phiên để rồi báo lỗi
let paoMo = true;
const xemPao = async () => {
  paoMo = await paoDangMo();
};
xemPao();
setInterval(xemPao, 10_000).unref();

function lyDoCho(may) {
  if (dangXuatBaoCao) return 'Đang lọc lại danh sách';
  if (!paoMo) return 'Đợi PAO mở (máy săn dùng trình duyệt của PAO)';
  if (Object.hasOwn(NEN_DANG_NHAP, may)) {
    const dn = trangThaiDangNhap()[may];
    if (canNick(may) && !dn.daDangNhap) return `Chưa đăng nhập ${MAY[may].ten}`;
    if (nenDangBan(may)) return 'Cửa sổ đăng nhập hoặc lướt thử đang mở';
  }
  return null;
}

const tuDong = taoTuDong({
  dsMay: Object.keys(MAY),
  tenMay: (k) => MAY[k].ten,
  dangQuet,
  batQuet: (k) => batQuet(k, 'tu-dong'),
  ketQuaPhien: (k) => {
    const p = trangThaiMay(k).phien;
    return p ? { ketQua: p.ketQua, ghiChu: p.ghiChu } : null;
  },
  lyDoCho,
});

const khoangPhut = (ten) => (v) => {
  if (!Array.isArray(v) || v.length !== 2) throw new Error(`${ten}: cần 2 số`);
  const [a, b] = v.map(soNguyen(ten, 0, 24 * 60));
  if (a > b) throw new Error(`${ten}: số đầu phải nhỏ hơn hoặc bằng số sau`);
  return [a, b];
};

async function xuLyTuDong(req, res, hanhDong) {
  if (req.method === 'GET' && !hanhDong) return traJson(res, 200, tuDong.trangThai());
  if (req.method !== 'POST') return traJson(res, 405, { loi: 'Chỉ nhận POST' });
  const yeuCau = await docThan(req);

  // Quét tất cả ngay: bật mọi máy đang bật ở Trung tâm săn mà chưa chạy, bỏ qua giờ nghỉ
  if (hanhDong === 'chay-het') {
    const cfg = docCauHinh().tu_dong;
    const daChay = [];
    const boQua = [];
    for (const k of Object.keys(MAY)) {
      if (!cfg.may[k]?.bat) continue;
      if (dangQuet(k)) {
        boQua.push({ may: k, lyDo: 'Đang chạy rồi' });
        continue;
      }
      const lyDo = lyDoCho(k);
      if (lyDo) {
        boQua.push({ may: k, lyDo });
        continue;
      }
      batQuet(k, 'tu-dong');
      daChay.push(k);
    }
    await new Promise((r) => setTimeout(r, 400));
    tuDong.nhip();
    return traJson(res, 200, { daChay, boQua, trangThai: tuDong.trangThai() });
  }
  if (hanhDong) return traJson(res, 404, { loi: 'Không có lệnh này' });

  let cfgGoc = {};
  try {
    cfgGoc = JSON.parse(fs.readFileSync(FILE_CAU_HINH, 'utf8'));
  } catch {}
  const truoc = docCauHinh().tu_dong;
  const td = (cfgGoc.tu_dong = cfgGoc.tu_dong && typeof cfgGoc.tu_dong === 'object' ? cfgGoc.tu_dong : {});
  try {
    if (yeuCau.bat !== undefined) td.bat = batTat(yeuCau.bat);
    if (yeuCau.gio_ngu !== undefined) {
      const v = yeuCau.gio_ngu;
      if (!Array.isArray(v) || v.length !== 2) throw new Error('Giờ ngủ: cần 2 số');
      td.gio_ngu = v.map(soNguyen('Giờ ngủ', 0, 23));
    }
    if (yeuCau.may !== undefined) {
      if (!yeuCau.may || typeof yeuCau.may !== 'object') throw new Error('Danh sách máy không hợp lệ');
      td.may = td.may && typeof td.may === 'object' ? td.may : {};
      for (const [k, v] of Object.entries(yeuCau.may)) {
        if (!Object.hasOwn(MAY, k) || !v || typeof v !== 'object') continue;
        const m = (td.may[k] = td.may[k] && typeof td.may[k] === 'object' ? td.may[k] : {});
        if (v.bat !== undefined) m.bat = batTat(v.bat);
        if (v.nghi_phut !== undefined) {
          const [a, b] = khoangPhut(`${MAY[k].ten}: nghỉ giữa 2 phiên (phút)`)(v.nghi_phut);
          if (k !== 'fb' && b < 5) throw new Error(`${MAY[k].ten}: nghỉ giữa 2 phiên ít nhất 5 phút`); // Thư viện QC không dùng nick, được để 0
          m.nghi_phut = [a, b];
        }
      }
    }
  } catch (e) {
    return traJson(res, 400, { loi: e.message });
  }
  ghiAnToan(FILE_CAU_HINH, JSON.stringify(cfgGoc, null, 2) + '\n');
  if (!truoc.bat && td.bat) tuDong.batDauLai();
  else tuDong.nhip();
  traJson(res, 200, tuDong.trangThai());
}

// ---------- Máy chủ ----------

// Lệnh thay đổi phải đến từ chính trang này: có đầu báo riêng (trang lạ không gửi được) và đúng nguồn
function nguonHopLe(req) {
  if (req.headers['x-san-hang'] !== '1') return false;
  const nguon = req.headers.origin;
  if (!nguon) return true;
  try {
    return new URL(nguon).host === req.headers.host;
  } catch {
    return false;
  }
}

async function xuLyApi(req, res, phan) {
  if (req.method !== 'GET' && req.method !== 'HEAD' && !nguonHopLe(req)) {
    return traJson(res, 403, { loi: 'Yêu cầu không đến từ trang săn hàng' });
  }
  const [ten, ma, hanhDong] = phan;
  if (ten === 'danh-dau' && !ma) return xuLyDanhDau(req, res);
  if (ten === 'quet') return xuLyQuet(req, res, ma);
  if (ten === 'bao-cao' && !ma) return xuLyBaoCao(req, res);
  if (ten === 'cai-dat' && !ma) return xuLyCaiDat(req, res);
  if (ten === 'ngach' && !ma) return xuLyNgach(req, res);
  if (ten === 'tu-dong') return xuLyTuDong(req, res, ma);
  if (ten === 'video' && ma) return xuLyVideo(req, res, ma, hanhDong);
  if (ten === 'video-douyin' && ma) return xuLyVideoDouyin(req, res, ma, hanhDong);
  if (ten === 'video-tay') return xuLyVideoTay(req, res, ma, hanhDong);
  if (ten === 'loi-video' && !ma) return xuLyLoiVideo(req, res);
  if (ten === 'lam-video' && !ma) return xuLyLamVideo(req, res);
  if (ten === 'mo-du-an' && !ma) return xuLyMoDuAn(req, res);
  if (ten === 'chon-thu-muc' && !ma) return xuLyChonThuMuc(req, res);
  if (ten === 'tu-khoa-nuoc' && !ma) return xuLyTuKhoaNuoc(req, res);
  if (ten === 'kho') return xuLyKho(req, res, ma, hanhDong);
  if (ten === 'dang-nhap' && !ma) return xuLyDangNhap(req, res);
  traJson(res, 404, { loi: 'Không có địa chỉ này' });
}

const mayChu = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!HOST_HOP_LE.has(String(req.headers.host || '').toLowerCase())) {
    res.writeHead(421, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Sai địa chỉ máy chủ');
  }
  let duongDan;
  try {
    duongDan = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400);
    return res.end();
  }

  if (duongDan.startsWith('/api/')) {
    try {
      await xuLyApi(req, res, duongDan.slice(5).split('/').filter(Boolean));
    } catch (e) {
      if (!res.headersSent) traJson(res, 500, { loi: e.message || 'Lỗi máy chủ' });
      else res.destroy();
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return traJson(res, 405, { loi: 'Chỉ nhận GET' });
  if (duongDan === '/') duongDan = '/danh-sach-bai-win.html';
  if (duongDan === '/douyin.js' && !fs.existsSync(FILE_DU_LIEU_DOUYIN)) {
    res.writeHead(200, { 'Content-Type': LOAI['.js'], 'Cache-Control': 'no-cache' });
    return res.end('window.SAN_HANG_DOUYIN = null;\n');
  }
  if (duongDan === '/ngach.js' && !fs.existsSync(FILE_NGACH_TRANG)) xuatNgachChoTrang();
  const file = path.resolve(THU_MUC.ketQua, '.' + duongDan);
  // Chỉ cho đọc file nằm trong thư mục ket-qua
  if (!file.startsWith(THU_MUC.ketQua + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Chưa có file này. Hãy chạy săn hàng trước (npm run san).');
    return;
  }
  guiFile(req, res, file, { luuDem: /^\/(anh|video|anh-douyin|video-douyin|anh-tay|video-tay)\//.test(duongDan) });
});

try {
  xuatNgachChoTrang();
} catch {}

mayChu.listen(PORT, HOST, () => {
  console.log(`Xem danh sách bài win tại: http://127.0.0.1:${PORT}`);
  for (const ip of IP_LAN) console.log(`Trên điện thoại (cùng Wi-Fi): http://${ip}:${PORT}`);
});

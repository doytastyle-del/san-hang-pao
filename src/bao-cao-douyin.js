// Xuất danh sách Douyin: dịch mô tả sang tiếng Việt, tải ảnh bìa về máy, ghi ket-qua/douyin.js (trang xem đọc file này)
// và file Excel ket-qua/danh-sach-douyin.xlsx. Máy săn Douyin chỉ ghi file của mình.
import { tenNgach } from './ngach.js';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ExcelJS from 'exceljs';
import { THU_MUC, gioVN, ngu } from './tien-ich.js';
import { NHAN_DOUYIN } from './cham-diem-douyin.js';
import { luuBanDich } from './csdl-douyin.js';
import { linkVideoDouyin, linkPhatDouyin } from './quet-douyin.js';

export const FILE_DU_LIEU_DOUYIN = path.join(THU_MUC.ketQua, 'douyin.js');
const FILE_EXCEL = path.join(THU_MUC.ketQua, 'danh-sach-douyin.xlsx');
const VIDEO_TOI_DA = 300 * 1024 * 1024;
const chayLenh = promisify(execFile);

export const fileAnhDouyin = (id) => path.join(THU_MUC.anhDouyin, id + '.jpg');
export const fileVideoDouyin = (id) => path.join(THU_MUC.videoDouyin, id + '.mp4');

const laMien = (host, ds) => ds.some((m) => host === m || host.endsWith('.' + m));
/** Ảnh: chỉ tải từ máy chủ ảnh của Douyin */
export function linkAnhDouyinHopLe(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && laMien(u.hostname, ['douyinpic.com', 'byteimg.com', 'douyinstatic.com']);
  } catch {
    return false;
  }
}
/** Video: link phát của Douyin (máy săn tự ghép từ mã video), Douyin chuyển tiếp sang máy chủ video của họ */
export function linkVideoDouyinHopLe(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname === 'www.douyin.com' && u.pathname === '/aweme/v1/play/';
  } catch {
    return false;
  }
}

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';

async function taiVe(url, file, { loai, toiDa }) {
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(180_000) });
  if (!r.ok) throw new Error(`Douyin trả lỗi ${r.status}`);
  if (!String(r.headers.get('content-type') || '').startsWith(loai)) throw new Error('Douyin không trả về đúng loại file');
  if (Number(r.headers.get('content-length') || 0) > toiDa) throw new Error('File quá lớn');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tam = file + '.dang-tai';
  const ghi = fs.createWriteStream(tam);
  let tong = 0;
  try {
    for await (const manh of r.body) {
      tong += manh.length;
      if (tong > toiDa) throw new Error('File quá lớn');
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
}

async function chaySongSong(ds, soLuong, viec) {
  let i = 0;
  await Promise.all(
    Array.from({ length: soLuong }, async () => {
      while (i < ds.length) await viec(ds[i++]);
    })
  );
}

/** Ảnh bìa video đạt (thu nhỏ còn 480px để trang nhẹ) */
export async function taiAnhDouyin(ds) {
  const can = ds.filter((b) => linkAnhDouyinHopLe(b.anh_url) && !fs.existsSync(fileAnhDouyin(b.id)));
  let n = 0;
  await chaySongSong(can, 6, async (b) => {
    try {
      const f = await taiVe(b.anh_url, fileAnhDouyin(b.id), { loai: 'image/', toiDa: 10 * 1024 * 1024 });
      await chayLenh('sips', ['-s', 'format', 'jpeg', '-Z', '480', f]).catch(() => {});
      n++;
    } catch {}
  });
  return n;
}

/** Lưu video một bài về máy (bài anh đánh dấu test) */
export async function taiVideoDouyin(id, url) {
  if (fs.existsSync(fileVideoDouyin(id))) return fileVideoDouyin(id);
  if (!linkVideoDouyinHopLe(url)) throw new Error('Link không phải link phát video của Douyin');
  return taiVe(url, fileVideoDouyin(id), { loai: 'video/', toiDa: VIDEO_TOI_DA });
}

// ---------- Dịch mô tả sang tiếng Việt ----------
// Dùng Google Dịch (bản miễn phí của trình duyệt). Chỉ gửi mô tả công khai của video, không gửi gì của anh.

export const boHashtagDouyin = (s) => String(s || '').replace(/#[^\s#]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Dịch một loạt câu tiếng Trung sang tiếng Việt (mỗi câu một dòng). */
export async function goiDich(dsChu) {
  const r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=vi&dt=t', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', 'User-Agent': UA },
    body: 'q=' + encodeURIComponent(dsChu.join('\n')),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new Error(`Google Dịch trả lỗi ${r.status}`);
  const j = await r.json();
  return (j?.[0] || []).map((x) => x?.[0] || '').join('').split('\n').map((x) => x.trim());
}

/** Dịch mô tả các video chưa có bản dịch. Lỗi mạng thì bỏ qua, lần quét sau dịch tiếp. Trả số video đã dịch. */
export async function dichMoTaDouyin(db, ds, { toiDa = 400 } = {}) {
  const can = ds
    .filter((b) => b.mo_ta_vi == null && b.mo_ta)
    .slice(0, toiDa)
    .map((b) => ({ id: b.id, chu: (boHashtagDouyin(b.mo_ta) || b.hashtag.join(', ')).slice(0, 400) }))
    .filter((x) => x.chu);
  let daDich = 0;
  for (let i = 0; i < can.length; i += 20) {
    const lo = can.slice(i, i + 20);
    let kq = [];
    try {
      const ban = await goiDich(lo.map((x) => x.chu));
      if (ban.length === lo.length) kq = lo.map((x, j) => ({ id: x.id, vi: ban[j] }));
      else {
        // Bản dịch bị gộp hoặc tách dòng: dịch từng câu cho chắc
        for (const x of lo) {
          const [mot] = await goiDich([x.chu]);
          kq.push({ id: x.id, vi: mot || '' });
          await ngu(150);
        }
      }
    } catch {
      break;
    }
    kq = kq.filter((x) => x.vi);
    if (kq.length) luuBanDich(db, kq);
    for (const x of kq) {
      const b = ds.find((y) => y.id === x.id);
      if (b) b.mo_ta_vi = x.vi;
    }
    daDich += kq.length;
    await ngu(300);
  }
  return daDich;
}

// ---------- Xuất ----------

const rutGon = (s, n) => {
  const t = String(s || '').trim();
  return t.length > n ? t.slice(0, n) + '…' : t;
};
const ngayDang = (s) => (s ? new Date(s * 1000).toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }) : '');

export function xuatDuLieuDouyin(dsDat, thongTin, nghiaTuKhoa) {
  const ds = dsDat.map((b) => ({
    id: b.id,
    moTa: rutGon(b.mo_ta, 1500),
    moTaVi: b.mo_ta_vi || '',
    hashtag: b.hashtag,
    tacGia: b.tac_gia || '',
    linkTacGia: b.tac_gia_id ? 'https://www.douyin.com/user/' + encodeURIComponent(b.tac_gia_id) : '',
    soFan: b.so_fan,
    like: b.luot_thich,
    likeTruoc: b.like_truoc,
    luu: b.luot_luu,
    luuTruoc: b.luu_truoc,
    chiaSe: b.chia_se,
    binhLuan: b.binh_luan,
    likeNgay: b.like_ngay,
    ngayDang: b.ngay_dang || 0,
    thoiLuong: b.thoi_luong,
    doc: b.cao && b.rong ? b.cao >= b.rong : true,
    nganh: b.nganh,
    diem: b.diem,
    diemChiTiet: b.diem_chi_tiet,
    nhan: b.nhan,
    anh: fs.existsSync(fileAnhDouyin(b.id)) ? 'anh-douyin/' + b.id + '.jpg' : '',
    anhGoc: linkAnhDouyinHopLe(b.anh_url) ? b.anh_url : '',
    video: !!b.video_uri,
    videoLuu: fs.existsSync(fileVideoDouyin(b.id)) ? 'video-douyin/' + b.id + '.mp4' : '',
    videoUrl: b.video_uri ? linkPhatDouyin(b.video_uri) : '',
    linkDouyin: linkVideoDouyin(b.id),
    danhMuc: String(b.danh_muc || '').split('|').filter(Boolean), // loại Douyin tự xếp, tầng lớn tới nhỏ
    quangCao: !!b.quang_cao,
    loai: b.loai_claude || '', // Claude lọc: sp, khong (không bán hàng), lung (chưa rõ), rỗng (chưa chấm)
    sanPham: b.sp_claude || '',
    canNang: b.can_nang > 0 ? b.can_nang : null, // kg, Claude ước từ mô tả
    tuKhoa: b.tu_khoa.map((tu) => ({ tu, nghia: nghiaTuKhoa[tu] || '' })),
    lanDau: b.lan_dau_thay,
    lanCuoi: b.lan_cuoi_thay,
  }));
  const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '');
  const noiDung = 'window.SAN_HANG_DOUYIN = ' + json({ ds, thongTin: { ...thongTin, capNhat: gioVN(), nhan: NHAN_DOUYIN } }) + ';\n';
  const tam = FILE_DU_LIEU_DOUYIN + '.tam';
  fs.writeFileSync(tam, noiDung);
  fs.renameSync(tam, FILE_DU_LIEU_DOUYIN);
}

const lienKet = (text, url) => (url ? { text, hyperlink: url } : '');

export async function xuatExcelDouyin(dsDat, nghiaTuKhoa) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'San hang win';
  const ws = wb.addWorksheet('Douyin nhiều like', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'Hạng', key: 'hang', width: 6 },
    { header: 'Ảnh', key: 'anh', width: 12 },
    { header: 'Điểm', key: 'diem', width: 7 },
    { header: 'Nhãn', key: 'nhan', width: 11 },
    { header: 'Lượt thích', key: 'like', width: 11 },
    { header: 'Lượt lưu', key: 'luu', width: 10 },
    { header: 'Chia sẻ', key: 'cs', width: 9 },
    { header: 'Bình luận', key: 'bl', width: 10 },
    { header: 'Like mỗi ngày', key: 'lnd', width: 10 },
    { header: 'Ngày đăng', key: 'dang', width: 11 },
    { header: 'Ngành', key: 'nganh', width: 11 },
    { header: 'Claude lọc', key: 'claude', width: 18 },
    { header: 'Mô tả (dịch tiếng Việt)', key: 'vi', width: 45 },
    { header: 'Mô tả gốc', key: 'goc', width: 40 },
    { header: 'Tác giả', key: 'tg', width: 16 },
    { header: 'Fan', key: 'fan', width: 10 },
    { header: 'Xem trên Douyin', key: 'link', width: 15 },
    { header: 'Từ khóa tìm thấy', key: 'tk', width: 26 },
    { header: 'Phát hiện lần đầu', key: 'dau', width: 12 },
    { header: 'Thấy lần cuối', key: 'cuoi', width: 12 },
    { header: 'Mã video', key: 'id', width: 21 },
  ];
  dsDat.forEach((b, i) => {
    const row = ws.addRow({
      hang: i + 1,
      diem: b.diem,
      nhan: NHAN_DOUYIN[b.nhan],
      like: b.luot_thich,
      luu: b.luot_luu ?? '',
      cs: b.chia_se ?? '',
      bl: b.binh_luan ?? '',
      lnd: b.like_ngay ?? '',
      dang: ngayDang(b.ngay_dang),
      nganh: tenNgach(b.nganh),
      claude: b.loai_claude === 'sp' ? b.sp_claude || 'Bán hàng' : b.loai_claude === 'lung' ? 'Chưa rõ' : b.loai_claude === 'khong' ? 'Không bán hàng' : '',
      vi: rutGon(b.mo_ta_vi, 600),
      goc: rutGon(b.mo_ta, 600),
      tg: b.tac_gia,
      fan: b.so_fan ?? '',
      link: lienKet('Mở video', linkVideoDouyin(b.id)),
      tk: b.tu_khoa.map((t) => (nghiaTuKhoa[t] ? `${t} (${nghiaTuKhoa[t]})` : t)).join(', '),
      dau: b.lan_dau_thay,
      cuoi: b.lan_cuoi_thay,
      id: b.id,
    });
    row.height = 110;
    row.alignment = { vertical: 'top', wrapText: true };
    const c = row.getCell('link');
    if (c.value) c.font = { color: { argb: 'FF1F6FEB' }, underline: true };
    const f = fileAnhDouyin(b.id);
    if (fs.existsSync(f)) {
      try {
        const id = wb.addImage({ filename: f, extension: 'jpeg' });
        ws.addImage(id, { tl: { col: 1.08, row: row.number - 1 + 0.05 }, ext: { width: 72, height: 128 } });
      } catch {}
    }
  });
  const dau = ws.getRow(1);
  dau.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  dau.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF111827' } };
  dau.alignment = { vertical: 'middle', wrapText: true };
  dau.height = 32;
  ws.autoFilter = { from: 'A1', to: 'U1' };
  const tam = FILE_EXCEL + '.tam.xlsx';
  await wb.xlsx.writeFile(tam);
  fs.renameSync(tam, FILE_EXCEL);
}

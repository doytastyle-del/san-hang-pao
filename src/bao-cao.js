// Xuất danh sách bài win: file Excel (có ảnh + link bấm được) và trang HTML để lướt xem.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ExcelJS from 'exceljs';
import { GOC, THU_MUC, gioVN, hanVideo } from './tien-ich.js';
import { NHAN } from './cham-diem.js';
import { tenCacNganh } from './phan-loai.js';
import { luuBanDichQuangCao } from './csdl.js';
import { NUOC } from './tu-khoa-nuoc.js';

// ---------- Dịch bài nước ngoài sang tiếng Việt ----------
// Google Dịch (bản miễn phí của trình duyệt), tự nhận ngôn ngữ. Chỉ gửi chữ công khai của quảng cáo.
const UA_DICH = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
async function dichSangViet(chu) {
  const t = String(chu || '').trim().slice(0, 1500);
  if (!t) return '';
  const r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=vi&dt=t', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', 'User-Agent': UA_DICH },
    body: 'q=' + encodeURIComponent(t),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new Error(`Google Dịch trả lỗi ${r.status}`);
  const j = await r.json();
  return (j?.[0] || []).map((x) => x?.[0] || '').join('').trim();
}
const nghiMs = (ms) => new Promise((r) => setTimeout(r, ms));

/** Dịch tiêu đề, nội dung các bài win nước ngoài chưa có bản dịch (tối đa toiDa bài mỗi lần). Lỗi mạng thì để lần sau. */
export async function dichBaiNuocNgoai(db, dsBai, { toiDa = 200 } = {}) {
  const can = dsBai.filter((b) => b.quoc_gia && b.quoc_gia !== 'VN' && !b.noi_dung_vi && (b.noi_dung || b.tieu_de)).slice(0, toiDa);
  let n = 0;
  for (const b of can) {
    try {
      const [td, nd] = [await dichSangViet(b.tieu_de), await dichSangViet(b.noi_dung)];
      b.tieu_de_vi = td;
      b.noi_dung_vi = nd || td || ' ';
      luuBanDichQuangCao(db, [{ ad_id: b.ad_id, tieu_de_vi: td || null, noi_dung_vi: b.noi_dung_vi }]);
      n++;
    } catch {
      break;
    }
    await nghiMs(250);
  }
  return n;
}


// ---------- Tải ảnh về máy (link ảnh của Facebook hết hạn sau vài ngày) ----------

function loaiAnh(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50) return 'png';
  return null;
}

// Thu nhỏ ảnh về cạnh dài 400px (dùng công cụ sips có sẵn trên macOS) để file Excel nhẹ
const chayLenh = promisify(execFile);
async function thuNhoAnh(file) {
  try {
    await chayLenh('sips', ['-Z', '400', file]);
  } catch {}
}

export async function taiAnh(dsBai) {
  const canTai = dsBai.filter((b) => {
    b.anh_local = null;
    for (const duoi of ['jpeg', 'png']) {
      const f = path.join(THU_MUC.anh, `${b.ad_id}.${duoi === 'jpeg' ? 'jpg' : 'png'}`);
      if (fs.existsSync(f)) {
        b.anh_local = f;
        b.anh_loai = duoi;
        return false;
      }
    }
    return !!b.anh_url;
  });

  let i = 0;
  async function tho() {
    while (i < canTai.length) {
      const b = canTai[i++];
      try {
        const res = await fetch(b.anh_url, { signal: AbortSignal.timeout(20000) });
        if (!res.ok) continue;
        const buf = Buffer.from(await res.arrayBuffer());
        const loai = loaiAnh(buf);
        if (!loai) continue;
        const f = path.join(THU_MUC.anh, `${b.ad_id}.${loai === 'jpeg' ? 'jpg' : 'png'}`);
        fs.writeFileSync(f, buf);
        await thuNhoAnh(f);
        b.anh_local = f;
        b.anh_loai = loai;
      } catch {}
    }
  }
  await Promise.all(Array.from({ length: 6 }, tho));
  return canTai.filter((b) => b.anh_local).length;
}

// ---------- Excel ----------

const XANH = 'FF1F6FEB';
const lienKet = (text, url) => (url ? { text, hyperlink: url } : '');
const rutGon = (s, n) => {
  const t = (s || '').replace(/\s+\n/g, '\n').trim();
  return t.length > n ? t.slice(0, n) + '…' : t;
};

export async function xuatExcel(dsBai, pageCaMap, file) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'San hang win';

  // Sheet 1: Bài win
  const ws = wb.addWorksheet('Bài win', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'Hạng', key: 'hang', width: 6 },
    { header: 'Ảnh', key: 'anh', width: 17 },
    { header: 'Điểm', key: 'diem', width: 7 },
    { header: 'Nhãn', key: 'nhan', width: 15 },
    { header: 'Ngành', key: 'nganh', width: 14 },
    { header: 'Nước', key: 'nuoc', width: 12 },
    { header: 'Page', key: 'page', width: 24 },
    { header: 'Nội dung ads', key: 'noi_dung', width: 55 },
    { header: 'Bắt đầu chạy', key: 'ngay_bat_dau', width: 12 },
    { header: 'Chạy đến (FB xác nhận)', key: 'chay_den', width: 12 },
    { header: 'Số ngày chạy', key: 'so_ngay', width: 9 },
    { header: 'Số ads cùng nội dung', key: 'tong_ads', width: 10 },
    { header: 'Top lượt hiển thị', key: 'hang_hien_thi', width: 10 },
    { header: 'Link bài ads', key: 'link_bai', width: 14 },
    { header: 'Link page', key: 'link_page', width: 12 },
    { header: 'Tất cả ads của page', key: 'link_all', width: 14 },
    { header: 'Link đích (web/shop)', key: 'link_dich', width: 14 },
    { header: 'Từ khóa tìm thấy', key: 'tu_khoa', width: 22 },
    { header: 'Phát hiện lần đầu', key: 'lan_dau', width: 12 },
    { header: 'Thấy lần cuối', key: 'lan_cuoi', width: 12 },
    { header: 'ID thư viện', key: 'ad_id', width: 18 },
  ];

  dsBai.forEach((b, idx) => {
    const row = ws.addRow({
      hang: idx + 1,
      diem: b.diem,
      nhan: (b.moi_phat_hien ? '🆕 ' : '') + b.nhan,
      nganh: b.ten_nganh,
      nuoc: NUOC[b.quoc_gia || 'VN']?.ten || b.quoc_gia,
      hang_hien_thi: b.hang_hien_thi ? `#${b.hang_hien_thi}` : '',
      page: b.page_name + (b.la_page_ca_map ? `\n🦈 Page cá mập (${b.so_bai_win_cua_page} bài win)` : ''),
      noi_dung: rutGon([b.tieu_de, b.noi_dung].filter(Boolean).join('\n'), 600) +
        (b.noi_dung_vi && b.quoc_gia && b.quoc_gia !== 'VN' ? '\n\n[Dịch] ' + rutGon(b.noi_dung_vi, 600) : ''),
      ngay_bat_dau: b.ngay_bat_dau,
      chay_den: b.chay_den,
      so_ngay: b.so_ngay,
      tong_ads: b.tong_ads,
      link_bai: lienKet('Xem bài ads', b.link_bai_ads),
      link_page: lienKet('Mở page', b.page_url),
      link_all: lienKet('Xem tất cả ads', b.link_tat_ca_ads_page),
      link_dich: lienKet('Mở link', b.link_dich),
      tu_khoa: b.tu_khoa.join(', '),
      lan_dau: b.lan_dau_thay,
      lan_cuoi: b.lan_cuoi_thay,
      ad_id: b.ad_id,
    });
    row.height = 95;
    row.alignment = { vertical: 'top', wrapText: true };
    for (const k of ['link_bai', 'link_page', 'link_all', 'link_dich']) {
      const c = row.getCell(k);
      if (c.value) c.font = { color: { argb: XANH }, underline: true };
    }
    if (b.anh_local) {
      try {
        const id = wb.addImage({ filename: b.anh_local, extension: b.anh_loai });
        ws.addImage(id, { tl: { col: 1.08, row: row.number - 1 + 0.06 }, ext: { width: 112, height: 112 } });
      } catch {}
    }
  });

  const dauDe = ws.getRow(1);
  dauDe.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  dauDe.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF111827' } };
  dauDe.alignment = { vertical: 'middle', wrapText: true };
  dauDe.height = 32;
  ws.autoFilter = { from: 'A1', to: 'T1' };

  // Sheet 2: Page cá mập
  const wp = wb.addWorksheet('Page cá mập', { views: [{ state: 'frozen', ySplit: 1 }] });
  wp.columns = [
    { header: 'Hạng', key: 'hang', width: 6 },
    { header: 'Page', key: 'page', width: 34 },
    { header: 'Số bài win', key: 'so_bai_win', width: 10 },
    { header: 'Tổng ads trong các bài win', key: 'tong_ads', width: 14 },
    { header: 'Bài chạy lâu nhất (ngày)', key: 'lau_nhat', width: 14 },
    { header: 'Lượt thích page', key: 'likes', width: 12 },
    { header: 'Link page', key: 'link_page', width: 12 },
    { header: 'Tất cả ads đang chạy của page', key: 'link_all', width: 18 },
  ];
  pageCaMap.forEach((p, idx) => {
    const row = wp.addRow({
      hang: idx + 1,
      page: p.page_name,
      so_bai_win: p.so_bai_win,
      tong_ads: p.tong_ads,
      lau_nhat: p.bai_lau_nhat_ngay,
      likes: p.page_likes,
      link_page: lienKet('Mở page', p.page_url),
      link_all: lienKet('Xem tất cả ads', p.link_tat_ca_ads_page),
    });
    for (const k of ['link_page', 'link_all']) {
      const c = row.getCell(k);
      if (c.value) c.font = { color: { argb: XANH }, underline: true };
    }
  });
  const dauDeP = wp.getRow(1);
  dauDeP.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  dauDeP.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF111827' } };
  dauDeP.alignment = { vertical: 'middle', wrapText: true };
  dauDeP.height = 32;

  await wb.xlsx.writeFile(file);
}

// ---------- HTML ----------

// baiTruoc: { ma_nhom: tổng ads } của lần quét trước (null = chưa có lần trước để so)
export function xuatHtml(dsBai, pageCaMap, file, thongTin, baiTruoc = null) {
  const baiWin = dsBai.map((b) => ({
    id: b.ad_id,
    maNhom: b.ma_nhom,
    diem: b.diem,
    diemChiTiet: b.diem_chi_tiet,
    nhan: b.nhan,
    nganh: b.nganh,
    tenNganh: b.ten_nganh,
    hang: b.hang_hien_thi,
    moi: b.moi_phat_hien,
    page: b.page_name,
    pageId: b.page_id,
    pageLikes: b.page_likes,
    caMap: b.la_page_ca_map,
    soBaiPage: b.so_bai_win_cua_page,
    tieuDe: b.tieu_de,
    noiDung: rutGon(b.noi_dung, 1500),
    nuoc: b.quoc_gia || 'VN',
    tieuDeVi: b.tieu_de_vi || '',
    noiDungVi: rutGon(String(b.noi_dung_vi || '').trim(), 1500),
    batDau: b.ngay_bat_dau,
    chayDen: b.chay_den,
    soNgay: b.so_ngay,
    tongAds: b.tong_ads,
    tongAdsTruoc: baiTruoc ? baiTruoc[b.ma_nhom] ?? 0 : null,
    video: b.co_video,
    videoUrl: b.video_url || '',
    videoHetHan: hanVideo(b.video_url),
    videoLuu: fs.existsSync(path.join(THU_MUC.ketQua, 'video', b.ad_id + '.mp4')) ? 'video/' + b.ad_id + '.mp4' : '',
    anh: b.anh_local ? 'anh/' + path.basename(b.anh_local) : '',
    anhGoc: b.anh_url || '',
    linkBai: b.link_bai_ads,
    linkPage: b.page_url,
    linkAll: b.link_tat_ca_ads_page,
    linkDich: b.link_dich,
    tuKhoa: b.tu_khoa,
    lanDau: b.lan_dau_thay,
    lanCuoi: b.lan_cuoi_thay,
  }));
  const pages = pageCaMap.map((p) => ({
    id: p.page_id,
    page: p.page_name,
    soBai: p.so_bai_win,
    tongAds: p.tong_ads,
    lauNhat: p.bai_lau_nhat_ngay,
    likes: p.page_likes,
    linkPage: p.page_url,
    linkAll: p.link_tat_ca_ads_page,
    nuoc: p.quoc_gia || 'VN',
  }));
  const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '');
  const nuoc = Object.fromEntries(Object.entries(NUOC).map(([ma, n]) => [ma, { ten: n.ten, co: n.co }]));
  const duLieu = { baiWin, pages, thongTin: { ...thongTin, capNhat: gioVN(), nhan: NHAN, nganh: tenCacNganh(), nuoc } };

  // Giao diện đọc từ thư mục giao-dien/ lúc xuất -> sửa giao diện không cần đụng tới máy săn
  const doc = (ten) => fs.readFileSync(path.join(GOC, 'giao-dien', ten), 'utf8');
  // Phông chữ (giao-dien/phong-chu/) nhúng thẳng vào trang: mở file trực tiếp hay qua máy chủ đều đúng phông.
  // Thiếu file phông thì để nguyên, trang dùng phông hệ thống.
  const nhungPhong = (css) =>
    css.replace(/url\("phong-chu\/([\w-]+\.ttf)"\)/g, (cu, ten) => {
      try {
        return `url("data:font/ttf;base64,${fs.readFileSync(path.join(GOC, 'giao-dien', 'phong-chu', ten)).toString('base64')}")`;
      } catch {
        return cu;
      }
    });
  // Dùng hàm thay thế để ký tự "$" trong nội dung ads không bị hiểu nhầm
  const html = doc('index.html')
    .replace('/*__CSS__*/', () => nhungPhong(doc('app.css')))
    .replace('/*__DU_LIEU__*/', () => 'window.SAN_HANG = ' + json(duLieu) + ';')
    .replace('/*__JS__*/', () => doc('app.js'));
  fs.writeFileSync(file, html);
}

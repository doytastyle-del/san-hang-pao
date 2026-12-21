/* Săn hàng win: trang tổng quan bài win kiểu "dashboard một màn hình".
   Chạy được cả khi mở file trực tiếp lẫn qua máy chủ nội bộ. Không dùng thư viện ngoài. */
(function () {
  'use strict';

  var DL = window.SAN_HANG || { baiWin: [], pages: [], thongTin: {} };
  var TT = DL.thongTin || {};
  var DL_TIK = null; // bản này không có máy săn TikTok
  var TTK = (DL_TIK && DL_TIK.thongTin) || {};
  var DL_DY = window.SAN_HANG_DOUYIN || null; // máy săn Douyin ghi riêng ra douyin.js
  var TDY = (DL_DY && DL_DY.thongTin) || {};
  var DL_SP = null; // bản này không có máy săn 1688
  var TSP = (DL_SP && DL_SP.thongTin) || {};
  var QUA_HTTP = /^https?:$/.test(location.protocol);
  var KHOA_LOC = 'san-hang-bo-loc-v3';
  var KHOA_DAU = 'san-hang-danh-dau';
  var KHOA_LOC_TIK = 'san-hang-bo-loc-tiktok-v2'; // v2: video Đề xuất (v1 là quảng cáo Trung tâm sáng tạo)
  var KHOA_LOC_DY = 'san-hang-bo-loc-douyin-v1';
  var KHOA_LOC_SP = 'san-hang-bo-loc-1688-v1';
  var MOI_LAN = 300;

  // ---------- Biểu tượng (nét kiểu lucide, vẽ tay bằng SVG) ----------
  var IC = {
    tieuDe: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    cup: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    lua: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    nha: '<path d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/>',
    thuoc: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
    cuaHang: '<path d="M3 9 5 4h14l2 5"/><path d="M3 9v1a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9"/><path d="M5 12.5V20h14v-7.5"/><path d="M10 20v-4h4v4"/>',
    kinhLup: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    thich: '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>',
    tai: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    taiLai: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    ngoai: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    dau: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    gui: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    timAnh: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/><path d="m16 16-1.9-1.9"/>',
    dong: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    phat: '<path d="M6 3l14 9-14 9V3z"/>',
    lich: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    lop: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
    cot: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    trang: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v5h5"/><path d="M8 13h8M8 17h5"/>',
    anh: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    phim: '<rect x="2" y="2" width="20" height="20" rx="2.18"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>',
    caiDat: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3"/><path d="M14 2v4M8 10v4M16 18v4"/>',
    dung: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
    cong: '<path d="M12 5v14M5 12h14"/>',
    phai: '<path d="m9 18 6-6-6-6"/>',
    thung: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    xong: '<path d="M20 6 9 17l-5-5"/>',
    canhBao: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
    tim: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    binhLuan: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    chiaSe: '<path d="m15 14 5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/>',
    nhac: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    tien: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    nhanBan: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    nguoi: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    khoa: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    sao: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
    tocDo: '<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>',
    lamVideo: '<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.4 3.1 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    kho: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
    claude: '<path d="M9.94 15.5a2 2 0 0 0-1.44-1.44l-6.13-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96l-6.14 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0Z"/><path d="M20 3v4M22 5h-4"/>',
    thuMuc: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    dongHo: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lienKet: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    mat: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>'
  };
  function ic(ten, them) {
    return '<span class="ic' + (them ? ' ' + them : '') + '" aria-hidden="true"><svg viewBox="0 0 24 24">' + IC[ten] + '</svg></span>';
  }

  // ---------- Định dạng số kiểu VN (theo bộ mẫu: bảng hiện số đầy đủ, dấu phẩy ngăn nghìn) ----------
  function so(n) { return n == null || !isFinite(n) ? '—' : Math.round(n).toLocaleString('en-US'); }
  function phanTram(v) { return v == null || !isFinite(v) ? '—' : v.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%'; }
  function ngayDu(s) {
    if (!s) return '—';
    var p = String(s).slice(0, 10).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(s);
  }
  function ngayNgan(s) { var d = ngayDu(s); return d.length === 10 ? d.slice(0, 5) : d; }
  function gioNgay(s) {
    if (!s) return '';
    var t = String(s);
    return t.length >= 16 ? t.slice(11, 16) + ' ' + ngayDu(t) : ngayDu(t);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function boDau(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
  }
  // Emoji trong tiêu đề ads làm bảng rối mắt: chỉ bỏ ở tên hiển thị, nội dung gốc giữ nguyên
  var RE_EMOJI = /[\u{1F1E6}-\u{1F1FF}\p{Extended_Pictographic}️‍⃣]/gu;
  function boEmoji(s) { return String(s || '').replace(RE_EMOJI, '').replace(/\s{2,}/g, ' ').trim(); }
  function dongDau(s) {
    var t = String(s || '').split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean)[0] || '';
    return t.length > 140 ? t.slice(0, 137) + '…' : t;
  }
  function $(sel) { return document.querySelector(sel); }
  function docLuu(k, macDinh) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : macDinh; } catch (e) { return macDinh; }
  }
  function ghiLuu(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* chế độ riêng tư */ } }
  // Gửi lệnh lên máy chủ trên máy tính. Đầu báo X-San-Hang để máy chủ biết lệnh đến từ chính trang này.
  function goiApi(duong, than) {
    return fetch(duong, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-San-Hang': '1' },
      body: JSON.stringify(than || {})
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(d.loi || 'Máy chủ báo lỗi ' + r.status);
        return d;
      });
    });
  }
  function phut(giay) {
    if (giay == null || !isFinite(giay)) return '—';
    var p = Math.round(giay / 60);
    if (p < 1) return 'dưới 1 phút';
    return p < 60 ? p + ' phút' : Math.floor(p / 60) + ' giờ ' + (p % 60 ? p % 60 + ' phút' : '');
  }
  function gioPhut(ms) {
    if (!ms) return '';
    var d = new Date(ms);
    function hai(n) { return (n < 10 ? '0' : '') + n; }
    return hai(d.getHours()) + ':' + hai(d.getMinutes()) + ' ' + hai(d.getDate()) + '/' + hai(d.getMonth() + 1);
  }
  // "YYYY-MM-DD HH:mm:ss" giờ Việt Nam -> mốc thời gian
  function msGioVN(s) {
    var m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})/.exec(String(s || ''));
    return m ? Date.parse(m[1] + 'T' + m[2] + '+07:00') : 0;
  }

  // ---------- So với lần quét trước (▲/▼) ----------
  // Lần trước thiếu số thì không so. Lần trước = 0 mà lần này > 0 thì ghi "mới".
  function soSanh(nay, truoc, xau) {
    if (nay == null || truoc == null || !isFinite(nay) || !isFinite(truoc)) return null;
    if (truoc === 0) return nay > 0 ? { chu: 'mới', lop: 'moi', mui: '' } : null;
    var v = (nay - truoc) / Math.abs(truoc) * 100;
    if (Math.abs(v) < 0.05) return { chu: 'không đổi', lop: 'khong-doi', mui: '' };
    var tot = xau ? v < 0 : v > 0;
    return { chu: Math.abs(v).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%', lop: tot ? 'tot' : 'xau', mui: v > 0 ? '▲' : '▼' };
  }
  function dongSoSanh(s, gon) {
    if (!s) return '';
    if (gon === 'o' && s.lop === 'khong-doi') return ''; // trong ô bảng: chỉ hiện khi có thay đổi
    return '<span class="ss ' + s.lop + '">' + (s.mui ? s.mui + ' ' : '') + s.chu +
      (gon || s.lop === 'moi' ? '' : '<span class="ss-chu"> so với lần quét trước</span>') + '</span>';
  }

  // ---------- Chuẩn bị dữ liệu ----------
  var NHAN_MA = {};
  Object.keys(TT.nhan || {}).forEach(function (k) { NHAN_MA[TT.nhan[k]] = k; });
  var TEN_NHAN = { moi: 'Mới win', dang: 'Đang win', lau: 'Win lâu dài' };
  var MUC_NHAN = { moi: 'tot', dang: 'xanh', lau: 'trong' };
  // Ngách săn: máy chủ ghi ra ngach.js (ngách có sẵn + ngách anh tự thêm ở Trung tâm săn)
  var NGACH = ((window.SAN_HANG_NGACH && window.SAN_HANG_NGACH.ngach) || [
    { ma: 'gia-dung', ten: 'Gia dụng nhà cửa', tenNgan: 'Gia dụng', mau: 'xanh', bat: true },
    { ma: 'tpcn', ten: 'Thực phẩm chức năng', tenNgan: 'TPCN', mau: 'tim', bat: true }
  ]).slice();
  var TEN_NGANH = {}, TEN_NGANH_DAI = {}, MUC_NGANH = {};
  // Màu cột biểu đồ, ô số theo màu ngách (cùng bảng với nhãn .nhan.<màu>)
  var MAU_COT = { xanh: '#059669', tim: '#7c3aed', hong: '#db2777', cam: '#ea580c', ngoc: '#0d9488', troi: '#0284c7', la: '#65a30d', nau: '#a16207' };
  var MAU_KPI = { xanh: '#0891b2', tim: '#7c3aed', hong: '#db2777', cam: '#ea580c', ngoc: '#0d9488', troi: '#0284c7', la: '#65a30d', nau: '#a16207' };
  var ICON_NGANH = { 'gia-dung': 'nha', tpcn: 'thuoc', 'my-pham': 'sao', 'me-be': 'nguoi', 'cong-nghe': 'tocDo', massage: 'tim' };
  function napNgach(ds) {
    NGACH = ds.slice(); TEN_NGANH = {}; TEN_NGANH_DAI = {}; MUC_NGANH = {};
    NGACH.forEach(function (n) { TEN_NGANH[n.ma] = n.tenNgan || n.ten; TEN_NGANH_DAI[n.ma] = n.ten; MUC_NGANH[n.ma] = n.mau; });
  }
  napNgach(NGACH);
  function mauNganh(ma, bang) { return (bang || MAU_COT)[MUC_NGANH[ma]] || '#94a3b8'; }
  function tenNganhNgan(ma) { return TEN_NGANH[ma] || 'Khác'; }
  // Viết thường trong câu ("13 gia dụng"), giữ nguyên tên viết tắt ("TPCN")
  function tenNganhThuong(ma) { var t = tenNganhNgan(ma); return t === t.toUpperCase() ? t : t.toLowerCase(); }
  // Tên trên ô số: tên đầy đủ nếu vừa ô, dài quá thì tên ngắn
  function tenKpiNganh(ma) { var t = TEN_NGANH_DAI[ma] || 'Khác'; return t.length > 13 ? tenNganhNgan(ma) : t; }
  function thuTuNganh() { var t = {}; NGACH.forEach(function (n, i) { t[n.ma] = i; }); return function (k) { return t[k] == null ? 99 : t[k]; }; }
  // Các ngành có hàng trong danh sách, nhiều nhất trước (ngách đang bật mà chưa có hàng thì xếp sau, số 0)
  function xepNganh(ds, chiCo) {
    var dem = {};
    ds.forEach(function (b) { dem[b.nganh] = (dem[b.nganh] || 0) + 1; });
    var ma = Object.keys(dem);
    if (!chiCo) NGACH.forEach(function (n) { if (n.bat && ma.indexOf(n.ma) < 0) ma.push(n.ma); });
    var tt = thuTuNganh();
    return ma.map(function (k) { return { ma: k, n: dem[k] || 0 }; }).sort(function (a, b) { return b.n - a.n || tt(a.ma) - tt(b.ma); });
  }
  // Nút lọc ngành: "Mọi ngành" + mỗi ngành đang có hàng (giữ cả ngành đang chọn dù đã hết hàng)
  function nutNganh(dem, chon) {
    var ma = Object.keys(dem).filter(function (k) { return k !== 'tat-ca' && dem[k]; });
    if (chon && chon !== 'tat-ca' && ma.indexOf(chon) < 0) ma.push(chon);
    var tt = thuTuNganh();
    ma.sort(function (a, b) { return tt(a) - tt(b); });
    return [{ gt: 'tat-ca', ten: 'Mọi ngành', dem: dem['tat-ca'] || 0 }].concat(ma.map(function (k) { return { gt: k, ten: esc(tenNganhNgan(k)), dem: dem[k] || 0 }; }));
  }
  // Hai ô số theo ngách nhiều hàng nhất
  function kpiNganh(ds, phu) {
    return xepNganh(ds).slice(0, 2).map(function (x) {
      var cua = ds.filter(function (b) { return b.nganh === x.ma; });
      return kpi({ icon: ICON_NGANH[x.ma] || 'lop', mau: mauNganh(x.ma, MAU_KPI), ten: esc(tenKpiNganh(x.ma)), title: TEN_NGANH_DAI[x.ma] || 'Khác', giaTri: so(cua.length), phu: phu(cua) });
    }).join('');
  }
  // "gia dụng, TPCN": tên ngắn các ngách đang bật, dùng trong câu chữ
  function chuNgach(noi) {
    var ten = NGACH.filter(function (n) { return n.bat; }).map(function (n) {
      var t = n.tenNgan || n.ten;
      return t === t.toUpperCase() ? t : t.charAt(0).toLowerCase() + t.slice(1);
    });
    ten = ten.map(esc);
    if (!ten.length) return 'hàng đúng ngách';
    if (ten.length > 3) return ten.slice(0, 3).join(', ') + '…';
    return noi && ten.length > 1 ? ten.slice(0, -1).join(', ') + noi + ten[ten.length - 1] : ten.join(', ');
  }
  function nhanNganh(b) {
    return TEN_NGANH[b.nganh] ? '<span class="nhan ' + MUC_NGANH[b.nganh] + '">' + esc(TEN_NGANH_DAI[b.nganh]) + '</span>' : '';
  }
  function mucDiem(d) { return d >= 60 ? 'tot' : d >= 50 ? 'vua' : ''; }
  // Nước của bài (Thư viện quảng cáo nước nào). Video TikTok là Việt Nam, Douyin/1688 là Trung Quốc.
  var NUOC_TT = Object.assign({}, (TT && TT.nuoc) || {});
  if (!NUOC_TT.CN) NUOC_TT.CN = { ten: 'Trung Quốc', co: '🇨🇳' }; // video Douyin
  // Nước máy săn đang quét (Cài đặt › Nước quét): hiện nút lọc cả khi chưa có bài
  var NUOC_QUET = (TT && Array.isArray(TT.nuocQuet)) ? TT.nuocQuet : [];
  function nuocCua(b) { return b.nuoc || (b.dy || b.sp ? 'CN' : 'VN'); }
  function tenNuoc(ma) { return NUOC_TT[ma] ? NUOC_TT[ma].ten : ma === 'CN' ? 'Trung Quốc' : ma; }
  function coNuoc(b) {
    var ma = b.nuoc;
    if (!ma || ma === 'VN' || !NUOC_TT[ma]) return '';
    return '<span class="co-nuoc" title="Quảng cáo ở ' + esc(tenNuoc(ma)) + '" aria-label="' + esc(tenNuoc(ma)) + '">' + NUOC_TT[ma].co + '</span>';
  }
  // Nút lọc nước: nước có bài + nước đang quét (chưa có bài thì số 0). Chỉ một nước thì không cần lọc.
  // Lọc nước dạng ô xổ xuống (như ô Xếp): gọn một ô thay cho cả hàng nút
  function oNuoc(id, ds, chon) {
    if (!ds) return '';
    var dang = ds.filter(function (x) { return x.gt === chon; })[0] || ds[0];
    return '<label class="nut-xep" title="Lọc theo nước"><span>' + (chon === 'tat-ca' ? 'Nước: Mọi nước' : dang.ten) + '</span>' +
      '<select id="' + id + '" aria-label="Lọc theo nước">' + ds.map(function (x) {
        return '<option value="' + x.gt + '"' + (x.gt === chon ? ' selected' : '') + '>' + x.ten + ' (' + so(x.dem) + ')</option>';
      }).join('') + '</select></label>';
  }
  function nutNuoc(dem, chon, coCN) {
    var ma = Object.keys(dem).filter(function (k) { return k !== 'tat-ca' && dem[k] && NUOC_TT[k]; });
    NUOC_QUET.forEach(function (k) { if (ma.indexOf(k) < 0 && NUOC_TT[k]) ma.push(k); });
    if (coCN && ma.indexOf('CN') < 0) ma.push('CN');
    if (chon !== 'tat-ca' && ma.indexOf(chon) < 0 && NUOC_TT[chon]) ma.push(chon);
    if (ma.length < 2 && chon === 'tat-ca') return null;
    var thu = NUOC_QUET.concat(['CN']);
    ma.sort(function (a, b) { return (a === 'VN' ? -1 : b === 'VN' ? 1 : 0) || (dem[b] || 0) - (dem[a] || 0) || thu.indexOf(a) - thu.indexOf(b); });
    return [{ gt: 'tat-ca', ten: 'Mọi nước', dem: dem['tat-ca'] || 0 }].concat(ma.map(function (k) {
      return { gt: k, ten: NUOC_TT[k].co + ' ' + NUOC_TT[k].ten, dem: dem[k] || 0 };
    }));
  }

  var BAI = (DL.baiWin || []).map(function (b) {
    var nhan = NHAN_MA[b.nhan] || (b.soNgay <= 30 ? 'moi' : b.soNgay <= 90 ? 'dang' : 'lau');
    // Bài nước ngoài: tên lấy theo bản dịch tiếng Việt
    var ten = boEmoji(b.tieuDeVi) || boEmoji(dongDau(b.noiDungVi)) || boEmoji(b.tieuDe) || boEmoji(dongDau(b.noiDung)) || 'Bài không có chữ';
    var tk = Array.isArray(b.tuKhoa) ? b.tuKhoa : String(b.tuKhoa || '').split('|').filter(Boolean);
    return Object.assign({}, b, {
      nhanMa: nhan,
      ten: ten,
      nuoc: b.nuoc || 'VN',
      tuKhoa: tk,
      likes: b.pageLikes || 0,
      timKiem: boDau([ten, b.page, b.noiDung, b.noiDungVi || '', b.tieuDe || '', tk.join(' '), b.nuoc && b.nuoc !== 'VN' && TT.nuoc && TT.nuoc[b.nuoc] ? TT.nuoc[b.nuoc].ten : ''].join(' '))
    });
  });
  // Mã ngắn W-xxxxxx: 6 số cuối của mã ads, kéo dài nếu trùng
  (function () {
    var dem = {};
    BAI.forEach(function (b) { var k = String(b.id).slice(-6); dem[k] = (dem[k] || 0) + 1; });
    BAI.forEach(function (b) {
      var id = String(b.id), n = 6;
      while (dem[id.slice(-n)] > 1 && n < id.length) n += 2;
      b.ma = 'W-' + id.slice(-n);
    });
  })();
  var PAGES = (DL.pages || []).map(function (p) { return Object.assign({}, p, { likes: p.likes || 0 }); });
  var TEN_PAGE = {};
  PAGES.forEach(function (p) { TEN_PAGE[p.id] = p.page; });
  BAI.forEach(function (b) { if (!TEN_PAGE[b.pageId]) TEN_PAGE[b.pageId] = b.page; });

  var KHOANG_NGAY = [
    { ten: '7–14', tu: 7, den: 14 },
    { ten: '15–30', tu: 15, den: 30 },
    { ten: '31–60', tu: 31, den: 60 },
    { ten: '61–90', tu: 61, den: 90 },
    { ten: '91–180', tu: 91, den: 180 },
    { ten: '>180', tu: 181, den: Infinity }
  ];

  // Ngưỡng số ads nhân bản (thay cho lượt thích bài mà Facebook không công khai):
  // máy săn đã bỏ bài dưới mức cấu hình; trên trang có thể nâng thêm
  var NB_GOC = TT.nhanBanToiThieu || 1;
  var MUC_NB = [1, 2, 3, 5, 10, 20, 50].filter(function (x) { return x >= NB_GOC; });
  if (MUC_NB[0] !== NB_GOC) MUC_NB.unshift(NB_GOC);

  // ---------- Trạng thái ----------
  var macDinh = { nguong: NB_GOC, nhan: 'tat-ca', nganh: 'tat-ca', nuoc: 'tat-ca', dau: false, tim: '', xep: 'diem', giam: true, pageId: '', tuKhoa: '', khoang: -1 };
  var tt = Object.assign({}, macDinh, docLuu(KHOA_LOC, {}));
  tt.tim = ''; tt.pageId = ''; tt.tuKhoa = ''; tt.khoang = -1; tt.dau = false;
  // Mở trang là xem tất cả: không giữ lọc ngành, nhãn, nước của lần trước (dễ tưởng "Tất cả" mà đang lọc)
  tt.nhan = 'tat-ca'; tt.nganh = 'tat-ca'; tt.nuoc = 'tat-ca';
  if (MUC_NB.indexOf(tt.nguong) < 0) tt.nguong = macDinh.nguong;
  var xepPage = { k: 'soBai', giam: true };
  var soHien = MOI_LAN;
  var dangMo = null;
  function luuLoc() { ghiLuu(KHOA_LOC, { nguong: tt.nguong, nhan: tt.nhan, nganh: tt.nganh, nuoc: tt.nuoc, xep: tt.xep, giam: tt.giam }); }

  // Bài/page sau khi áp ngưỡng số ads nhân bản (mọi khối trên trang dùng chung tập này)
  var BAI_L = [], PAGE_L = [];
  function apNguong() {
    BAI_L = BAI.filter(function (b) { return b.tongAds >= tt.nguong; });
    if (tt.nguong === NB_GOC) { PAGE_L = PAGES; return; }
    var con = {};
    BAI_L.forEach(function (b) { con[b.pageId] = true; });
    PAGE_L = PAGES.filter(function (p) { return con[p.id]; });
  }
  // Chỉ so với lần quét trước khi đang xem đúng ngưỡng như lúc quét (cùng cách đếm)
  function coSoSanh() { return !!TT.soVoi && tt.nguong === NB_GOC; }

  // ---------- Dữ liệu TikTok (video máy săn lướt thấy ở mục Đề xuất) ----------
  var TEN_NHAN_TIK = { bung: 'Bùng nổ', viral: 'Viral', dat: 'Đạt chuẩn' };
  var MUC_NHAN_TIK = { bung: 'tot', viral: 'xanh', dat: 'trong' };
  function boHashtag(s) { var t = String(s || '').replace(/#[^\s#]+/g, ' ').replace(/\s{2,}/g, ' ').trim(); return t || String(s || '').trim(); }
  var TIK = ((DL_TIK && DL_TIK.thongTin && DL_TIK.thongTin.nguon === 'de-xuat' && DL_TIK.ds) || []).map(function (b) {
    var tag = Array.isArray(b.hashtag) ? b.hashtag : [];
    var ten = boEmoji(boHashtag(dongDau(b.moTa))) || (tag.length ? '#' + tag.slice(0, 3).join(' #') : 'Video không có mô tả');
    return Object.assign({}, b, {
      tik: true,
      ten: ten,
      hashtag: tag,
      ma: 'T-' + String(b.id).slice(-6),
      timKiem: boDau([b.moTa, b.sanPham, b.tacGia, b.tacGiaId, tag.join(' ')].join(' '))
    });
  });
  var CHI_SO_TIK = {};
  TIK.forEach(function (b, i) { CHI_SO_TIK[b.id] = i; });
  var LIKE_GOC_TIK = TTK.likeToiThieu || 0;
  var MUC_LIKE_TIK = [LIKE_GOC_TIK, 1000, 5000, 10000, 20000, 50000].filter(function (x, i, a) { return x >= LIKE_GOC_TIK && a.indexOf(x) === i; });
  var tk = Object.assign({ nguong: LIKE_GOC_TIK, nhan: 'tat-ca', nganh: 'tat-ca', xep: 'diem', hienKhong: false }, docLuu(KHOA_LOC_TIK, {}), { dau: false, tim: '', khoang: -1, k2: -1, nhom: '', nhan: 'tat-ca', nganh: 'tat-ca' });
  if (MUC_LIKE_TIK.indexOf(tk.nguong) < 0) tk.nguong = LIKE_GOC_TIK;
  function luuLocTik() { ghiLuu(KHOA_LOC_TIK, { nguong: tk.nguong, nhan: tk.nhan, nganh: tk.nganh, xep: tk.xep, hienKhong: tk.hienKhong }); }
  var TIK_L = [];
  // Video Claude thấy không bán hàng (giải trí, vlog...) ẩn khỏi mọi màn, trừ khi anh bấm hiện lại
  // Ẩn sản phẩm Claude ước nặng hơn mức trong Cài đặt (0 là không ẩn). Nhớ trong máy để lần mở sau lọc ngay.
  var KHOA_CAN_NANG = 'san-hang-can-nang-toi-da';
  var CAN_NANG_MAX = Number(docLuu(KHOA_CAN_NANG, 0)) || 0;
  function quaNang(b) { return CAN_NANG_MAX > 0 && b.canNang > CAN_NANG_MAX; }
  function datCanNangMax(v) {
    v = Number(v) || 0;
    if (v === CAN_NANG_MAX) return false;
    CAN_NANG_MAX = v; ghiLuu(KHOA_CAN_NANG, v);
    return true;
  }
  function chuKg(kg) { return '~' + String(kg < 1 ? Math.round(kg * 1000) + ' g' : (Math.round(kg * 10) / 10).toString().replace('.', ',') + ' kg'); }
  function apNguongTik() { TIK_L = TIK.filter(function (b) { return b.like >= tk.nguong && (tk.hienKhong || b.loai !== 'khong') && !quaNang(b); }); }

  // ---------- Dữ liệu Douyin ----------
  var DY = ((DL_DY && DL_DY.ds) || []).map(function (b) {
    var tkh = Array.isArray(b.tuKhoa) ? b.tuKhoa : [];
    var tag = Array.isArray(b.hashtag) ? b.hashtag : [];
    var ten = boEmoji(dongDau(b.moTaVi)) || boEmoji(boHashtag(dongDau(b.moTa))) || (tag.length ? '#' + tag.slice(0, 3).join(' #') : 'Video không có mô tả');
    return Object.assign({}, b, {
      dy: true,
      ten: ten,
      tuKhoa: tkh,
      hashtag: tag,
      ma: 'D-' + String(b.id).slice(-6),
      timKiem: boDau([b.moTaVi, b.moTa, b.sanPham, b.tacGia, tag.join(' '), tkh.map(function (x) { return x.tu + ' ' + x.nghia; }).join(' ')].join(' '))
    });
  });
  var CHI_SO_DY = {};
  DY.forEach(function (b, i) { CHI_SO_DY[b.id] = i; });
  var LIKE_GOC_DY = TDY.likeToiThieu || 0;
  var MUC_LIKE_DY = [LIKE_GOC_DY, 5000, 10000, 20000, 50000, 100000].filter(function (x, i, a) { return x >= LIKE_GOC_DY && a.indexOf(x) === i; });
  var dy = Object.assign({ nguong: LIKE_GOC_DY, nhan: 'tat-ca', nganh: 'tat-ca', xep: 'diem', hienKhong: false }, docLuu(KHOA_LOC_DY, {}), { dau: false, tim: '', khoang: -1, k2: -1, nhom: '', nhan: 'tat-ca', nganh: 'tat-ca' });
  if (MUC_LIKE_DY.indexOf(dy.nguong) < 0) dy.nguong = LIKE_GOC_DY;
  function luuLocDy() { ghiLuu(KHOA_LOC_DY, { nguong: dy.nguong, nhan: dy.nhan, nganh: dy.nganh, xep: dy.xep, hienKhong: dy.hienKhong }); }
  var DY_L = [];
  function apNguongDy() { DY_L = DY.filter(function (b) { return b.like >= dy.nguong && (dy.hienKhong || b.loai !== 'khong') && !quaNang(b); }); }

  // ---------- Dữ liệu 1688 ----------
  var SP = ((DL_SP && DL_SP.ds) || []).map(function (b) {
    var tkh = Array.isArray(b.tuKhoa) ? b.tuKhoa : [];
    return Object.assign({}, b, {
      sp: true,
      ten: boEmoji(dongDau(b.ten)) || 'Sản phẩm không có tên',
      tenDay: boEmoji(b.ten) || 'Sản phẩm không có tên',
      tuKhoa: tkh,
      ma: 'S-' + String(b.id).slice(-6),
      timKiem: boDau([b.ten, b.tenGoc, tkh.map(function (x) { return x.tu + ' ' + x.nghia; }).join(' ')].join(' '))
    });
  });
  var CHI_SO_SP = {};
  SP.forEach(function (b, i) { CHI_SO_SP[b.id] = i; });
  var BAN_GOC_SP = TSP.daBanToiThieu || 0;
  var MUC_BAN_SP = [BAN_GOC_SP, 10000, 50000, 100000, 500000, 1000000].filter(function (x, i, a) { return x >= BAN_GOC_SP && a.indexOf(x) === i; });
  var GIA_DEP = Array.isArray(TSP.giaVonDep) ? TSP.giaVonDep : [20000, 150000];
  var sp = Object.assign({ nguong: BAN_GOC_SP, nganh: 'tat-ca', gia: 'tat-ca', xep: 'diem' }, docLuu(KHOA_LOC_SP, {}), { dau: false, tim: '', khoang: -1, k2: -1, nhom: '', nganh: 'tat-ca', gia: 'tat-ca' });
  if (MUC_BAN_SP.indexOf(sp.nguong) < 0) sp.nguong = BAN_GOC_SP;
  function luuLocSp() { ghiLuu(KHOA_LOC_SP, { nguong: sp.nguong, nganh: sp.nganh, gia: sp.gia, xep: sp.xep }); }
  var SP_L = [];
  function apNguongSp() { SP_L = SP.filter(function (b) { return b.daBan >= sp.nguong && !quaNang(b); }); }
  // Giá nhập so với khoảng giá vốn đẹp để bán COD: re | hop | dat
  function mucGia(b) { return b.giaVnd == null ? '' : b.giaVnd < GIA_DEP[0] ? 're' : b.giaVnd > GIA_DEP[1] ? 'dat' : 'hop'; }
  function tienNgan(v) {
    if (v == null || !isFinite(v)) return '—';
    if (v >= 1e6) return (Math.round(v / 1e5) / 10).toLocaleString('vi-VN') + ' tr';
    if (v >= 1000) return so(Math.round(v / 1000)) + 'k';
    return so(Math.round(v)) + 'đ';
  }
  function giaTe(g) { return g == null ? '—' : '¥' + Number(g).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  var TEN_NHAN_SP = { bung: 'Bán cực chạy', chay: 'Bán chạy', dat: 'Đạt chuẩn' };
  var MUC_NHAN_SP = { bung: 'tot', chay: 'xanh', dat: 'trong' };

  // Ngày đăng (giây) -> "hôm nay", "hôm qua", "5 ngày trước"
  function ngayTruoc(giay) {
    if (!giay) return '';
    var n = Math.floor((Date.now() - giay * 1000) / 86400000);
    return n <= 0 ? 'hôm nay' : n === 1 ? 'hôm qua' : n + ' ngày trước';
  }
  function ngayGiay(giay) {
    if (!giay) return '—';
    return new Date(giay * 1000).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' });
  }
  function thoiLuong(g) {
    if (!g) return '';
    g = Math.round(g);
    return Math.floor(g / 60) + ':' + (g % 60 < 10 ? '0' : '') + (g % 60);
  }

  // ---------- Đánh dấu để test ----------
  var danhDau = docLuu(KHOA_DAU, {});
  function daDau(id) { return !!danhDau[id]; }
  function guiDanhDau(id, bat) {
    if (!QUA_HTTP) return;
    goiApi('api/danh-dau', { id: id, bat: bat })
      .then(function (d) { if (d && typeof d === 'object') { danhDau = d; ghiLuu(KHOA_DAU, danhDau); } })
      .catch(function () { baoNhanh('Không lưu được lên máy chủ, đã lưu tạm trong trình duyệt'); });
  }
  function taiDanhDau() {
    if (!QUA_HTTP) return;
    fetch('api/danh-dau').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || typeof d !== 'object') return;
      danhDau = d; ghiLuu(KHOA_DAU, danhDau);
      veLaiSauDanhDau();
    }).catch(function () {});
  }
  function veLaiSauDanhDau() {
    veBai();
    if (man === 'video') giuVideo('#man-video', veVideo);
    if (man === 'tiktok') giuVideo('#khoi-tiktok', veTiktok);
    if (man === 'douyin') giuVideo('#khoi-douyin', veDouyin);
    if (man === '1688') ve1688();
    if (dangMo) giuVideo('#chi-tiet', veNgan);
  }
  function batTatDau(id) {
    var bat = !danhDau[id];
    if (bat) danhDau[id] = { luc: new Date().toISOString() }; else delete danhDau[id];
    ghiLuu(KHOA_DAU, danhDau);
    guiDanhDau(id, bat);
    var b = timMuc(id);
    // Máy chủ tự lưu video của bài đã đánh dấu (link video Facebook sống vài ngày, TikTok vài giờ)
    var daLuu = b && (b.tik || b.dy) && b.videoLuu;
    baoNhanh(bat ? (QUA_HTTP && b && b.video && !daLuu ? 'Đã đánh dấu để test, video đang được lưu về máy' : 'Đã đánh dấu để test') : 'Đã bỏ đánh dấu');
    veLaiSauDanhDau();
  }

  // ---------- Menu trái + đầu trang ----------
  // Menu: Trung tâm săn · Video · Nhập tay · Kho · Facebook · Douyin · Cài đặt
  var MAN = [
    { k: 'trung-tam', ten: 'Trung tâm săn', tenNgan: 'Săn', icon: 'tieuDe', tieuDe: 'Trung tâm săn' },
    { k: 'video', ten: 'Video', tenNgan: 'Video', icon: 'phim', tieuDe: 'Video' },
    { k: 'nhap-tay', ten: 'Video nhập tay', tenNgan: 'Nhập tay', icon: 'lienKet', tieuDe: 'Video nhập tay' },
    { k: 'kho', ten: 'Kho video', tenNgan: 'Kho', icon: 'kho', tieuDe: 'Kho video' },
    { k: 'tong-quan', ten: 'Facebook', tenNgan: 'Facebook', icon: 'cot', tieuDe: 'Facebook · bài win quảng cáo' },
    { k: 'douyin', ten: 'Douyin', tenNgan: 'Douyin', icon: 'nhac', tieuDe: 'Douyin · video bán hàng' },
    { k: 'cai-dat', ten: 'Cài đặt', tenNgan: 'Cài đặt', icon: 'caiDat', tieuDe: 'Cài đặt máy săn' }
  ];
  // Mục "TikTok & Douyin" mở lại nền tảng xem lần trước (chưa xem thì nền nào đang có video)
  var KHOA_MAN_TD = 'san-hang-man-tiktok-douyin';
  var TEN_MAY = { fb: 'Thư viện QC', tiktok: 'TikTok', douyin: 'Douyin', 1688: '1688' };
  var CAC_MAY = ['fb', 'douyin'];
  var MAY_NICK = ['douyin']; // máy săn dùng nick đã đăng nhập
  function manTuDiaChi() {
    var h = location.hash.replace('#', '');
    return h === 'video' || h === 'nhap-tay' || h === 'kho' || h === 'cai-dat' || h === 'douyin' || h === 'trung-tam' ? h : 'tong-quan';
  }
  var man = manTuDiaChi();
  function thongTinMan(k) { for (var i = 0; i < MAN.length; i++) if (MAN[i].k === k) return MAN[i]; return MAN[0]; }
  // Máy săn của màn đang xem: nút Quét ở đầu trang điều khiển máy này
  function mayCuaMan() { return mayCua(man); }
  function mayCua(k) { return k === 'douyin' ? k : k === 'cai-dat' || k === 'trung-tam' || k === 'video' || k === 'nhap-tay' || k === 'kho' ? '' : 'fb'; }
  function manTd() { return 'douyin'; }

  // Menu trái: 6 mục phẳng, số hàng bên phải, chấm xanh khi máy săn của mục đó đang chạy
  function veNav() {
    var soVideo = BAI_L.filter(function (b) { return b.video; }).length + TIK_L.length + DY_L.length;
    var ds = [
      { m: thongTinMan('trung-tam'), dang: coMayChay() },
      { m: thongTinMan('video'), dem: soVideo },
      QUA_HTTP ? { m: thongTinMan('nhap-tay'), dem: TAY ? TAY.length : null, dang: tayCoViec(), cham: 'Đang tải video về máy' } : null,
      QUA_HTTP ? { m: thongTinMan('kho'), dem: khoDl ? khoDl.ds.length : null, dang: khoCoViec(), cham: 'Claude đang sửa video' } : null,
      { m: thongTinMan('tong-quan'), dem: BAI_L.length, may: ['fb'] },
      { m: thongTinMan('douyin'), dem: DY_L.length, may: ['douyin'] }
    ].filter(Boolean);
    function muc(x) {
      var m = x.m;
      var chon = x.chon != null ? x.chon : man === m.k;
      var dang = x.dang || (x.may || []).some(function (k) { var d = dlMay(k); return !!(d && d.dangChay); });
      return '<button type="button" class="tb-muc" data-man="' + m.k + '" aria-pressed="' + chon + '"' + (chon ? ' aria-current="page"' : '') + ' title="' + esc(m.ten) + '">' +
        ic(m.icon) + '<span class="tb-chu"><span class="chu-dai">' + m.ten + '</span><span class="chu-ngan">' + m.tenNgan + '</span></span>' +
        (dang ? '<span class="tb-cham" title="' + (x.cham || 'Máy săn đang chạy') + '"></span>' : '') +
        (x.dem != null ? '<span class="dem">' + so(x.dem) + '</span>' : '') + '</button>';
    }
    $('#nav-man').innerHTML = '<div class="tb-nhom">' + ds.map(muc).join('') + '</div>' +
      '<div class="tb-nhom tb-cuoi">' + muc({ m: thongTinMan('cai-dat') }) + '</div>';
  }
  // Nút chuyển TikTok | Douyin ở đầu màn "TikTok & Douyin"
  function nutNenTd() { return ''; }
  function veDau() {
    $('#tb-ten').innerHTML = ic('tieuDe') + '<span>Săn hàng win</span>';
    $('#tb-chan').textContent = '';
    $('#tieu-de').textContent = thongTinMan(man).tieuDe;
    veNav();
    // Mỗi mục một thẻ; dấu "·" do CSS thêm nên ẩn mục phụ trên điện thoại không để lại dấu thừa
    var phan = [];
    if (man === 'tiktok') {
      phan.push({ t: 'Lướt mục Đề xuất TikTok bằng nick', an: 'hep' });
      if (TTK.soVideoDaXet) phan.push({ t: so(TTK.soVideoDaXet) + ' video đã xét', an: true });
      if (TIK.length && (TTK.quetLuc || TTK.capNhat)) phan.push({ t: 'quét xong ' + gioNgay(TTK.quetLuc || TTK.capNhat) });
      phan.push({ t: 'video từ <b>' + so(tk.nguong) + ' lượt thích</b>' });
    } else if (man === 'douyin') {
      phan.push({ t: 'Lướt mục 推荐 (Đề xuất) Douyin bằng nick', an: 'hep' });
      if (TDY.soVideoDaXet) phan.push({ t: so(TDY.soVideoDaXet) + ' video đã xét', an: true });
      if (TDY.quetLuc || TDY.capNhat) phan.push({ t: 'quét xong ' + gioNgay(TDY.quetLuc || TDY.capNhat) });
      phan.push({ t: 'video từ <b>' + so(dy.nguong) + ' lượt thích</b>' });
    } else if (man === '1688') {
      phan.push({ t: 'Lướt bảng tin trang chủ 1688, lọc hàng bán chạy', an: 'hep' });
      if (TSP.soTrang) phan.push({ t: so(TSP.soTrang) + ' trang bảng tin', an: true });
      if (TSP.quetLuc || TSP.capNhat) phan.push({ t: 'quét xong ' + gioNgay(TSP.quetLuc || TSP.capNhat) });
      phan.push({ t: 'bán từ <b>' + so(sp.nguong) + '</b>' });
      if (TSP.tyGia) phan.push({ t: '¥1 ≈ ' + so(TSP.tyGia) + 'đ', an: true });
    } else if (man === 'video') {
      phan.push({ t: 'Video quảng cáo Facebook và video nhiều like Douyin', an: 'hep' });
      if (TT.quetLuc || TT.capNhat) phan.push({ t: 'Facebook quét ' + gioNgay(TT.quetLuc || TT.capNhat), an: true });
      if (TDY.quetLuc || TDY.capNhat) phan.push({ t: 'Douyin quét ' + gioNgay(TDY.quetLuc || TDY.capNhat), an: true });
      phan.push({ t: 'bấm ảnh để xem video ngay tại đây' });
    } else if (man === 'nhap-tay') {
      phan.push({ t: 'Dán link video Facebook, máy tự đọc và tải video về' }, { t: 'không cần đăng nhập', an: 'hep' });
    } else if (man === 'kho') {
      phan.push({ t: 'Video Claude đã sửa theo lệnh của anh' }, { t: 'bấm Duyệt video ở màn Video để gửi thêm', an: 'hep' });
    } else if (man === 'trung-tam') {
      var ngBat = (ngDl ? ngDl.ngach : NGACH).filter(function (n) { return n.bat; }).length;
      phan.push({ t: 'Chọn ngách, sửa từ khóa, cho máy săn tự chạy liên tục', an: 'hep' }, { t: '<b>' + so(ngBat) + ' ngách</b> đang săn' });
      if (td) phan.push({ t: td.bat ? 'chạy liên tục <b>đang bật</b>' : 'chạy liên tục đang tắt' });
    } else if (man === 'cai-dat') {
      demDnCu = demDangNhap();
      if (tabCd === 'tai-khoan') phan.push({ t: demDnCu ? '<b>' + demDnCu + '</b> tài khoản đã đăng nhập' : 'Tài khoản máy săn' });
      else phan.push({ t: 'Áp dụng từ lần quét sau' });
    } else {
      phan.push({ t: 'Thư viện quảng cáo Facebook', an: 'hep' }, { t: so(TT.soTuKhoa) + ' từ khóa' });
      if (TT.quetLuc || TT.capNhat) phan.push({ t: 'quét xong ' + gioNgay(TT.quetLuc || TT.capNhat) });
      if (coSoSanh()) phan.push({ t: 'so với lần quét ' + gioNgay(TT.soVoi.luc) });
      else phan.push({ t: TT.soVoi ? 'đổi ngưỡng nhân bản nên không so với lần trước' : 'chưa có lần quét trước để so', an: 'hep' });
      phan.push({ t: 'bài từ <b>' + so(tt.nguong) + ' ads nhân bản</b>' });
    }
    $('#ky').innerHTML = phan.map(function (x) { return '<span class="ky-muc' + (x.an ? ' an-dt' : '') + (x.an === 'hep' ? ' an-hep' : '') + '">' + x.t + '</span>'; }).join('');
    veNutQuet();
    var taiLai = '<button type="button" class="nut-trang nut-vuong" id="tai-lai" title="Tải lại" aria-label="Tải lại trang">' + ic('taiLai') + '</button>';
    if (man === 'trung-tam') {
      $('#cong-cu').innerHTML = QUA_HTTP
        ? '<label class="nut-trang nut-cong-tac" title="Máy săn tự chạy, nghỉ rồi chạy tiếp như người thật"><span>Chạy liên tục</span>' +
            '<input type="checkbox" role="switch" class="cong-tac" id="td-bat"' + (td && td.bat ? ' checked' : '') + (td ? '' : ' disabled') + '></label>' +
          '<button type="button" class="nut-trang nut-den" id="td-chay-het" title="Chạy ngay mọi máy săn đang bật tự chạy, không đợi hết giờ nghỉ">' + ic('phat', 'dac') + 'Quét tất cả ngay</button>'
        : '';
      return;
    }
    if (man === 'cai-dat') {
      $('#cong-cu').innerHTML = '<div class="nut-chuyen" role="group" aria-label="Cài đặt máy săn">' +
        ['fb', 'douyin', 'tai-khoan'].map(function (k) {
          return '<button type="button" data-tab-cd="' + k + '" aria-pressed="' + (tabCd === k) + '">' +
            ic(k === 'fb' ? 'cot' : k === 'tiktok' ? 'tim' : k === 'douyin' ? 'nhac' : k === '1688' ? 'cuaHang' : 'nguoi') + (TEN_MAY[k] || 'Tài khoản') + '</button>';
        }).join('') + '</div>';
      return;
    }
    if (man === 'video') { $('#cong-cu').innerHTML = taiLai; return; }
    if (man === 'kho' || man === 'nhap-tay') { $('#cong-cu').innerHTML = ''; return; }
    if (man === 'tiktok') {
      $('#cong-cu').innerHTML = nutNenTd() +
        '<label class="nut-trang nut-chon-like" title="Lượt thích của chính video trên TikTok">' +
          ic('tim') + '<span>Like ≥ ' + so(tk.nguong) + '</span>' +
          '<select id="nguong-like-tik" aria-label="Lượt thích tối thiểu của video TikTok">' +
            MUC_LIKE_TIK.map(function (x) { return '<option value="' + x + '"' + (x === tk.nguong ? ' selected' : '') + '>Từ ' + so(x) + ' lượt thích</option>'; }).join('') +
          '</select></label>' +
        (TIK.length ? '<a class="nut-trang" href="danh-sach-tiktok.xlsx" download>' + ic('tai') + ' Tải Excel</a>' : '') + taiLai;
      return;
    }
    if (man === 'douyin') {
      $('#cong-cu').innerHTML = nutNenTd() +
        '<label class="nut-trang nut-chon-like" title="Lượt thích của chính video trên Douyin">' +
          ic('tim') + '<span>Like ≥ ' + so(dy.nguong) + '</span>' +
          '<select id="nguong-like-dy" aria-label="Lượt thích tối thiểu của video Douyin">' +
            MUC_LIKE_DY.map(function (x) { return '<option value="' + x + '"' + (x === dy.nguong ? ' selected' : '') + '>Từ ' + so(x) + ' lượt thích</option>'; }).join('') +
          '</select></label>' +
        (DY.length ? '<a class="nut-trang" href="danh-sach-douyin.xlsx" download>' + ic('tai') + ' Tải Excel</a>' : '') + taiLai;
      return;
    }
    if (man === '1688') {
      $('#cong-cu').innerHTML =
        '<label class="nut-trang nut-chon-like" title="Số đã bán 1688 ghi trên sản phẩm (theo bậc: 5 K+, 100 K+, 1 triệu+)">' +
          ic('cuaHang') + '<span>Bán ≥ ' + so(sp.nguong) + '</span>' +
          '<select id="nguong-ban-sp" aria-label="Số đã bán tối thiểu của sản phẩm 1688">' +
            MUC_BAN_SP.map(function (x) { return '<option value="' + x + '"' + (x === sp.nguong ? ' selected' : '') + '>Đã bán từ ' + so(x) + '</option>'; }).join('') +
          '</select></label>' +
        (SP.length ? '<a class="nut-trang" href="danh-sach-1688.xlsx" download>' + ic('tai') + ' Tải Excel</a>' : '') + taiLai;
      return;
    }
    $('#cong-cu').innerHTML =
      '<label class="nut-trang nut-chon-like" title="Chỉ xem bài được chủ shop nhân bản từ chừng này ads cùng nội dung trở lên: dấu hiệu bài có lời, đang đổ tiền. Facebook không công khai lượt thích của bài quảng cáo.">' +
        ic('nhanBan') + '<span>Nhân bản ≥ ' + so(tt.nguong) + ' ads</span>' +
        '<select id="nguong-nb" aria-label="Số ads nhân bản tối thiểu">' +
          MUC_NB.map(function (x) { return '<option value="' + x + '"' + (x === tt.nguong ? ' selected' : '') + '>' + (x > 1 ? 'Từ ' + so(x) + ' ads nhân bản' : 'Mọi bài') + '</option>'; }).join('') +
        '</select></label>' +
      '<a class="nut-trang" href="danh-sach-bai-win.xlsx" download>' + ic('tai') + ' Tải Excel</a>' + taiLai;
  }

  // ---------- Ô số ----------
  function kpi(o) {
    var st = o.noi ? ' style="background:' + o.nen + ';border-color:' + o.mau + '55"' : '';
    return '<div class="kpi"' + st + (o.title ? ' title="' + esc(o.title) + '"' : '') + '>' +
      '<span class="kpi-icon" style="background:' + o.mau + '">' + ic(o.icon) + '</span>' +
      '<div class="kpi-noi">' +
        '<p class="kpi-ten"><span class="kpi-icon-nho" style="background:' + o.mau + '">' + ic(o.icon) + '</span><span>' + o.ten + '</span></p>' +
        '<p class="kpi-so">' + o.giaTri + '</p>' +
        (o.phu ? '<p class="kpi-phu">' + o.phu + '</p>' : '') +
        dongSoSanh(o.s) +
      '</div></div>';
  }
  function veOSo() {
    var t = coSoSanh() ? TT.soVoi.tong : null;
    function ss(nay, k) { return t ? soSanh(nay, t[k]) : null; }
    var moi = BAI_L.filter(function (b) { return b.nhanMa === 'moi'; });
    function demMoi(ds) { return ds.filter(function (b) { return b.nhanMa === 'moi'; }).length; }
    $('#o-so').innerHTML =
      kpi({ icon: 'cup', mau: '#2563eb', ten: 'Bài win', giaTri: so(BAI_L.length), phu: '≥ ' + (TT.soNgayToiThieu || 7) + ' ngày · ≥ ' + so(tt.nguong) + ' ads', title: 'Chạy liên tục từ ' + (TT.soNgayToiThieu || 7) + ' ngày, được nhân bản từ ' + so(tt.nguong) + ' ads cùng nội dung; mỗi page giữ tối đa ' + (TT.moiPage || 5) + ' bài điểm cao nhất', s: ss(BAI_L.length, 'baiWin') }) +
      kpi({ icon: 'lua', mau: '#059669', nen: 'var(--tot-nen)', noi: true, ten: 'Mới win', giaTri: so(moi.length), phu: 'chạy ≤ 30 ngày', title: 'Bài win bắt đầu chạy trong 30 ngày gần nhất', s: ss(moi.length, 'moiWin') }) +
      kpiNganh(BAI_L, function (ds) { return so(demMoi(ds)) + ' mới win'; }) +
      kpi({ icon: 'cuaHang', mau: '#d97706', ten: 'Page cá mập', giaTri: so(PAGE_L.length), phu: 'từ 3 bài win', title: 'Page có từ 3 bài win trở lên', s: ss(PAGE_L.length, 'caMap') }) +
      kpi({ icon: 'kinhLup', mau: '#0d9488', ten: 'Ads đã xét', giaTri: so(TT.soAdsDaXet), phu: 'từ ' + so(TT.soTuKhoa) + ' từ khóa', s: t ? soSanh(TT.soAdsDaXet, t.soAds) : null, title: 'Số quảng cáo đang chạy máy săn đã đọc' });
  }

  // ---------- Biểu đồ: bài win theo số ngày chạy ----------
  function buocDep(max) {
    if (max <= 4) return 1;
    var tho = max / 4, mu = Math.pow(10, Math.floor(Math.log10(tho))), r = tho / mu;
    return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * mu;
  }
  function veNgay() {
    var el = $('#khoi-ngay');
    var ngs = xepNganh(BAI_L, true).map(function (x) { return x.ma; }); // ngành nhiều bài nhất nằm dưới cùng
    var dem = KHOANG_NGAY.map(function () { return { tong: 0 }; });
    BAI_L.forEach(function (b) {
      for (var i = 0; i < KHOANG_NGAY.length; i++) {
        if (b.soNgay >= KHOANG_NGAY[i].tu && b.soNgay <= KHOANG_NGAY[i].den) { dem[i][b.nganh] = (dem[i][b.nganh] || 0) + 1; dem[i].tong++; break; }
      }
    });
    var lon = Math.max.apply(null, dem.map(function (d) { return d.tong; }).concat([1]));
    var buoc = buocDep(lon), tran = Math.ceil(lon / buoc) * buoc;
    var vach = [];
    for (var v = 0; v <= tran + 0.001; v += buoc) vach.push(v);
    var dinh = dem.reduce(function (a, d, i) { return d.tong > a.n ? { n: d.tong, i: i } : a; }, { n: -1, i: 0 });
    function chiTiet(d) { return ngs.filter(function (k) { return d[k]; }).map(function (k) { return d[k] + ' ' + tenNganhThuong(k); }).join(', '); }
    var chuGiai = (ngs.length ? ngs : NGACH.filter(function (n) { return n.bat; }).map(function (n) { return n.ma; })).map(function (k) {
      return '<span><i style="background:' + mauNganh(k) + '"></i>' + esc(tenNganhNgan(k)) + '</span>';
    }).join('');
    el.innerHTML =
      '<div class="khoi-dau"><h2 id="t-ngay">Bài win theo số ngày chạy</h2><span class="ghi-nho">bấm cột để lọc</span></div>' +
      '<div class="chu-giai">' + chuGiai +
        (BAI_L.length ? '<span class="ghi-nho-rong" style="margin-left:auto">Nhiều nhất: <b style="color:var(--chu)">' + KHOANG_NGAY[dinh.i].ten + ' ngày</b> · ' + so(dinh.n) + ' bài</span>' : '') + '</div>' +
      '<div class="bieu-do">' +
        '<div class="truc-y">' + vach.map(function (x) { return '<span style="bottom:' + (x / tran * 100) + '%">' + so(x) + '</span>'; }).join('') + '</div>' +
        '<div class="vung-cot">' +
          '<div class="luoi">' + vach.map(function (x) { return '<i style="bottom:' + (x / tran * 100) + '%"></i>'; }).join('') + '</div>' +
          '<div class="cac-cot">' + dem.map(function (d, i) {
            var ct = chiTiet(d);
            return '<button type="button" class="cot" data-khoang="' + i + '" aria-pressed="' + (tt.khoang === i) + '" aria-label="' + KHOANG_NGAY[i].ten + ' ngày: ' + d.tong + ' bài win' + (ct ? ' (' + esc(ct) + ')' : '') + '" title="' + KHOANG_NGAY[i].ten + ' ngày: ' + d.tong + ' bài' + (ct ? ' (' + esc(ct) + ')' : '') + '">' +
              '<span class="than" style="height:' + (d.tong / tran * 100) + '%">' +
                ngs.map(function (k) { return d[k] ? '<span class="phan" style="height:' + (d[k] / d.tong * 100) + '%;background:' + mauNganh(k) + '"></span>' : ''; }).join('') +
                '<span class="nhan-cot">' + (d.tong || '') + '</span>' +
              '</span></button>';
          }).join('') + '</div>' +
          '<div class="truc-x">' + KHOANG_NGAY.map(function (k) { return '<span>' + k.ten + '</span>'; }).join('') + '</div>' +
        '</div>' +
      '</div>';
  }

  // ---------- Bảng page cá mập ----------
  var COT_PAGE = [
    { k: 'soBai', ten: 'Bài win cả page', goiY: 'Mọi bài win của page; danh sách bên dưới chỉ giữ vài bài điểm cao nhất mỗi page' },
    { k: 'tongAds', ten: 'Tổng ads', goiY: 'Tổng số ads trong các bài win của page' },
    { k: 'lauNhat', ten: 'Lâu nhất', goiY: 'Bài chạy lâu nhất của page (ngày)' },
    { k: 'likes', ten: 'Lượt thích page' }
  ];
  function vePage() {
    var el = $('#khoi-page');
    var ds = PAGE_L.slice().sort(function (a, b) {
      var x = a[xepPage.k] || 0, y = b[xepPage.k] || 0;
      return xepPage.giam ? y - x : x - y;
    });
    var dau = '<div class="khoi-dau"><h2 id="t-page">Page cá mập<span class="dem">' + so(ds.length) + '</span></h2><span class="ghi-nho">bấm tiêu đề để xếp · bấm page để lọc</span></div>';
    if (!ds.length) { el.innerHTML = dau + '<div class="trong-bang">Chưa có page nào từ 3 bài win trở lên ở ngưỡng nhân bản này.</div>'; return; }
    el.innerHTML = dau +
      '<div class="khung-bang"><table class="bang"><thead><tr><th class="trai">Page</th>' +
        COT_PAGE.map(function (c) {
          var dang = xepPage.k === c.k;
          return '<th data-xep-page="' + c.k + '"' + (c.goiY ? ' title="' + esc(c.goiY) + '"' : '') + (dang ? ' aria-sort="' + (xepPage.giam ? 'descending' : 'ascending') + '"' : '') + '>' + c.ten + (dang ? (xepPage.giam ? ' ↓' : ' ↑') : '') + '</th>';
        }).join('') +
      '</tr></thead><tbody>' +
      ds.map(function (p) {
        return '<tr class="bam" data-loc-page="' + esc(p.id) + '" aria-selected="' + (tt.pageId === p.id) + '">' +
          '<td title="' + esc(p.page) + '"><span class="ten-o">' + esc(p.page) + '</span></td>' +
          '<td>' + so(p.soBai) + '</td><td>' + so(p.tongAds) + '</td><td>' + so(p.lauNhat) + ' ngày</td><td>' + so(p.likes) + '</td></tr>';
      }).join('') +
      '</tbody><tfoot><tr><td>Tổng ' + so(ds.length) + ' page</td><td></td><td></td><td></td><td></td></tr></tfoot></table></div>';
  }

  // ---------- Bài win theo từ khóa (danh sách có thanh tỷ trọng) ----------
  var NGUON_PAGE = 'theo dõi page';
  var TK_CU = '__tu_khoa_cu__';
  var BO_TU_KHOA = Array.isArray(TT.tuKhoa) ? TT.tuKhoa : null; // báo cáo cũ không có danh sách thì coi mọi từ là hiện tại
  function laTuKhoaHienTai(k) { return k !== NGUON_PAGE && (!BO_TU_KHOA || BO_TU_KHOA.indexOf(k) >= 0); }
  function tenLocTuKhoa(k) { return k === NGUON_PAGE ? 'Nguồn: page đang theo dõi' : k === TK_CU ? 'Từ khóa của lần quét cũ' : 'Từ khóa: ' + k; }
  function khopTuKhoa(b, k) {
    if (k === TK_CU) return b.tuKhoa.some(function (x) { return x !== NGUON_PAGE && !laTuKhoaHienTai(x); });
    return b.tuKhoa.indexOf(k) >= 0;
  }
  function veTuKhoa() {
    var el = $('#khoi-tu-khoa');
    var m = {}, phu = { page: { ten: NGUON_PAGE, nhan: 'Từ page đang theo dõi', n: 0, moi: 0, ng: {} }, cu: { ten: TK_CU, nhan: 'Từ khóa của lần quét cũ', n: 0, moi: 0, ng: {} } };
    function cong(o, b) { o.n++; if (b.nhanMa === 'moi') o.moi++; o.ng[b.nganh] = (o.ng[b.nganh] || 0) + 1; }
    (BO_TU_KHOA || []).forEach(function (k) { m[k] = { ten: k, nhan: k, n: 0, moi: 0, ng: {} }; });
    BAI_L.forEach(function (b) {
      var coCu = false;
      b.tuKhoa.forEach(function (k) {
        if (k === NGUON_PAGE) { cong(phu.page, b); return; }
        if (!laTuKhoaHienTai(k)) { coCu = true; return; }
        if (!m[k]) m[k] = { ten: k, nhan: k, n: 0, moi: 0, ng: {} };
        cong(m[k], b);
      });
      if (coCu) cong(phu.cu, b);
    });
    var ds = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.n - a.n; });
    var them = [phu.page, phu.cu].filter(function (x) { return x.n; });
    var dau = '<div class="khoi-dau"><h2 id="t-tu-khoa">Bài win theo từ khóa</h2><span class="ghi-nho">' + so(ds.length) + ' từ khóa</span></div>';
    if (!ds.length && !them.length) { el.innerHTML = dau + '<div class="trong-bang">Chưa có dữ liệu</div>'; return; }
    var tong = BAI_L.length || 1;
    function muc(x, nguon) {
      var pt = x.n / tong * 100;
      return '<button type="button" class="muc-ty-trong' + (nguon ? ' muc-nguon' : '') + '" data-tu-khoa="' + esc(x.ten) + '" aria-pressed="' + (tt.tuKhoa === x.ten) + '" title="Lọc các bài này">' +
        '<div class="muc-dong"><span class="ten">' + esc(x.nhan) + '</span><span class="so-luong">' + so(x.n) + ' bài</span><span class="pt">' + phanTram(pt) + '</span></div>' +
        '<div class="thanh"><i style="width:' + Math.min(100, pt).toFixed(1) + '%"></i></div>' +
        '<p class="muc-phu">' + Object.keys(x.ng).sort(function (a, b) { return x.ng[b] - x.ng[a]; }).slice(0, 3).map(function (k) { return so(x.ng[k]) + ' ' + esc(tenNganhThuong(k)); }).join(' · ') + (x.n ? ' · ' : '') + '<b style="color:' + (x.moi ? 'var(--tot-chu)' : 'var(--chu-phu)') + '">' + so(x.moi) + ' mới win</b></p>' +
      '</button>';
    }
    el.innerHTML = dau + '<div class="ds-ty-trong">' + ds.map(function (x) { return muc(x, false); }).join('') +
      '<p class="muc-phu">Một bài có thể khớp nhiều từ khóa nên tổng % lớn hơn 100%.</p>' +
      (them.length ? '<p class="tach-nguon">Ngoài từ khóa</p>' + them.map(function (x) { return muc(x, true); }).join('') : '') + '</div>';
  }

  // ---------- Bảng bài win ----------
  var COT_XEP = {
    diem: function (b) { return b.diem; },
    ngay: function (b) { return b.soNgay; },
    batDau: function (b) { return b.batDau || ''; },
    ads: function (b) { return b.tongAds; },
    hang: function (b) { return b.hang == null ? 1e9 : -b.hang; },
    likes: function (b) { return b.likes; },
    lanDau: function (b) { return b.lanDau || ''; }
  };
  function locBai(boQua, chiVideo) {
    var q = boDau(tt.tim).trim();
    var tu = q ? q.split(/\s+/) : [];
    var k = tt.khoang >= 0 ? KHOANG_NGAY[tt.khoang] : null;
    return BAI_L.filter(function (b) {
      if (chiVideo && !b.video) return false;
      if (boQua !== 'nhan' && tt.nhan !== 'tat-ca' && b.nhanMa !== tt.nhan) return false;
      if (boQua !== 'nganh' && tt.nganh !== 'tat-ca' && b.nganh !== tt.nganh) return false;
      if (boQua !== 'nuoc' && tt.nuoc !== 'tat-ca' && b.nuoc !== tt.nuoc) return false;
      if (boQua !== 'dau' && tt.dau && !daDau(b.id)) return false;
      if (tt.pageId && b.pageId !== tt.pageId) return false;
      if (tt.tuKhoa && !khopTuKhoa(b, tt.tuKhoa)) return false;
      if (k && (b.soNgay < k.tu || b.soNgay > k.den)) return false;
      for (var i = 0; i < tu.length; i++) if (b.timKiem.indexOf(tu[i]) < 0) return false;
      return true;
    });
  }
  function xep(ds) {
    var lay = COT_XEP[tt.xep] || COT_XEP.diem;
    var dau = tt.giam ? -1 : 1;
    return ds.slice().sort(function (a, b) {
      var x = lay(a), y = lay(b);
      if (x < y) return -dau;
      if (x > y) return dau;
      return b.diem - a.diem || b.tongAds - a.tongAds;
    });
  }
  var dsDangHien = [];

  // "Tất cả": sáng khi không lọc gì; bấm là bỏ mọi lọc
  function khongLocFb() { return tt.nhan === 'tat-ca' && tt.nganh === 'tat-ca' && tt.nuoc === 'tat-ca' && !tt.dau && !tt.tim && !tt.pageId && !tt.tuKhoa && tt.khoang < 0; }
  function khongLocVd() { return vd.nguon === 'tat-ca' && vd.nganh === 'tat-ca' && vd.nuoc === 'tat-ca' && !vd.dau && !vd.tim; }
  function khongLocTik() { return tk.nhan === 'tat-ca' && tk.nganh === 'tat-ca' && !tk.dau && !tk.tim; }
  function khongLocDy() { return dy.nhan === 'tat-ca' && dy.nganh === 'tat-ca' && !dy.dau && !dy.tim; }
  function nutChuyen(nhom, ds) {
    return '<div class="nut-chuyen" role="group">' + ds.map(function (x) {
      return '<button type="button" data-nhom="' + nhom + '" data-gt="' + x.gt + '"' + (x.tatCa ? ' data-tat-ca' : '') + ' aria-pressed="' + (x.tatCa ? khongLocFb() : String(tt[nhom]) === String(x.gt)) + '">' +
        (x.icon ? ic(x.icon) : '') + x.ten + (x.dem != null ? ' <span class="dem"' + (x.tatCa ? '' : ' data-dem="' + nhom + ':' + x.gt + '"') + '>' + so(x.dem) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function demTheo(boQua, lay, chiVideo) {
    var d = {};
    locBai(boQua, chiVideo).forEach(function (b) { var k = lay(b); d[k] = (d[k] || 0) + 1; d['tat-ca'] = (d['tat-ca'] || 0) + 1; });
    return d;
  }
  function chipLoc() {
    var chip = '';
    if (tt.pageId) chip += '<span class="chip-loc"><span>Page: ' + esc(TEN_PAGE[tt.pageId] || tt.pageId) + '</span><button type="button" data-bo="pageId" aria-label="Bỏ lọc page">' + ic('dong') + '</button></span>';
    if (tt.tuKhoa) chip += '<span class="chip-loc"><span>' + esc(tenLocTuKhoa(tt.tuKhoa)) + '</span><button type="button" data-bo="tuKhoa" aria-label="Bỏ lọc từ khóa">' + ic('dong') + '</button></span>';
    if (tt.khoang >= 0) chip += '<span class="chip-loc"><span>Chạy ' + KHOANG_NGAY[tt.khoang].ten + ' ngày</span><button type="button" data-bo="khoang" aria-label="Bỏ lọc số ngày chạy">' + ic('dong') + '</button></span>';
    return chip ? '<div class="hang-loc">' + chip + '<button type="button" class="nut-xoa-loc" id="xoa-loc-2">Xóa bộ lọc</button></div>' : '';
  }

  function veBai() {
    var el = $('#khoi-bai');
    var dNhan = demTheo('nhan', function (b) { return b.nhanMa; });
    var dNganh = demTheo('nganh', function (b) { return b.nganh; });
    var dsNuoc = nutNuoc(demTheo('nuoc', function (b) { return b.nuoc; }), tt.nuoc);
    var soDau = BAI_L.filter(function (b) { return daDau(b.id); }).length;
    var dangTim = document.activeElement && document.activeElement.id === 'o-tim';
    el.innerHTML =
      '<div class="khoi-dau"><h2 id="t-bai">Danh sách bài win<span class="dem" id="dem-bai"></span></h2>' +
        '<div class="cong-cu-bang">' +
          nutChuyen('nhan', [
            { gt: 'tat-ca', ten: 'Tất cả', dem: BAI_L.length, tatCa: true },
            { gt: 'moi', ten: 'Mới win', dem: dNhan.moi || 0 },
            { gt: 'dang', ten: 'Đang win', dem: dNhan.dang || 0 },
            { gt: 'lau', ten: 'Lâu dài', dem: dNhan.lau || 0 }
          ]) +
          nutChuyen('nganh', nutNganh(dNganh, tt.nganh)) +

          '<div class="nut-chuyen nut-mot"><button type="button" data-bat="dau" aria-pressed="' + tt.dau + '">' + ic('dau') + 'Đã đánh dấu <span class="dem">' + so(soDau) + '</span></button></div>' +
          oNuoc('loc-nuoc', dsNuoc, tt.nuoc) +
          '<label class="o-tim">' + ic('kinhLup') + '<input id="o-tim" type="search" placeholder="Tìm sản phẩm, page…" aria-label="Tìm bài win theo tên sản phẩm, page hoặc từ khóa" value="' + esc(tt.tim) + '"></label>' +
        '</div></div>' +
      chipLoc() +
      '<div id="than-bai" class="than-bai"></div>';
    veThanBai();
    if (dangTim) { var o = $('#o-tim'); o.focus(); o.setSelectionRange(o.value.length, o.value.length); }
  }

  function dauCot(k, ten, lop, goiY) {
    var dang = tt.xep === k;
    return '<th class="' + (lop || '') + '" data-xep="' + k + '"' + (goiY ? ' title="' + esc(goiY) + '"' : '') +
      (dang ? ' aria-sort="' + (tt.giam ? 'descending' : 'ascending') + '"' : '') + '>' + ten + (dang ? (tt.giam ? ' ↓' : ' ↑') : '') + '</th>';
  }

  function veThanBai() {
    var than = $('#than-bai');
    var ds = xep(locBai());
    if (man === 'tong-quan') dsDangHien = ds;
    $('#dem-bai').textContent = so(ds.length);
    document.title = 'Săn hàng win · ' + so(BAI_L.length) + ' bài';
    if (!BAI.length) {
      than.innerHTML = '<div class="trong-bang">Chưa có bài win nào. Chạy máy săn bằng file “Chay san hang.command” (hoặc lệnh npm run san), chạy xong thì tải lại trang này.</div>';
      return;
    }
    if (!ds.length) {
      than.innerHTML = '<div class="trong-bang">Không có bài nào khớp bộ lọc.<button type="button" class="nut-xoa-loc" id="xoa-loc">Xóa bộ lọc</button></div>';
      return;
    }
    var hien = ds.slice(0, soHien);
    var co = coSoSanh();
    var tongAds = 0, tongAdsTruoc = 0;
    ds.forEach(function (b) { tongAds += b.tongAds; tongAdsTruoc += b.tongAdsTruoc || 0; });
    var rows = hien.map(function (b) {
      var dau = daDau(b.id);
      var md = mucDiem(b.diem);
      return '<tr class="bam" data-id="' + b.id + '" aria-selected="' + (dangMo === b.id) + '">' +
        '<td><div class="o-sp">' + (b.anh ? '<img src="' + esc(b.anh) + '" alt="" loading="lazy" decoding="async">' : '<span class="khong-anh"></span>') +
          '<button type="button" data-mo="' + b.id + '" title="' + esc(b.ten) + '">' + coNuoc(b) + '<b>' + esc(b.ten) + '</b></button></div></td>' +
        '<td>' + (md ? '<span class="nhan ' + md + '">' + b.diem + '</span>' : b.diem) + '</td>' +
        '<td class="trai"><span class="nhan ' + MUC_NHAN[b.nhanMa] + '">' + TEN_NHAN[b.nhanMa] + '</span></td>' +
        '<td>' + so(b.soNgay) + '</td>' +
        '<td><div class="dong-so">' + so(b.tongAds) + '</div>' + (co ? dongSoSanh(soSanh(b.tongAds, b.tongAdsTruoc), 'o') : '') + '</td>' +
        '<td>' + (b.hang ? '#' + b.hang : '—') + '</td>' +
        '<td class="trai">' + esc(TEN_NGANH[b.nganh] || 'Khác') + '</td>' +
        '<td class="trai"><span class="o-page" title="' + esc(b.page) + '">' + esc(b.page) + '</span></td>' +
        '<td>' + so(b.likes) + '</td>' +
        '<td>' + ngayDu(b.batDau) + '</td>' +
        '<td>' + ngayNgan(b.lanDau) + '</td>' +
        '<td><span class="cac-nut-o">' +
          '<a class="nut-o" href="' + esc(b.linkBai) + '" target="_blank" rel="noopener" title="Xem bài ads trên Facebook" aria-label="Xem bài ads ' + b.ma + '">' + ic('ngoai') + '</a>' +
          '<button type="button" class="nut-o" data-dau="' + b.id + '" aria-pressed="' + dau + '" title="' + (dau ? 'Bỏ đánh dấu' : 'Đánh dấu để test') + '" aria-label="' + (dau ? 'Bỏ đánh dấu ' : 'Đánh dấu để test ') + b.ma + '">' + ic('dau', dau ? 'dac' : '') + '</button>' +
        '</span></td></tr>';
    }).join('');
    var ghiChu = '';
    if (tt.pageId) {
      var p = PAGES.filter(function (x) { return x.id === tt.pageId; })[0];
      var soCuaPage = BAI_L.filter(function (b) { return b.pageId === tt.pageId; }).length;
      if (p && p.soBai > soCuaPage) {
        ghiChu = '<p class="ghi-chu-bang">Page này có ' + so(p.soBai) + ' bài win; danh sách chỉ giữ vài bài điểm cao nhất mỗi page để page lớn không lấn chỗ. ' +
          (p.linkAll ? '<a href="' + esc(p.linkAll) + '" target="_blank" rel="noopener">Xem mọi ads của page trên Facebook</a>' : '') + '</p>';
      }
    }
    than.innerHTML =
      '<div class="khung-bang" id="khung-bai"><table class="bang bang-bai"><thead><tr>' +
        '<th>Sản phẩm</th>' +
        dauCot('diem', 'Điểm', '', 'Điểm 0–100: thời gian chạy, độ mới, số ads nhân bản, top lượt hiển thị, page có nhiều bài win') +
        '<th class="trai">Nhãn</th>' +
        dauCot('ngay', 'Ngày chạy', '', 'Số ngày Facebook xác nhận ads chạy liên tục') +
        dauCot('ads', 'Ads', '', 'Số ads cùng nội dung (chủ shop nhân bản để scale)' + (co ? '. ▲/▼ so với lần quét trước' : '')) +
        dauCot('hang', 'Top HT', '', 'Thứ hạng cao nhất khi xếp theo lượt hiển thị') +
        '<th class="trai">Ngành</th><th class="trai">Page</th>' +
        dauCot('likes', 'Like page', '', 'Lượt thích của page (không phải của bài ads)') +
        dauCot('batDau', 'Bắt đầu') +
        dauCot('lanDau', 'Phát hiện', '', 'Ngày máy săn thấy bài này lần đầu') +
        '<th><span class="an-chu">Thao tác</span></th>' +
      '</tr></thead><tbody>' + rows + '</tbody>' +
      '<tfoot><tr><td>Tổng ' + so(ds.length) + ' bài</td><td></td><td></td><td></td><td><div class="dong-so">' + so(tongAds) + '</div>' + (co ? dongSoSanh(soSanh(tongAds, tongAdsTruoc), true) : '') + '</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr></tfoot>' +
      '</table>' +
      (ds.length > soHien ? '<div class="hien-them"><button type="button" id="hien-them">Hiện thêm ' + so(Math.min(MOI_LAN, ds.length - soHien)) + ' bài (còn ' + so(ds.length - soHien) + ')</button></div>' : '') +
      '</div>' + ghiChu;
  }

  // ---------- Ngăn chi tiết ----------
  function timBai(id) { for (var i = 0; i < BAI.length; i++) if (BAI[i].id === id) return BAI[i]; return null; }
  function timTik(id) { var i = CHI_SO_TIK[id]; return i == null ? null : TIK[i]; }
  function timDy(id) { var i = CHI_SO_DY[id]; return i == null ? null : DY[i]; }
  function timSp(id) { var i = CHI_SO_SP[id]; return i == null ? null : SP[i]; }
  function timMuc(id) { return timTik(id) || timDy(id) || timSp(id) || timBai(id) || timTay(id); }
  function linkXem(b) { return b.sp ? b.link1688 : b.dy ? b.linkDouyin : b.tik ? b.linkTikTok : b.tay ? b.link : b.linkBai; }
  function tenNen(b) { return b.sp ? '1688' : b.dy ? 'Douyin' : b.tik ? 'TikTok' : 'Facebook'; }
  // Nguồn video gửi máy chủ (Làm video, Duyệt video)
  function nguonCua(b) { return b.dy ? 'douyin' : b.tik ? 'tiktok' : b.tay ? 'tay' : 'fb'; }
  // Link ảnh gốc TikTok sống vài giờ (tham số x-expires); hết hạn thì Google Lens không mở được
  function anhGocConHan(b) {
    if (!b.anhGoc) return false;
    var m = /[?&]x-expires=(\d+)/.exec(b.anhGoc);
    return !m || Number(m[1]) * 1000 > Date.now();
  }
  function loiHetHan(b) {
    return '<div class="tv-loi">' + ic('canhBao') + '<span>' + (b.tik ? 'Video chưa lưu về máy, link TikTok đã hết hạn' : 'Link video đã hết hạn') + '</span>' +
      '<a href="' + esc(linkXem(b)) + '" target="_blank" rel="noopener">Xem trên ' + (b.tik ? 'TikTok' : 'Facebook') + '</a></div>';
  }
  function thanhDiem(ten, v, max) {
    var pt = max ? v / max * 100 : 0;
    return '<div><div class="muc-dong"><span class="ten">' + ten + '</span><span class="pt" style="width:auto">' + v + '/' + max + '</span></div>' +
      '<div class="thanh"><i style="width:' + pt.toFixed(1) + '%"></i></div></div>';
  }
  function veNganTiktok(b) {
    var el = $('#chi-tiet');
    var dau = daDau(b.id);
    var ct = b.diemChiTiet || {};
    var tang = b.likeTruoc != null ? soSanh(b.like, b.likeTruoc) : null;
    var tyLeLuu = b.like && b.luu != null ? b.luu / b.like * 100 : null;
    var nd = String(b.moTa || '');
    var dai = nd.length > 300 || nd.split('\n').length > 6;
    var het = videoHetHan(b);
    el.innerHTML =
      '<div class="ct">' +
        '<div class="ct-dau"><span class="ma">' + b.ma + '</span><span class="nhan-dong">' +
          nhanNganh(b) +
          '<span class="nhan ' + MUC_NHAN_TIK[b.nhan] + '">' + TEN_NHAN_TIK[b.nhan] + '</span>' +
          (b.quangCao ? '<span class="nhan vua" title="TikTok gắn nhãn quảng cáo cho video này">Quảng cáo</span>' : '') +
          '</span><button type="button" class="nut-dong" id="dong-ngan" aria-label="Đóng">' + ic('dong') + '</button></div>' +
        '<div class="ct-anh' + (b.doc ? ' doc' : '') + '"' + (b.video ? ' data-khung="' + b.id + '"' : '') + '>' + (b.anh ? '<img src="' + esc(b.anh) + '" alt="Ảnh bìa video: ' + esc(b.ten) + '">' : '') +
          (b.video ? (het ? loiHetHan(b) : '<button type="button" class="tv-phat" data-phat="' + b.id + '" aria-label="Phát video">' + ic('phat', 'dac') + '</button>') : '') + '</div>' +
        '<div><h2>' + esc(b.ten) + '</h2>' +
          '<p class="ct-page">' + [
            b.tacGia ? (b.linkTacGia ? '<a href="' + esc(b.linkTacGia) + '" target="_blank" rel="noopener"><b>' + esc(b.tacGia) + '</b></a>' : '<b>' + esc(b.tacGia) + '</b>') : '',
            b.soFan != null ? so(b.soFan) + ' người theo dõi' : '',
            b.ngayDang ? 'đăng ' + ngayGiay(b.ngayDang) + ' (' + ngayTruoc(b.ngayDang) + ')' : '',
            b.thoiLuong ? 'dài ' + thoiLuong(b.thoiLuong) : ''
          ].filter(Boolean).join(' · ') + '</p></div>' +
        '<div class="ct-nut">' +
          '<a class="nut-trang nut-den" href="' + esc(b.linkTikTok) + '" target="_blank" rel="noopener">' + ic('ngoai') + ' Xem trên TikTok</a>' +
          (anhGocConHan(b) ? '<a class="nut-trang" href="https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(b.anhGoc) + '" target="_blank" rel="noopener" title="Tìm sản phẩm giống ảnh bìa bằng Google Lens">' + ic('timAnh') + ' Tìm nguồn hàng</a>'
                           : '<span class="nut-trang" aria-disabled="true" title="Link ảnh bìa TikTok đã hết hạn, quét TikTok lại để có link mới">' + ic('timAnh') + ' Tìm nguồn hàng</span>') +
          '<button type="button" class="nut-trang" id="gui-team">' + ic('gui') + ' Gửi cho team</button>' +
          '<button type="button" class="nut-trang" data-dau="' + b.id + '" aria-pressed="' + dau + '">' + ic('dau', dau ? 'dac' : '') + (dau ? ' Đã đánh dấu' : ' Đánh dấu test') + '</button>' +
        '</div>' +
        '<div class="ct-o-so">' +
          kpi({ icon: 'tim', mau: '#e11d48', ten: 'Lượt thích', giaTri: so(b.like), s: tang, phu: b.likeTruoc == null ? (b.likeNgay ? so(b.likeNgay) + ' mỗi ngày' : '') : '' }) +
          kpi({ icon: 'sao', mau: '#d97706', ten: 'Lượt lưu', giaTri: so(b.luu), phu: tyLeLuu != null ? Math.round(tyLeLuu) + '% người thích đã lưu' : '', title: 'Người xem bấm lưu video, thường để mua sau' }) +
          kpi({ icon: 'chiaSe', mau: '#7c3aed', ten: 'Chia sẻ', giaTri: so(b.chiaSe) }) +
          kpi({ icon: 'binhLuan', mau: '#2563eb', ten: 'Bình luận', giaTri: so(b.binhLuan), phu: b.xem ? so(b.xem) + ' lượt xem' : '' }) +
        '</div>' +
        '<div class="ct-khoi"><h3>Vì sao được ' + b.diem + ' điểm</h3><div class="ds-ty-trong">' +
          thanhDiem('Lượt thích', ct.like || 0, 35) +
          thanhDiem('Lượt lưu', ct.luu || 0, 25) +
          thanhDiem('Chia sẻ', ct.chiaSe || 0, 15) +
          thanhDiem('Bình luận', ct.binhLuan || 0, 10) +
          thanhDiem('Tốc độ lên like' + (b.likeNgay ? ' (' + so(b.likeNgay) + '/ngày)' : ''), ct.tocDo || 0, 15) +
        '</div></div>' +
        '<div class="ct-lien-ket">' +
          (b.video && !het ? '<a href="' + esc(linkTaiVideo(b)) + '"' + (QUA_HTTP ? ' download' : ' target="_blank" rel="noopener"') + '>' + ic('tai') + ' Tải video</a>' : '') +
          (b.linkTacGia ? '<a href="' + esc(b.linkTacGia) + '" target="_blank" rel="noopener">' + ic('nguoi') + ' Kênh tác giả</a>' : '') +
          (anhGocConHan(b) ? '<a href="' + esc(b.anhGoc) + '" target="_blank" rel="noopener">' + ic('anh') + ' Ảnh bìa gốc</a>' : '') +
        '</div>' +
        (nd ? '<div class="ct-khoi"><h3>Mô tả video</h3><p class="noi-dung' + (dai ? ' gon' : '') + '" id="noi-dung">' + esc(nd) + '</p>' +
          (dai ? '<button type="button" class="nut-chu" id="xem-them">Xem toàn bộ</button>' : '') + '</div>' : '') +
        (b.hashtag.length ? '<div class="ct-khoi"><h3>Hashtag</h3><div class="the-tu-khoa">' + b.hashtag.slice(0, 12).map(function (h) { return '<span>#' + esc(h) + '</span>'; }).join('') + '</div></div>' : '') +
        '<p class="ct-ghi">Số liệu TikTok công khai lúc máy săn lướt mục Đề xuất. Máy săn thấy lần đầu ' + ngayDu(b.lanDau) + ', lần cuối ' + ngayDu(b.lanCuoi) + '.</p>' +
      '</div>';
  }
  // Tìm trên 1688 xếp theo doanh số; bỏ chữ 推荐 (gợi ý mua) ở cuối như máy săn 1688
  function linkTim1688(tu) {
    return 'https://s.1688.com/selloffer/offer_search.htm?keywords=' + encodeURIComponent(String(tu).replace(/(推荐|测评|分享)$/, '') || tu) + '&charset=utf8&sortType=va_sales360&descendOrder=true';
  }
  function veNgan1688(b) {
    var el = $('#chi-tiet');
    var dau = daDau(b.id);
    var ct = b.diemChiTiet || {};
    var tang = b.daBanTruoc != null && b.daBanTruoc !== b.daBan ? soSanh(b.daBan, b.daBanTruoc) : null;
    var mg = mucGia(b);
    var tuDau = b.tuKhoa[0];
    el.innerHTML =
      '<div class="ct">' +
        '<div class="ct-dau"><span class="ma">' + b.ma + '</span><span class="nhan-dong">' +
          nhanNganh(b) +
          '<span class="nhan ' + MUC_NHAN_SP[b.nhan] + '">' + TEN_NHAN_SP[b.nhan] + '</span>' +
          (b.xuong ? '<span class="nhan vua" title="Shop có huy hiệu Siêu Nhà Máy hoặc Shop Uy Tín trên 1688">Shop uy tín</span>' : '') +
          '</span><button type="button" class="nut-dong" id="dong-ngan" aria-label="Đóng">' + ic('dong') + '</button></div>' +
        '<div class="ct-anh vuong">' + (b.anh ? '<img src="' + esc(b.anh) + '" alt="Ảnh sản phẩm: ' + esc(b.ten) + '">' : '') + '</div>' +
        '<div><h2>' + esc(b.tenDay) + '</h2>' +
          (b.tenGoc ? '<p class="ct-page" lang="zh">' + esc(b.tenGoc) + '</p>' : '') +
          '<p class="ct-page">' + [
            b.linkShop ? '<a href="' + esc(b.linkShop) + '" target="_blank" rel="noopener">Xem shop</a>' : '',
            b.datToiThieu ? 'đặt ít nhất ' + so(b.datToiThieu) + ' cái' : '',
            b.giaUsd ? 'giá quốc tế ' + esc(b.giaUsd) : ''
          ].filter(Boolean).join(' · ') + '</p></div>' +
        '<div class="ct-nut">' +
          '<a class="nut-trang nut-den" href="' + esc(b.link1688) + '" target="_blank" rel="noopener">' + ic('ngoai') + ' Xem trên 1688</a>' +
          (b.anhGoc ? '<a class="nut-trang" href="https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(b.anhGoc) + '" target="_blank" rel="noopener" title="Tìm bằng ảnh xem ở Việt Nam đã có ai bán sản phẩm này chưa">' + ic('timAnh') + ' Ai đang bán</a>'
                    : '<span class="nut-trang" aria-disabled="true">' + ic('timAnh') + ' Ai đang bán</span>') +
          '<button type="button" class="nut-trang" id="gui-team">' + ic('gui') + ' Gửi cho team</button>' +
          '<button type="button" class="nut-trang" data-dau="' + b.id + '" aria-pressed="' + dau + '">' + ic('dau', dau ? 'dac' : '') + (dau ? ' Đã đánh dấu' : ' Đánh dấu test') + '</button>' +
        '</div>' +
        '<div class="ct-o-so">' +
          kpi({ icon: 'cuaHang', mau: '#059669', ten: 'Đã bán', giaTri: esc(b.daBanChu || so(b.daBan)), s: tang, phu: tang ? '' : '1688 ghi theo bậc' }) +
          kpi({ icon: 'tien', mau: '#d97706', ten: 'Giá nhập', giaTri: giaTe(b.gia), phu: '≈ ' + tienNgan(b.giaVnd) + (mg === 'hop' ? ', hợp bán COD' : mg === 're' ? ', rẻ, hợp bán combo' : mg === 'dat' ? ', khó chốt COD' : ''), title: 'Giá trên 1688, chưa gồm phí ship về Việt Nam' }) +
          kpi({ icon: 'taiLai', mau: '#2563eb', ten: 'Mua lại', giaTri: b.muaLai != null ? b.muaLai + '%' : '—', phu: b.muaLai != null ? 'khách sỉ quay lại mua' : '1688 không ghi', title: 'Tỷ lệ khách sỉ quay lại mua: cao là hàng bán ra được thật' }) +
          kpi({ icon: 'sao', mau: '#ca8a04', ten: 'Đánh giá', giaTri: b.sao != null ? String(b.sao).replace('.', ',') + '/5' : '—', phu: b.sao != null ? '' : 'chưa có số sao' }) +
        '</div>' +
        '<div class="ct-khoi"><h3>Vì sao được ' + b.diem + ' điểm</h3><div class="ds-ty-trong">' +
          thanhDiem('Bán chạy', ct.ban || 0, 45) +
          thanhDiem('Khách sỉ mua lại', ct.muaLai || 0, 20) +
          thanhDiem('Giá nhập hợp bán COD (' + tienNgan(GIA_DEP[0]) + '–' + tienNgan(GIA_DEP[1]) + ')', ct.gia || 0, 25) +
          thanhDiem('Uy tín (huy hiệu shop, số sao)', ct.uyTin || 0, 10) +
        '</div></div>' +
        '<div class="ct-lien-ket">' +
          (tuDau && tuDau.douyin ? '<a href="' + esc(tuDau.douyin) + '" target="_blank" rel="noopener" title="Xem video Douyin cùng từ khóa ' + esc(tuDau.tu) + '">' + ic('nhac') + ' Video Douyin cùng loại</a>' : '') +
          (b.linkShop ? '<a href="' + esc(b.linkShop) + '" target="_blank" rel="noopener">' + ic('cuaHang') + ' Shop bán</a>' : '') +
          (b.anhGoc ? '<a href="' + esc(b.anhGoc) + '" target="_blank" rel="noopener">' + ic('anh') + ' Ảnh gốc</a>' : '') +
        '</div>' +
        (b.tuKhoa.length ? '<div class="ct-khoi"><h3>Tìm thấy qua từ khóa</h3><div class="the-tu-khoa">' + b.tuKhoa.map(function (k) {
          return '<span lang="zh">' + esc(k.tu) + (k.nghia ? ' <span lang="vi">· ' + esc(k.nghia) + '</span>' : '') + '</span>';
        }).join('') + '</div></div>' : '') +
        '<p class="ct-ghi">Số liệu 1688 công khai lúc máy săn đọc, giá chưa gồm phí ship về Việt Nam. Máy săn thấy ' + (b.tuKhoa.length ? 'khi tìm từ khóa' : 'trên bảng tin trang chủ') + ' lần đầu ' + ngayDu(b.lanDau) + ', lần cuối ' + ngayDu(b.lanCuoi) + '.</p>' +
      '</div>';
  }
  function veNganDouyin(b) {
    var el = $('#chi-tiet');
    var dau = daDau(b.id);
    var ct = b.diemChiTiet || {};
    var tang = b.likeTruoc != null ? soSanh(b.like, b.likeTruoc) : null;
    var tyLeLuu = b.like ? b.luu / b.like * 100 : null;
    var tuDau = b.tuKhoa[0];
    var goc = String(b.moTa || '');
    var dai = goc.length > 300;
    el.innerHTML =
      '<div class="ct">' +
        '<div class="ct-dau"><span class="ma">' + b.ma + '</span><span class="nhan-dong">' +
          nhanNganh(b) +
          '<span class="nhan ' + MUC_NHAN_TIK[b.nhan] + '">' + TEN_NHAN_TIK[b.nhan] + '</span>' +
          '</span><button type="button" class="nut-dong" id="dong-ngan" aria-label="Đóng">' + ic('dong') + '</button></div>' +
        '<div class="ct-anh' + (b.doc ? ' doc' : '') + '"' + (b.video ? ' data-khung="' + b.id + '"' : '') + '>' + (b.anh ? '<img src="' + esc(b.anh) + '" alt="Ảnh bìa video: ' + esc(b.ten) + '">' : '') +
          (b.video ? '<button type="button" class="tv-phat" data-phat="' + b.id + '" aria-label="Phát video">' + ic('phat', 'dac') + '</button>' : '') + '</div>' +
        '<div><h2>' + esc(b.ten) + '</h2>' +
          '<p class="ct-page">' + [
            b.tacGia ? (b.linkTacGia ? '<a href="' + esc(b.linkTacGia) + '" target="_blank" rel="noopener"><b>' + esc(b.tacGia) + '</b></a>' : '<b>' + esc(b.tacGia) + '</b>') : '',
            b.soFan != null ? so(b.soFan) + ' người theo dõi' : '',
            b.ngayDang ? 'đăng ' + ngayGiay(b.ngayDang) + ' (' + ngayTruoc(b.ngayDang) + ')' : '',
            b.thoiLuong ? 'dài ' + thoiLuong(b.thoiLuong) : ''
          ].filter(Boolean).join(' · ') + '</p></div>' +
        '<div class="ct-nut">' +
          '<a class="nut-trang nut-den" href="' + esc(b.linkDouyin) + '" target="_blank" rel="noopener">' + ic('ngoai') + ' Xem trên Douyin</a>' +
          (b.anhGoc ? '<a class="nut-trang" href="https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(b.anhGoc) + '" target="_blank" rel="noopener" title="Tìm sản phẩm giống ảnh bìa bằng Google Lens">' + ic('timAnh') + ' Tìm nguồn hàng</a>' : '') +
          '<button type="button" class="nut-trang" id="gui-team">' + ic('gui') + ' Gửi cho team</button>' +
          '<button type="button" class="nut-trang" data-dau="' + b.id + '" aria-pressed="' + dau + '">' + ic('dau', dau ? 'dac' : '') + (dau ? ' Đã đánh dấu' : ' Đánh dấu test') + '</button>' +
        '</div>' +
        '<div class="ct-o-so">' +
          kpi({ icon: 'tim', mau: '#e11d48', ten: 'Lượt thích', giaTri: so(b.like), s: tang, phu: b.likeTruoc == null ? (b.likeNgay ? so(b.likeNgay) + ' mỗi ngày' : '') : '' }) +
          kpi({ icon: 'sao', mau: '#d97706', ten: 'Lượt lưu', giaTri: so(b.luu), phu: tyLeLuu != null ? Math.round(tyLeLuu) + '% người thích đã lưu' : '', title: 'Người xem bấm lưu video, thường để mua sau' }) +
          kpi({ icon: 'chiaSe', mau: '#7c3aed', ten: 'Chia sẻ', giaTri: so(b.chiaSe) }) +
          kpi({ icon: 'binhLuan', mau: '#2563eb', ten: 'Bình luận', giaTri: so(b.binhLuan) }) +
        '</div>' +
        '<div class="ct-khoi"><h3>Vì sao được ' + b.diem + ' điểm</h3><div class="ds-ty-trong">' +
          thanhDiem('Lượt thích', ct.like || 0, 35) +
          thanhDiem('Lượt lưu', ct.luu || 0, 25) +
          thanhDiem('Chia sẻ', ct.chiaSe || 0, 15) +
          thanhDiem('Bình luận', ct.binhLuan || 0, 10) +
          thanhDiem('Tốc độ lên like' + (b.likeNgay ? ' (' + so(b.likeNgay) + '/ngày)' : ''), ct.tocDo || 0, 15) +
        '</div></div>' +
        '<div class="ct-lien-ket">' +
          (b.video ? '<a href="' + esc(linkTaiVideo(b)) + '"' + (QUA_HTTP ? ' download' : ' target="_blank" rel="noopener"') + '>' + ic('tai') + ' Tải video</a>' : '') +
          (tuDau || b.hashtag[0] ? '<a href="' + esc(linkTim1688(tuDau ? tuDau.tu : b.hashtag[0])) + '" target="_blank" rel="noopener" title="Tìm ' + esc(tuDau ? tuDau.tu : '#' + b.hashtag[0]) + ' trên 1688">' + ic('cuaHang') + ' Tìm trên 1688</a>' : '') +
          (b.anhGoc ? '<a href="' + esc(b.anhGoc) + '" target="_blank" rel="noopener">' + ic('anh') + ' Ảnh bìa gốc</a>' : '') +
        '</div>' +
        (b.moTaVi || goc ? '<div class="ct-khoi"><h3>Mô tả video</h3>' +
          (b.moTaVi ? '<p class="noi-dung">' + esc(b.moTaVi) + '</p>' : '') +
          (goc ? '<p class="noi-dung noi-dung-goc' + (dai ? ' gon' : '') + '" id="noi-dung" lang="zh">' + esc(goc) + '</p>' +
            (dai ? '<button type="button" class="nut-chu" id="xem-them">Xem toàn bộ</button>' : '') : '') +
          (b.moTaVi ? '<p class="ct-ghi">Bản tiếng Việt do máy dịch, đọc để nắm ý.</p>' : '') + '</div>' : '') +
        (b.tuKhoa.length ? '<div class="ct-khoi"><h3>Tìm thấy qua từ khóa</h3><div class="the-tu-khoa">' + b.tuKhoa.map(function (k) {
          return '<span lang="zh">' + esc(k.tu) + (k.nghia ? ' <span lang="vi">· ' + esc(k.nghia) + '</span>' : '') + '</span>';
        }).join('') + '</div></div>' : '') +
        (b.hashtag.length ? '<div class="ct-khoi"><h3>Hashtag</h3><div class="the-tu-khoa">' + b.hashtag.slice(0, 12).map(function (h) { return '<span lang="zh">#' + esc(h) + '</span>'; }).join('') + '</div></div>' : '') +
        '<p class="ct-ghi">Số liệu Douyin công khai lúc máy săn đọc' + (b.tuKhoa.length ? ' (tìm theo từ khóa, trước khi chuyển sang lướt 推荐)' : ' khi lướt mục 推荐') + '. Máy săn thấy lần đầu ' + ngayDu(b.lanDau) + ', lần cuối ' + ngayDu(b.lanCuoi) + '.</p>' +
      '</div>';
  }
  function veNgan() {
    var b = timMuc(dangMo);
    var el = $('#chi-tiet');
    if (!b) return;
    if (b.tik) { veNganTiktok(b); return; }
    if (b.dy) { veNganDouyin(b); return; }
    if (b.sp) { veNgan1688(b); return; }
    var dau = daDau(b.id);
    var ct = b.diemChiTiet || {};
    var nd = String(b.noiDung || '');
    var ndVi = b.nuoc && b.nuoc !== 'VN' ? String(b.noiDungVi || '').trim() : '';
    var dai = (ndVi || nd).length > 380 || (ndVi || nd).split('\n').length > 7;
    var co = coSoSanh();
    el.innerHTML =
      '<div class="ct">' +
        '<div class="ct-dau"><span class="ma">' + b.ma + '</span><span class="nhan-dong">' +
          nhanNganh(b) +
          (b.nuoc && b.nuoc !== 'VN' && NUOC_TT[b.nuoc] ? '<span class="nhan">' + NUOC_TT[b.nuoc].co + ' ' + esc(tenNuoc(b.nuoc)) + '</span>' : '') +
          '<span class="nhan ' + MUC_NHAN[b.nhanMa] + '">' + TEN_NHAN[b.nhanMa] + '</span>' +
          (b.caMap ? '<span class="nhan vua">Page cá mập</span>' : '') +
          '</span><button type="button" class="nut-dong" id="dong-ngan" aria-label="Đóng">' + ic('dong') + '</button></div>' +
        '<div class="ct-anh"' + (b.video ? ' data-khung="' + b.id + '"' : '') + '>' + (b.anh ? '<img src="' + esc(b.anh) + '" alt="Ảnh quảng cáo: ' + esc(b.ten) + '">' : '') +
          (b.video ? (videoHetHan(b) ? '<div class="tv-loi">' + ic('canhBao') + '<span>Link video đã hết hạn</span><a href="' + esc(b.linkBai) + '" target="_blank" rel="noopener">Xem trên Facebook</a></div>'
                                      : '<button type="button" class="tv-phat" data-phat="' + b.id + '" aria-label="Phát video quảng cáo">' + ic('phat', 'dac') + '</button>') : '') + '</div>' +
        '<div><h2>' + esc(b.ten) + '</h2>' +
          '<p class="ct-page">' + (b.linkPage ? '<a href="' + esc(b.linkPage) + '" target="_blank" rel="noopener">' + esc(b.page) + '</a>' : esc(b.page)) +
            ' · ' + so(b.likes) + ' lượt thích page' + (b.soBaiPage > 1 ? ' · ' + so(b.soBaiPage) + ' bài win' : '') + '</p></div>' +
        '<div class="ct-nut">' +
          '<a class="nut-trang nut-den" href="' + esc(b.linkBai) + '" target="_blank" rel="noopener">' + ic('ngoai') + ' Xem bài ads</a>' +
          (b.anhGoc ? '<a class="nut-trang" href="https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(b.anhGoc) + '" target="_blank" rel="noopener" title="Tìm sản phẩm giống ảnh này bằng Google Lens">' + ic('timAnh') + ' Tìm nguồn hàng</a>'
                    : '<span class="nut-trang" aria-disabled="true" title="Bài này không có ảnh">' + ic('timAnh') + ' Tìm nguồn hàng</span>') +
          '<button type="button" class="nut-trang" id="gui-team">' + ic('gui') + ' Gửi cho team</button>' +
          '<button type="button" class="nut-trang" data-dau="' + b.id + '" aria-pressed="' + dau + '">' + ic('dau', dau ? 'dac' : '') + (dau ? ' Đã đánh dấu' : ' Đánh dấu test') + '</button>' +
        '</div>' +
        '<div class="ct-o-so">' +
          kpi({ icon: 'cup', mau: '#059669', ten: 'Điểm', giaTri: b.diem + '<span style="font-size:var(--fs);font-weight:var(--w-body);color:var(--chu-mo)">/100</span>' }) +
          kpi({ icon: 'lich', mau: '#2563eb', ten: 'Ngày chạy', giaTri: so(b.soNgay), phu: ngayNgan(b.batDau) + ' → ' + ngayNgan(b.chayDen) }) +
          kpi({ icon: 'lop', mau: '#7c3aed', ten: 'Ads cùng nội dung', giaTri: so(b.tongAds), s: co ? soSanh(b.tongAds, b.tongAdsTruoc) : null }) +
          kpi({ icon: 'cot', mau: '#d97706', ten: 'Top hiển thị', giaTri: b.hang ? '#' + b.hang : '—', phu: b.hang ? 'khi xếp theo lượt hiển thị' : 'chưa lọt top từ khóa nào' }) +
        '</div>' +
        '<div class="ct-khoi"><h3>Vì sao được ' + b.diem + ' điểm</h3><div class="ds-ty-trong">' +
          thanhDiem('Thời gian chạy', ct.ngay || 0, 30) +
          thanhDiem('Độ mới', ct.moi || 0, 20) +
          thanhDiem('Số ads nhân bản', ct.scale || 0, 25) +
          thanhDiem('Top lượt hiển thị', ct.hienThi || 0, 15) +
          thanhDiem('Page có nhiều bài win', ct.page || 0, 10) +
        '</div></div>' +
        '<div class="ct-lien-ket">' +
          (b.linkAll ? '<a href="' + esc(b.linkAll) + '" target="_blank" rel="noopener">' + ic('trang') + ' Mọi ads của page</a>' : '') +
          (b.linkDich ? '<a href="' + esc(b.linkDich) + '" target="_blank" rel="noopener">' + ic('ngoai') + ' Trang bán hàng</a>' : '') +
          (b.anhGoc ? '<a href="' + esc(b.anhGoc) + '" target="_blank" rel="noopener">' + ic('anh') + ' Ảnh gốc</a>' : '') +
          (b.video && !videoHetHan(b) ? '<a href="' + esc(linkTaiVideo(b)) + '"' + (QUA_HTTP ? ' download' : ' target="_blank" rel="noopener"') + '>' + ic('tai') + ' Tải video</a>' : '') +
        '</div>' +
        (ndVi ? '<div class="ct-khoi"><h3>Nội dung quảng cáo · bản dịch tiếng Việt</h3><p class="noi-dung' + (dai ? ' gon' : '') + '" id="noi-dung">' + esc(ndVi) + '</p>' +
          (dai ? '<button type="button" class="nut-chu" id="xem-them">Xem toàn bộ</button>' : '') +
          '<details class="nd-goc-ads"><summary>Bản gốc tiếng ' + esc(tenNuoc(b.nuoc)) + '</summary><p class="noi-dung">' + esc(nd) + '</p></details></div>'
        : nd ? '<div class="ct-khoi"><h3>Nội dung quảng cáo</h3><p class="noi-dung' + (dai ? ' gon' : '') + '" id="noi-dung">' + esc(nd) + '</p>' +
          (dai ? '<button type="button" class="nut-chu" id="xem-them">Xem toàn bộ</button>' : '') + '</div>' : '') +
        (b.tuKhoa.length ? '<div class="ct-khoi"><h3>Tìm thấy qua từ khóa</h3><div class="the-tu-khoa">' + b.tuKhoa.map(function (k) { return '<span>' + esc(k) + '</span>'; }).join('') + '</div></div>' : '') +
        '<p class="ct-ghi">Máy săn thấy lần đầu ' + ngayDu(b.lanDau) + ', lần cuối ' + ngayDu(b.lanCuoi) + '.</p>' +
      '</div>';
  }

  var laDienThoai = window.matchMedia('(max-width: 1023px)');
  var truocKhiMo = null;
  function moNgan(id) {
    if (quet.mo) dongBangQuet();
    if (videoDangPhat && $('#chi-tiet').contains(videoDangPhat.khung)) dungVideo();
    if (!dangMo) truocKhiMo = document.activeElement;
    dangMo = id;
    veNgan();
    var el = $('#chi-tiet');
    el.hidden = false;
    $('#man-che').hidden = false;
    if (laDienThoai.matches) document.documentElement.classList.add('khoa-cuon');
    el.scrollTop = 0;
    el.focus({ preventScroll: true });
    danhDauDong();
  }
  function dongNgan() {
    if (!dangMo) return;
    if (videoDangPhat && $('#chi-tiet').contains(videoDangPhat.khung)) dungVideo();
    dangMo = null;
    $('#chi-tiet').hidden = true;
    $('#man-che').hidden = true;
    document.documentElement.classList.remove('khoa-cuon');
    danhDauDong();
    if (truocKhiMo && truocKhiMo.focus && document.contains(truocKhiMo)) truocKhiMo.focus({ preventScroll: true });
  }
  function danhDauDong() {
    var dong = document.querySelectorAll('.khung-bang tbody tr[data-id]');
    for (var i = 0; i < dong.length; i++) {
      var chon = dong[i].getAttribute('data-id') === dangMo;
      dong[i].setAttribute('aria-selected', String(chon));
      if (chon) dong[i].scrollIntoView({ block: 'nearest' });
    }
    var the = document.querySelectorAll('.the-video[data-the]');
    for (var j = 0; j < the.length; j++) {
      var dc = the[j].getAttribute('data-the') === dangMo;
      the[j].classList.toggle('dang-chon', dc);
      if (dc && laDienThoai.matches === false) the[j].scrollIntoView({ block: 'nearest' });
    }
  }
  function diChuyen(buoc) {
    if (!dsDangHien.length) return;
    var i = -1;
    for (var j = 0; j < dsDangHien.length; j++) if (dsDangHien[j].id === dangMo) { i = j; break; }
    i = i < 0 ? 0 : Math.max(0, Math.min(dsDangHien.length - 1, i + buoc));
    if (man === 'tong-quan' && i >= soHien) { soHien = i + 1; veThanBai(); }
    if (man === 'video' && i >= soVideoHien) { soVideoHien = i + 1; giuVideo('#man-video', veLuoiVideo); }
    if (man === 'tiktok' && i >= soTikHien) { soTikHien = i + 1; giuVideo('#khoi-tiktok', veLuoiTiktok); }
    if (man === 'douyin' && i >= soDyHien) { soDyHien = i + 1; giuVideo('#khoi-douyin', veLuoiDouyin); }
    if (man === '1688' && i >= soSpHien) { soSpHien = i + 1; veLuoi1688(); }
    moNgan(dsDangHien[i].id);
  }

  // ---------- Gửi cho team ----------
  function vanBanGui(b) {
    if (b.sp) {
      return [
        '[' + b.ma + '] ' + b.ten,
        '1688: đã bán ' + (b.daBanChu || so(b.daBan)) + (b.muaLai != null ? ' · mua lại ' + b.muaLai + '%' : '') + (b.sao != null ? ' · ' + b.sao + ' sao' : ''),
        'Giá nhập ' + giaTe(b.gia) + ' ≈ ' + tienNgan(b.giaVnd) + ' (chưa gồm ship)' + (b.datToiThieu ? ' · đặt ít nhất ' + so(b.datToiThieu) : '') + ' · ' + (TEN_NGANH_DAI[b.nganh] || 'Khác') + ' · điểm ' + b.diem + '/100',
        'Sản phẩm: ' + b.link1688
      ].join('\n');
    }
    if (b.dy) {
      return [
        '[' + b.ma + '] ' + b.ten,
        'Douyin: ' + so(b.like) + ' lượt thích, ' + so(b.luu) + ' lượt lưu, ' + so(b.chiaSe) + ' chia sẻ, ' + so(b.binhLuan) + ' bình luận',
        'Đăng ' + ngayGiay(b.ngayDang) + (b.likeNgay ? ' · khoảng ' + so(b.likeNgay) + ' like mỗi ngày' : '') + ' · ' + (TEN_NGANH_DAI[b.nganh] || 'Khác') + ' · ' + TEN_NHAN_TIK[b.nhan] + ' · điểm ' + b.diem + '/100',
        'Video: ' + b.linkDouyin
      ].join('\n');
    }
    if (b.tik) {
      return [
        '[' + b.ma + '] ' + b.ten,
        'TikTok: ' + so(b.like) + ' lượt thích, ' + so(b.luu) + ' lượt lưu, ' + so(b.chiaSe) + ' chia sẻ, ' + so(b.binhLuan) + ' bình luận' + (b.xem ? ', ' + so(b.xem) + ' lượt xem' : ''),
        (b.ngayDang ? 'Đăng ' + ngayGiay(b.ngayDang) + (b.likeNgay ? ' · khoảng ' + so(b.likeNgay) + ' like mỗi ngày' : '') + ' · ' : '') + (TEN_NGANH_DAI[b.nganh] || 'Khác') + ' · ' + TEN_NHAN_TIK[b.nhan] + ' · điểm ' + b.diem + '/100' + (b.quangCao ? ' · video quảng cáo' : ''),
        'Video: ' + b.linkTikTok
      ].join('\n');
    }
    return [
      '[' + b.ma + '] ' + b.ten,
      'Page: ' + b.page + ' (' + so(b.likes) + ' lượt thích page' + (b.caMap ? ', page cá mập ' + b.soBaiPage + ' bài win' : '') + ')',
      'Ngành: ' + (TEN_NGANH_DAI[b.nganh] || 'Khác') + ' · ' + TEN_NHAN[b.nhanMa],
      'Điểm ' + b.diem + '/100 · chạy ' + b.soNgay + ' ngày (' + ngayDu(b.batDau) + ' → ' + ngayDu(b.chayDen) + ') · ' + so(b.tongAds) + ' ads' + (b.hang ? ' · top #' + b.hang + ' hiển thị' : ''),
      'Bài ads: ' + b.linkBai,
      b.linkAll ? 'Mọi ads của page: ' + b.linkAll : '',
      b.linkDich ? 'Trang bán hàng: ' + b.linkDich : ''
    ].filter(Boolean).join('\n');
  }
  function chepChu(s) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(s);
    return new Promise(function (ok, loi) {
      var t = document.createElement('textarea');
      t.value = s; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { if (document.execCommand('copy')) ok(); else loi(); } catch (e) { loi(e); }
      document.body.removeChild(t);
    });
  }
  function guiTeam(b) {
    var s = vanBanGui(b);
    if (navigator.share && laDienThoai.matches) { navigator.share({ title: b.ma + ' ' + b.ten, text: s }).catch(function () {}); return; }
    chepChu(s).then(function () { baoNhanh('Đã chép thông tin bài ' + b.ma + ', dán vào Zalo để gửi team'); },
      function () { baoNhanh('Trình duyệt chặn chép tự động, hãy mở bài ads và chép link'); });
  }
  var hen = null;
  // giu: việc còn đang chạy, thông báo đứng yên tới khi có thông báo sau
  function baoNhanh(s, giu) {
    var el = $('#thong-bao');
    el.textContent = s; el.classList.add('hien');
    clearTimeout(hen);
    if (!giu) hen = setTimeout(function () { el.classList.remove('hien'); }, Math.max(2600, String(s).length * 60));
  }

  // ---------- Video ----------
  var VIDEO_MOI_LAN = 48;
  var soVideoHien = VIDEO_MOI_LAN;
  var videoDangPhat = null; // { khung, v, hen }
  // Qua máy chủ: máy chủ phát bản đã lưu, link còn hạn, hoặc (TikTok) tự lấy link mới khi link cũ hết hạn
  // Mở file trực tiếp thì chỉ phát được link còn hạn
  function videoHetHan(b) {
    if (b.videoLuu || QUA_HTTP) return false;
    return !b.videoUrl || (!!b.videoHetHan && b.videoHetHan * 1000 < Date.now());
  }
  function nguonVideo(b) {
    if (QUA_HTTP) return (b.tay ? 'api/video-tay/' : b.dy ? 'api/video-douyin/' : b.tik ? 'api/video-tiktok/' : 'api/video/') + b.id;
    return b.videoLuu || b.videoUrl || '';
  }
  function linkTaiVideo(b) { return QUA_HTTP ? nguonVideo(b) + '?tai=1' : nguonVideo(b); }

  // ---------- Duyệt video: đưa vào PAO để sửa ----------
  // Máy chủ tải video về máy (nếu chưa có), tạo dự án PAO dọc 1080×1920 có sẵn video trên timeline rồi mở thẳng phần sửa video của PAO.
  // Chỉ làm được khi mở trang qua máy chủ; mỗi lần làm một video. Nút nằm dưới chân thẻ, có chữ, để thấy ngay.
  var lamVideoId = null;
  // Chọn nhiều để duyệt (màn Video): null là đang không chọn; còn lại { mã video: true }, thuTuChon giữ thứ tự bấm
  var chonDuyet = null, thuTuChon = [];
  var MAX_CHON = 30;
  function nutLamVideo(b) {
    if (!QUA_HTTP) return '';
    if (chonDuyet) {
      var co = !!chonDuyet[b.id];
      return '<button type="button" class="nut-duyet nut-chon-duyet" data-chon-duyet="' + b.id + '" aria-pressed="' + co + '" aria-label="Chọn video ' + b.ma + ' để duyệt">' +
        ic(co ? 'xong' : 'cong') + '<span>' + (co ? 'Đã chọn' : 'Chọn video này') + '</span></button>';
    }
    var dang = lamVideoId === b.id;
    var lai = daLamVideo(b);
    var nut = '<button type="button" class="nut-duyet' + (lai ? ' da-duyet' : '') + '" data-lam-video="' + b.id + '"' + (lai ? ' data-lai="1"' : '') + (dang ? ' disabled aria-busy="true"' : '') +
      ' title="' + (lai ? 'Video này đã làm rồi. Bấm để gõ lệnh làm thêm một bản khác' : 'Gõ lệnh cho Claude sửa video này, hoặc mở thẳng trong PAO') + '" aria-label="' + (lai ? 'Duyệt lại' : 'Duyệt') + ' video ' + b.ma + '">' +
      ic(lai ? 'xong' : 'lamVideo') + '<span>' + (dang ? 'Đang mở trong PAO…' : lai ? 'Duyệt lại' : 'Duyệt video') + '</span></button>';
    if (!daDuyet[nguonCua(b) + ':' + b.id]) return nut;
    return '<div class="kho-hai-nut">' + nut + '<button type="button" class="nut-duyet nut-phu" data-mo-du-an="' + b.id + '" data-nguon="' + nguonCua(b) + '" title="Video này đã duyệt: mở dự án mới nhất trong PAO" aria-label="Mở dự án của video ' + b.ma + '">' + ic('thuMuc') + '<span>Mở dự án</span></button></div>';
  }
  // Video đã duyệt: đã có dự án, hoặc đã gửi vào Kho (kể cả đang chờ làm)
  function daLamVideo(b) {
    var ng = nguonCua(b);
    if (daDuyet[ng + ':' + b.id]) return true;
    return !!(khoDl && khoDl.ds.some(function (m) { return m.nguon === ng && String(m.maVideo) === String(b.id); }));
  }
  function datNutLamVideo(id, dang) {
    var nut = document.querySelectorAll('[data-lam-video="' + id + '"]');
    for (var i = 0; i < nut.length; i++) {
      nut[i].disabled = dang;
      if (dang) nut[i].setAttribute('aria-busy', 'true'); else nut[i].removeAttribute('aria-busy');
      var chu = nut[i].querySelector('span');
      if (chu) chu.textContent = dang ? 'Đang mở trong PAO…' : nut[i].hasAttribute('data-lai') ? 'Duyệt lại' : 'Duyệt video';
    }
  }
  function lamVideo(id) {
    var b = timMuc(id);
    if (!b || !QUA_HTTP) return;
    if (lamVideoId) { baoNhanh(lamVideoId === id ? 'Video này đang được làm, đợi chút' : 'Đang làm một video khác, đợi xong rồi bấm tiếp'); return; }
    lamVideoId = id; datNutLamVideo(id, true);
    baoNhanh('Đang tải video…', true);
    goiApi(nguonVideo(b) + '/luu')
      .then(function () {
        baoNhanh('Đang tạo dự án PAO…', true);
        return goiApi('api/lam-video', { nguon: nguonCua(b), id: id, ten: b.ten });
      })
      .then(function (d) { baoNhanh((d.daMo ? 'Đã mở trong PAO: ' : 'Đã tạo dự án PAO: ') + d.ten); },
        function (e) { baoNhanh(e instanceof TypeError ? 'Không gọi được máy chủ săn hàng, thử lại sau' : e.message); })
      .then(function () { lamVideoId = null; datNutLamVideo(id, false); });
  }
  // ---------- Video nhập tay: dán link Facebook, máy chủ đọc và tải video về ----------
  // Thẻ dùng chung nút Duyệt video / Làm video với màn Video (nguồn 'tay'). Đang tải thì hỏi lại máy chủ mỗi 1,5 giây.
  var TAY = null, tayLoi = '', henTay = 0, dangThemTay = false, kyNavTay = '';
  function timTay(id) { if (!TAY) return null; for (var i = 0; i < TAY.length; i++) if (TAY[i].id === id) return TAY[i]; return null; }
  function tayCoViec() { return !!(TAY && TAY.some(function (x) { return x.trangThai === 'dang-doc' || x.trangThai === 'cho' || x.trangThai === 'dang-tai' || x.trangThai === 'chuyen-ma'; })); }
  function nhanTay(ds) {
    TAY = ds.map(function (x) { x.tay = true; x.ma = x.id; return x; });
    tayLoi = '';
    var ky = TAY.length + '|' + tayCoViec();
    if (ky !== kyNavTay) { kyNavTay = ky; veNav(); }
    if (man === 'nhap-tay') capNhatTay();
  }
  function taiTay() {
    clearTimeout(henTay);
    if (!QUA_HTTP) return Promise.resolve();
    return fetch('api/video-tay', { cache: 'no-store' }).then(function (r) {
      return r.json().then(function (d) { if (!r.ok) throw new Error(d.loi || 'Máy chủ báo lỗi ' + r.status); return d; });
    }).then(function (d) { nhanTay(d.ds || []); }, function (e) {
      tayLoi = e instanceof TypeError ? 'không gọi được máy chủ săn hàng' : e.message;
      if (man === 'nhap-tay') capNhatTay();
    }).then(function () {
      if (!tayCoViec()) return;
      var doc = TAY.some(function (x) { return x.trangThai === 'dang-doc'; });
      henTay = setTimeout(taiTay, doc ? 700 : 1500);
    });
  }
  function veNhapTay() {
    var el = $('#man-nhap-tay');
    if (!QUA_HTTP) {
      el.innerHTML = '<section class="khoi khoi-lon"><div class="trong-bang">Video nhập tay cần mở trang qua máy chủ nội bộ: mở Săn hàng win trong PAO.</div></section>';
      return;
    }
    el.innerHTML = '<section class="khoi khoi-lon" aria-labelledby="t-tay">' +
      '<div class="khoi-dau"><h2 id="t-tay">Video nhập tay<span class="dem" id="dem-tay"></span></h2></div>' +
      '<form class="nt-form" id="nt-form" novalidate>' +
        '<label class="nt-o">' + ic('lienKet') + '<span class="an-chu">Link video Facebook</span>' +
          '<input id="nt-link" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Dán link video, reel hoặc Thư viện quảng cáo Facebook"></label>' +
        '<button type="submit" class="nut-trang nut-den nt-them" id="nt-them">' + ic('cong') + '<span>Thêm</span></button>' +
      '</form>' +
      '<p class="nt-loi" id="nt-loi" role="alert" hidden></p>' +
      '<div class="cuon-video" id="cuon-tay"></div></section>';
    $('#nt-form').addEventListener('submit', function (e) { e.preventDefault(); themTay(); });
    // Dán link Facebook là chạy luôn, không cần bấm Thêm. Trong PAO, ⌘V đi qua PAO nên trang có khi không nhận sự kiện
    // "paste": nhận biết bằng ô nhập có thêm cả đoạn chữ một lúc (gõ tay mỗi lần một chữ thì vẫn bấm Thêm).
    var oLink = $('#nt-link'), henDan = 0;
    oLink._dai = 0; // độ dài chữ trong ô lần trước; máy xóa ô thì đặt lại 0
    function danXong() {
      clearTimeout(henDan);
      henDan = setTimeout(function () { var o = $('#nt-link'); if (o && /(facebook\.com|fb\.com|fb\.watch)\//i.test(o.value)) themTay(); }, 120);
    }
    oLink.addEventListener('paste', danXong);
    oLink.addEventListener('input', function (e) {
      var dai = oLink.value.length, them = dai - (oLink._dai || 0);
      oLink._dai = dai;
      if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop' || them >= 12) danXong();
    });
    capNhatTay();
    taiTay();
    if (!laDienThoai.matches) $('#nt-link').focus();
  }
  function themTay() {
    var o = $('#nt-link'), loi = $('#nt-loi');
    if (!o || dangThemTay) return;
    var chu = o.value.trim();
    if (!chu) { o.focus(); return; }
    dangThemTay = true; datNutThem(true); loi.hidden = true;
    goiApi('api/video-tay', { link: chu }).then(function (d) {
      var oo = $('#nt-link');
      if (oo) { oo.value = ''; oo._dai = 0; }
      nhanTay(d.ds || []);
      if (d.soTrung) baoNhanh((d.soTrung > 1 ? d.soTrung + ' video' : 'Video này') + ' đã có trong danh sách, em đưa lên đầu' + (d.soLink ? '. Đang đọc ' + d.soLink + ' link mới' : ''));
      else if (!d.soLink) baoNhanh('Link này đang được đọc');
      taiTay();
    }, function (e) {
      var l = $('#nt-loi');
      if (!l) return;
      l.textContent = e instanceof TypeError ? 'Không gọi được máy chủ săn hàng, thử lại sau' : e.message;
      l.hidden = false;
    }).then(function () { dangThemTay = false; datNutThem(false); });
  }
  function datNutThem(dang) {
    var n = $('#nt-them');
    if (!n) return;
    n.disabled = dang;
    if (dang) n.setAttribute('aria-busy', 'true'); else n.removeAttribute('aria-busy');
    n.innerHTML = dang ? '<span class="vong-nho" aria-hidden="true"></span><span>Đang quét…</span>' : ic('cong') + '<span>Thêm</span>';
  }
  function capNhatTay() {
    var cuon = $('#cuon-tay');
    if (!cuon) return;
    $('#dem-tay').textContent = TAY && TAY.length ? so(TAY.length) : '';
    if (!TAY) {
      cuon.innerHTML = '<div class="trong-bang">' + (tayLoi ? 'Không tải được danh sách (' + esc(tayLoi) + ').' : 'Đang tải…') + '</div>';
      return;
    }
    if (!TAY.length) {
      cuon.innerHTML = '<div class="trong-bang nt-trong">' + ic('lienKet') + '<span>Chưa có video nào. Dán link video Facebook vào ô trên rồi bấm Thêm.</span></div>';
      return;
    }
    var luoi = cuon.querySelector('.luoi-tay');
    if (!luoi) { cuon.innerHTML = '<div class="luoi-video luoi-tay"></div>'; luoi = cuon.firstChild; }
    // Thẻ không đổi giữ nguyên (video đang phát không bị tắt), thẻ đổi thì vẽ lại, rồi xếp theo danh sách
    var coSan = {};
    Array.prototype.forEach.call(luoi.children, function (n) { coSan[n.getAttribute('data-the')] = n; });
    var truoc = null;
    TAY.forEach(function (b) {
      var ky = kyTay(b), n = coSan[b.id];
      if (!n || n.getAttribute('data-ky') !== ky) {
        var tam = document.createElement('div');
        tam.innerHTML = theTay(b, ky);
        var moi = tam.firstChild;
        if (n) luoi.replaceChild(moi, n);
        n = moi;
      }
      delete coSan[b.id];
      var sau = truoc ? truoc.nextSibling : luoi.firstChild;
      if (n !== sau) luoi.insertBefore(n, sau);
      truoc = n;
    });
    Object.keys(coSan).forEach(function (k) { luoi.removeChild(coSan[k]); });
  }
  function kyTay(b) { return [b.trangThai, b.tienDo, b.coFile, b.loi, b.anh, !!chonDuyet, !!daDuyet['tay:' + b.id]].join('|'); }
  function thoiLuong(giay) {
    if (!giay) return '';
    var t = Math.round(giay), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), g = t % 60;
    function hai(n) { return (n < 10 ? '0' : '') + n; }
    return (h ? h + ':' + hai(m) : m) + ':' + hai(g);
  }
  function soGon(n) {
    if (n == null) return '';
    return n >= 1e6 ? (Math.round(n / 1e5) / 10).toLocaleString('vi-VN') + 'Tr' : n >= 1e4 ? Math.round(n / 1e3).toLocaleString('vi-VN') + 'K' : so(n);
  }
  // Thẻ của link đang đọc (chưa biết là video nào): khung sáng chạy, đọc lỗi thì ghi lý do
  function linkGon(link) { return String(link || '').replace(/^https?:\/\/(www\.|m\.|web\.)?/, '').replace(/\/$/, ''); }
  function theDoc(b, ky) {
    var loi = b.trangThai === 'loi-doc';
    return '<article class="the-video the-tay the-doc" data-the="' + b.id + '" data-ky="' + esc(ky) + '" aria-label="' + (loi ? 'Không đọc được link' : 'Đang đọc link') + '"' + (loi ? '' : ' aria-busy="true"') + '>' +
      '<div class="tv-khung">' +
        (loi
          ? '<div class="tv-loi">' + ic('canhBao') + '<span>' + esc(b.loi || 'Không đọc được link này') + '</span>' +
              '<div class="tv-loi-nut"><button type="button" data-tai-lai-tay="' + b.id + '">Thử lại</button>' +
              '<a href="' + esc(b.link) + '" target="_blank" rel="noopener">Mở trên Facebook</a></div></div>'
          : '<div class="tv-cho"><span class="vong" aria-hidden="true"></span><span>Đang đọc link…</span></div>') +
        '<span class="tv-nen">Facebook</span>' +
      '</div>' +
      '<div class="tv-than">' +
        '<p class="tv-ten nt-link-gon" title="' + esc(b.link) + '">' + esc(linkGon(b.link)) + '</p>' +
        '<div class="tv-chan"><span class="tv-diem">' + gioPhut(b.themLuc) + '</span><span class="cac-nut-o">' +
          '<button type="button" class="nut-o" data-xoa-tay="' + b.id + '" title="Bỏ link này" aria-label="Bỏ link này">' + ic('dong') + '</button>' +
        '</span></div>' +
      '</div></article>';
  }
  function theTay(b, ky) {
    if (b.trangThai === 'dang-doc' || b.trangThai === 'loi-doc') return theDoc(b, ky);
    var xong = b.trangThai === 'xong' && b.coFile, loi = b.trangThai === 'loi';
    var phu = [b.page, b.dangLuc ? 'đăng ' + ngayTruoc(b.dangLuc / 1000) : ''].filter(Boolean).join(' · ');
    var chiSo = [
      b.luotXem != null ? '<span title="Lượt xem">' + ic('mat') + soGon(b.luotXem) + '</span>' : '',
      b.luotThich != null ? '<span title="Lượt thích">' + ic('thich') + soGon(b.luotThich) + '</span>' : '',
      b.binhLuan != null ? '<span title="Bình luận">' + ic('binhLuan') + soGon(b.binhLuan) + '</span>' : '',
      b.chiaSe != null ? '<span title="Chia sẻ">' + ic('chiaSe') + soGon(b.chiaSe) + '</span>' : ''
    ].join('');
    var phu2 = xong ? '' : loi
      ? '<div class="tv-loi">' + ic('canhBao') + '<span>' + esc(b.loi || 'Không tải được video') + '</span>' +
          '<div class="tv-loi-nut"><button type="button" data-tai-lai-tay="' + b.id + '">Thử lại</button>' +
          '<a href="' + esc(b.link) + '" target="_blank" rel="noopener">Mở trên Facebook</a></div></div>'
      : '<div class="tv-cho"><span class="vong" aria-hidden="true"></span><span>' +
          (b.trangThai === 'cho' ? 'Chờ tải…' : b.trangThai === 'chuyen-ma' ? 'Đang xử lý video…' : 'Đang tải ' + (b.tienDo ? b.tienDo + '%' : '…')) + '</span>' +
          (b.trangThai === 'dang-tai' ? '<span class="nt-thanh"><span style="width:' + (b.tienDo || 0) + '%"></span></span>' : '') + '</div>';
    return '<article class="the-video the-tay' + lopChon(b) + '" data-the="' + b.id + '" data-ky="' + esc(ky) + '" aria-label="' + esc(b.ten) + '">' +
      '<div class="tv-khung" data-khung="' + b.id + '">' +
        (b.anh ? '<img src="' + esc(b.anh) + '" alt="" loading="lazy" decoding="async">' : '<span class="tv-khong-anh">' + ic('phim') + '</span>') +
        (xong ? '<button type="button" class="tv-phat" data-phat="' + b.id + '" aria-label="Phát video">' + ic('phat', 'dac') + '</button>' : phu2) +
        (b.thoiLuong ? '<span class="tv-goc" title="Thời lượng">' + thoiLuong(b.thoiLuong) + '</span>' : '') + '<span class="tv-nen">Facebook</span>' +
      '</div>' +
      '<div class="tv-than">' +
        '<a class="tv-ten" href="' + esc(b.link) + '" target="_blank" rel="noopener" title="' + esc(b.ten) + '">' + esc(b.ten || 'Video Facebook') + '</a>' +
        '<p class="tv-page" title="' + esc(phu) + '">' + esc(phu || 'Facebook') + '</p>' +
        (chiSo ? '<p class="tv-so">' + chiSo + '</p>' : '') +
        '<div class="tv-chan">' +
          '<span class="tv-diem" title="Lúc thêm">' + gioPhut(b.themLuc) + '</span>' +
          '<span class="cac-nut-o">' +
            '<a class="nut-o" href="' + esc(b.link) + '" target="_blank" rel="noopener" title="Xem trên Facebook" aria-label="Xem video trên Facebook">' + ic('ngoai') + '</a>' +
            (xong ? '<a class="nut-o" href="api/video-tay/' + b.id + '?tai=1" download title="Tải video về máy" aria-label="Tải video về máy">' + ic('tai') + '</a>' : '') +
            '<button type="button" class="nut-o" data-xoa-tay="' + b.id + '" title="Xóa khỏi danh sách" aria-label="Xóa video khỏi danh sách">' + ic('thung') + '</button>' +
          '</span>' +
        '</div>' + (loi ? '' : nutLamVideo(b)) +
      '</div></article>';
  }
  function taiLaiTay(id) {
    goiApi('api/video-tay/' + id + '/tai-lai').then(function (d) { nhanTay(d.ds || []); taiTay(); },
      function (e) { baoNhanh(e instanceof TypeError ? 'Không gọi được máy chủ săn hàng, thử lại sau' : e.message); });
  }
  function xoaVideoTay(id) {
    var b = timTay(id);
    if (!b) return;
    var laDoc = /^doc-/.test(id);
    if (!laDoc && !window.confirm('Xóa video "' + (b.ten || 'Facebook').slice(0, 60) + '" khỏi danh sách? File video trên máy cũng bị xóa.')) return;
    if (videoDangPhat && videoDangPhat.khung && videoDangPhat.khung.getAttribute('data-khung') === id) dungVideo();
    goiApi('api/video-tay/' + id + '/xoa').then(function (d) { nhanTay(d.ds || []); if (!laDoc) baoNhanh('Đã xóa video'); },
      function (e) { baoNhanh(e instanceof TypeError ? 'Không gọi được máy chủ săn hàng, thử lại sau' : e.message); });
  }

  // ---------- Kho video: Claude sửa video theo lệnh ----------
  // Bấm Duyệt video: hộp thoại cho gõ lệnh. Gửi đi thì máy chủ dựng dự án PAO, cho Claude Code của anh sửa theo lệnh,
  // rồi PAO xuất video vào thư mục Kho video (Cài đặt, mặc định Desktop › PAO › Kho video). Màn Kho video theo dõi tiến độ và giữ các video đã xong.
  var khoDl = null; // { ds, coClaude, coPao, dangChay }
  var khoLoi = '';
  var henKho = null;
  // Khóa mới khi Opus thành mặc định (12/12/2026), để ai cũng bắt đầu lại từ Opus một lần
  var KHOA_MO_HINH = 'san-hang-mo-hinh-claude-2';
  var MO_HINH_CLAUDE = [
    { k: 'opus', ten: 'Claude Opus 5.5 · kỹ nhất, mặc định' },
    { k: 'sonnet', ten: 'Claude Sonnet 5.5 · nhanh, đỡ tốn lượt' },
    { k: 'haiku', ten: 'Claude Haiku 5.5 · nhanh nhất, việc đơn giản' }
  ];
  var GOI_Y_LENH = [
    'Thêm phụ đề tiếng Việt',
    'Dịch lời sang tiếng Việt và lồng tiếng',
    'Cắt còn 15–20 giây, giữ đoạn hay nhất',
    'Thêm tiêu đề giá sốc ở 3 giây đầu',
    'Bỏ các đoạn im lặng',
    'Chèn nhạc nền vui, nhỏ dưới lời nói'
  ];
  var TT_KHO = {
    cho: { ten: 'Đang chờ', lop: 'trong' },
    'dang-tao': { ten: 'Đang chuẩn bị', lop: 'xanh' },
    'dang-sua': { ten: 'Claude đang sửa', lop: 'xanh' },
    'dang-xuat': { ten: 'Đang xuất', lop: 'xanh' },
    xong: { ten: 'Xong', lop: 'tot' },
    loi: { ten: 'Lỗi', lop: 'kem' },
    'da-dung': { ten: 'Đã dừng', lop: 'trong' }
  };
  var TEN_NGUON_KHO = { fb: 'Facebook', tiktok: 'TikTok', douyin: 'Douyin', tay: 'Facebook' };
  // Video đã có dự án PAO (đã duyệt): "nguon:ma" -> true, máy chủ gửi kèm danh sách kho
  var daDuyet = {};
  function nhanDaDuyet(ds) {
    var moi = {};
    (ds || []).forEach(function (k) { moi[k] = true; });
    var doi = Object.keys(moi).sort().join('|') !== Object.keys(daDuyet).sort().join('|');
    daDuyet = moi;
    if (doi && man !== 'kho') veTatCa();
    if (doi && man === 'nhap-tay') capNhatTay();
  }
  function khoDangLam(m) { return m.trangThai === 'cho' || m.trangThai === 'dang-tao' || m.trangThai === 'dang-sua' || m.trangThai === 'dang-xuat'; }
  function khoCoViec() { return !!(khoDl && khoDl.ds.some(khoDangLam)); }
  function mucKho(id) { return khoDl ? khoDl.ds.filter(function (m) { return m.id === id; })[0] || null : null; }

  // Hỏi máy chủ; còn việc đang làm thì hỏi lại sau 2 giây, đang xem Kho thì 20 giây
  function taiKho() {
    if (!QUA_HTTP) return Promise.resolve();
    clearTimeout(henKho);
    var navTruoc = khoDl ? khoDl.ds.length + '|' + khoCoViec() : '';
    return fetch('api/kho', { cache: 'no-store' }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(d.loi || 'Máy chủ báo lỗi ' + r.status);
        return d;
      });
    }).then(function (d) {
      khoDl = d; khoLoi = '';
      nhanDaDuyet(d.daDuyet);
      if (navTruoc !== khoDl.ds.length + '|' + khoCoViec()) veNav();
      if (man === 'kho') capNhatKho();
      var hn = $('#hop-duyet');
      if (hopNoiDung && hn && hn.open) veHopNoiDung(hn);
    }, function (e) {
      khoLoi = e instanceof TypeError ? 'không gọi được máy chủ săn hàng' : e.message;
      if (man === 'kho') capNhatKho();
    }).then(function () {
      var cho = khoCoViec() ? 2000 : man === 'kho' ? 20000 : 0;
      if (cho) henKho = setTimeout(taiKho, cho);
    });
  }

  function veKho() {
    var el = $('#man-kho');
    if (!QUA_HTTP) {
      el.innerHTML = '<section class="khoi khoi-lon"><div class="trong-bang">Kho video cần mở trang qua máy chủ nội bộ: mở Săn hàng win trong PAO.</div></section>';
      return;
    }
    el.innerHTML = '<section class="khoi khoi-lon" aria-labelledby="t-kho">' +
      '<div class="khoi-dau"><h2 id="t-kho">Kho video<span class="dem" id="dem-kho"></span></h2>' +
        '<span class="ghi-nho">File nằm ở ' + esc((khoDl && khoDl.thuMucKho) || 'Desktop › PAO › Kho video') + '</span></div>' +
      '<div id="kho-bao"></div>' +
      '<div class="cuon-video" id="cuon-kho"></div></section>';
    capNhatKho();
    taiKho();
  }
  function baoThieuClaude() {
    return '<p class="kho-canh-bao">' + ic('canhBao') + '<span>Chưa tìm thấy Claude Code trên máy này. Cài Claude Code (hoặc tiện ích Claude Code trong VS Code) và đăng nhập gói Claude để Claude sửa được video.</span></p>';
  }
  function capNhatKho() {
    var cuon = $('#cuon-kho');
    if (!cuon) return;
    $('#dem-kho').textContent = khoDl ? so(khoDl.ds.length) : '';
    $('#kho-bao').innerHTML = khoDl && !khoDl.coClaude ? baoThieuClaude() : '';
    if (!khoDl) {
      cuon.innerHTML = '<div class="trong-bang">' + (khoLoi ? 'Không tải được kho (' + esc(khoLoi) + ').<button type="button" class="nut-xoa-loc" id="thu-lai-kho">Thử lại</button>' : 'Đang tải kho…') + '</div>';
      return;
    }
    if (!khoDl.ds.length) {
      cuon.innerHTML = '<div class="trong-bang">Kho chưa có video nào. Ở màn Video, bấm Duyệt video dưới một video rồi gõ lệnh: Claude sửa xong sẽ đưa video vào đây.<button type="button" class="nut-xoa-loc" data-man="video">Tới màn Video</button></div>';
      return;
    }
    var luoi = cuon.querySelector('.luoi-kho');
    if (!luoi) { cuon.innerHTML = '<div class="luoi-video luoi-kho"></div>'; luoi = cuon.firstChild; }
    // Thẻ không đổi giữ nguyên (video đang phát không bị tắt), thẻ đổi thì vẽ lại, rồi xếp theo danh sách
    var coSan = {};
    Array.prototype.forEach.call(luoi.children, function (n) { coSan[n.getAttribute('data-kho')] = n; });
    var truoc = null;
    khoDl.ds.forEach(function (m) {
      var ky = kyKho(m), n = coSan[m.id];
      if (!n || n.getAttribute('data-ky') !== ky) {
        var tam = document.createElement('div');
        tam.innerHTML = theKho(m, ky);
        var moi = tam.firstChild;
        if (n) luoi.replaceChild(moi, n);
        n = moi;
      }
      delete coSan[m.id];
      var sau = truoc ? truoc.nextSibling : luoi.firstChild;
      if (n !== sau) luoi.insertBefore(n, sau);
      truoc = n;
    });
    Object.keys(coSan).forEach(function (k) { luoi.removeChild(coSan[k]); });
  }
  function phutDaChay(m) {
    var p = Math.floor((Date.now() - (m.batDauLuc || m.taoLuc)) / 60000);
    return p < 1 ? 'vừa bắt đầu' : 'đã chạy ' + p + ' phút';
  }
  function viTriCho(m) {
    var truoc = khoDl.ds.filter(function (x) { return x.trangThai === 'cho' && x.taoLuc < m.taoLuc; }).length;
    return truoc ? 'còn ' + truoc + ' video chờ trước' : 'sắp tới lượt';
  }
  function kyKho(m) {
    return [m.trangThai, m.buoc, m.coFile, m.coDuAn, m.tomTat, m.caption, m.hashtag, m.loi, khoDangLam(m) ? phutDaChay(m) + viTriCho(m) : ''].join('|');
  }
  function theKho(m, ky) {
    var tt = TT_KHO[m.trangThai] || TT_KHO.loi;
    var dang = khoDangLam(m);
    var nen = TEN_NGUON_KHO[m.nguon] || '';
    var ten = m.ten || 'Video ' + nen;
    var anh = /^(https:\/\/|anh)/.test(m.anh || '') ? m.anh : '';
    var khung;
    if (m.trangThai === 'xong' && m.coFile) {
      khung = '<video src="api/kho/' + m.id + '/video#t=0.1" controls playsinline preload="metadata" aria-label="Video đã sửa: ' + esc(ten) + '"></video>';
    } else {
      khung = (anh ? '<img src="' + esc(anh) + '" alt="" loading="lazy" decoding="async">' : '<span class="tv-khong-anh">' + ic('phim') + '</span>') +
        '<div class="kho-phu" role="status">' +
          (m.trangThai === 'cho' ? ic('dongHo') : dang ? '<span class="vong"></span>' : ic(m.trangThai === 'loi' ? 'canhBao' : m.trangThai === 'xong' ? 'canhBao' : 'dung')) +
          '<span>' + esc(dang ? m.buoc || tt.ten : m.trangThai === 'xong' ? 'File video không còn trong Kho video' : tt.ten) + '</span>' +
          (dang ? '<span class="kho-phu-nho">' + (m.trangThai === 'cho' ? viTriCho(m) : phutDaChay(m)) + '</span>' : '') +
        '</div>';
    }
    var nutO = '', nutChinh;
    if (dang) {
      nutChinh = '<button type="button" class="nut-duyet nut-kho-dung" data-kho-hanh="dung" data-kho-id="' + m.id + '">' + ic('dung') + '<span>' + (m.trangThai === 'cho' ? 'Bỏ khỏi hàng chờ' : 'Dừng') + '</span></button>';
    } else {
      if (m.trangThai === 'xong' && m.coFile) {
        nutO += '<a class="nut-o" href="api/kho/' + m.id + '/video?tai=1" download title="Tải video về" aria-label="Tải video ' + esc(ten) + '">' + ic('tai') + '</a>' +
          '<button type="button" class="nut-o" data-kho-hanh="finder" data-kho-id="' + m.id + '" title="Hiện file trong Finder" aria-label="Hiện file trong Finder">' + ic('thuMuc') + '</button>';
      }
      if (m.coDuAn && m.trangThai !== 'xong') nutO += '<button type="button" class="nut-o" data-kho-hanh="mo-pao" data-kho-id="' + m.id + '" title="Mở dự án trong PAO" aria-label="Mở dự án trong PAO">' + ic('lamVideo') + '</button>';
      nutO += '<button type="button" class="nut-o" data-kho-hanh="xoa" data-kho-id="' + m.id + '" title="Xóa khỏi kho" aria-label="Xóa khỏi kho">' + ic('thung') + '</button>';
      nutChinh = m.trangThai === 'xong'
        ? (m.coDuAn
          ? '<div class="kho-hai-nut"><button type="button" class="nut-duyet" data-kho-hanh="sua-tiep" data-kho-id="' + m.id + '">' + ic('claude') + '<span>Sửa tiếp</span></button>' +
            '<button type="button" class="nut-duyet nut-phu" data-kho-hanh="mo-pao" data-kho-id="' + m.id + '" title="Mở dự án trong PAO: sửa tay, hoặc chat với Claude trong PAO (có sẵn cuộc trò chuyện)">' + ic('lamVideo') + '<span>Mở trong PAO</span></button></div>'
          : '')
        : '<button type="button" class="nut-duyet" data-kho-hanh="thu-lai" data-kho-id="' + m.id + '">' + ic('taiLai') + '<span>Thử lại</span></button>';
    }
    return '<article class="the-video the-kho' + (dang ? ' dang-lam' : '') + '" data-kho="' + m.id + '" data-ky="' + esc(ky) + '" aria-label="' + esc(ten) + '">' +
      '<div class="tv-khung kho-khung">' + khung + (nen ? '<span class="tv-nen">' + nen + '</span>' : '') + '</div>' +
      '<div class="tv-than">' +
        '<p class="kho-ten" title="' + esc(ten) + '">' + esc(ten) + '</p>' +
        '<p class="kho-lenh" title="' + esc(m.lenh) + '">' + (m.tuId ? '<b>Sửa tiếp:</b> ' : '') + esc(m.lenh) + '</p>' +
        (m.tomTat || m.caption || m.trangThai === 'xong'
          ? '<button type="button" class="kho-xem-nd" data-kho-xem="' + m.id + '">' + ic('claude') + '<span>Xem nội dung bài &amp; lời voice</span>' + ic('phai') + '</button>'
          : '') +
        (m.trangThai === 'loi' && m.loi ? '<p class="kho-loi">' + esc(m.loi) + '</p>' : '') +
        '<div class="tv-chan"><span class="nhan ' + tt.lop + '">' + tt.ten + '</span>' +
          '<span class="tv-diem">' + gioPhut(m.trangThai === 'xong' ? m.xongLuc : m.taoLuc) + '</span>' +
          '<span class="cac-nut-o">' + nutO + '</span></div>' +
        nutChinh +
      '</div></article>';
  }

  // ---------- Hộp thoại Duyệt video ----------
  // Một video, sửa tiếp video trong kho, hoặc nhiều video đã chọn ở màn Video (cùng một lệnh, Claude làm lần lượt)
  var hopDuyet = null; // { id, tuId, ids }
  // Hộp Nội dung của một video Kho: caption, hashtag, lời voice, việc Claude đã sửa (dùng chung khung hộp Duyệt)
  var hopNoiDung = null; // mã mục kho đang xem
  function moHopNoiDung(id) {
    var hop = $('#hop-duyet');
    if (!hop || typeof hop.showModal !== 'function') return;
    hopNoiDung = id;
    veHopNoiDung(hop);
    if (!hop.open) hop.showModal();
  }
  function doanNd(tieuDe, than, nut) {
    return '<section class="nd-doan"><div class="nd-dau"><h3>' + tieuDe + '</h3>' + (nut || '') + '</div>' + than + '</section>';
  }
  function veHopNoiDung(hop) {
    var m = mucKho(hopNoiDung);
    if (!m) { hop.close(); return; }
    var ten = m.ten || 'Video không có mô tả';
    var bai = m.caption
      ? doanNd('Bài đăng', '<p class="nd-chu">' + esc(m.caption) + '</p>' + (m.hashtag ? '<p class="kho-hashtag">' + esc(m.hashtag) + '</p>' : '') +
          (m.captionVi ? '<div class="nd-dich"><span class="nd-dich-nhan">Bản dịch tiếng Việt</span><p class="nd-chu">' + esc(m.captionVi) + '</p></div>' : ''),
        '<button type="button" class="hd-nut-chu" data-kho-chep="' + m.id + '">' + ic('nhanBan') + 'Chép</button>' +
        '<button type="button" class="hd-nut-chu" data-kho-hanh="viet-caption" data-kho-id="' + m.id + '" title="Nhờ Claude viết caption khác">' + ic('taiLai') + 'Viết lại</button>')
      : doanNd('Bài đăng', '<p class="nd-trong">Chưa có caption.</p>', m.trangThai === 'xong' ? '<button type="button" class="hd-nut-chu" data-kho-hanh="viet-caption" data-kho-id="' + m.id + '">' + ic('claude') + 'Viết caption</button>' : '');
    var voice = m.voice || [];
    var loiGoc = voice.length
      ? '<details class="nd-goc"><summary>Lời giọng đọc nói trong video (' + voice.length + ' đoạn)</summary>' + voice.map(function (v) {
          return '<p><span class="nd-giay">' + thoiLuong(v.start) .replace(/^$/, '0:00') + '</span>' + esc(v.text) + '</p>';
        }).join('') + '</details>'
      : '';
    var loi = m.loiVoice
      ? '<p class="nd-chu">' + esc(m.loiVoice) + '</p>' + loiGoc
      : voice.length ? loiGoc.replace('<details class="nd-goc">', '<details class="nd-goc" open>')
      : '<p class="nd-trong">' + (m.voiceKhongDoc ? 'Video có giọng đọc nhưng không có phụ đề để đọc lại lời. Mở dự án trong PAO để nghe.' : m.tomTat && !('loiVoice' in m) ? 'Đang đọc lại lời voice từ dự án, đợi một lát…' : 'Video này không có voice.') + '</p>';
    hop.innerHTML =
      '<div class="hd-form nd-form">' +
        '<div class="hd-dau">' + anhNho(m.anh) +
          '<div class="hd-tieu-de"><h2 id="t-hop-duyet">Nội dung video</h2><p title="' + esc(ten) + '">' + esc(TEN_NGUON_KHO[m.nguon] || '') + ' · ' + esc(ten) + '</p></div>' +
          '<button type="button" class="nut-o hd-dong" data-dong-hop aria-label="Đóng">' + ic('dong') + '</button></div>' +
        bai +
        doanNd('Lời voice', loi) +
        (m.tomTat ? doanNd('Claude đã sửa', '<p class="nd-chu nd-phu">' + esc(m.tomTat) + '</p>') : '') +
        '<p class="nd-lenh"><b>Lệnh:</b> ' + esc(m.lenh || '') + '</p>' +
        '<div class="hd-chan">' +
          (m.coDuAn ? '<button type="button" class="nut-trang" data-kho-hanh="mo-pao" data-kho-id="' + m.id + '">' + ic('lamVideo') + 'Mở trong PAO</button>' : '') +
          '<span class="hd-gian"></span>' +
          '<button type="button" class="nut-trang" data-dong-hop>Đóng</button>' +
          (m.coDuAn && m.trangThai === 'xong' ? '<button type="button" class="nut-trang nut-den" data-kho-hanh="sua-tiep" data-kho-id="' + m.id + '">' + ic('claude') + 'Sửa tiếp</button>' : '') +
        '</div>' +
      '</div>';
  }
  function moHopDuyet(id, tuId, ids) {
    var hop = $('#hop-duyet');
    if (!QUA_HTTP) return;
    if (!hop || typeof hop.showModal !== 'function') { if (id) lamVideo(id); return; }
    (khoDl ? Promise.resolve() : taiKho()).then(function () { veHopDuyet(hop, id, tuId, ids); });
  }
  function anhNho(anh) {
    return anh ? '<img class="hd-anh" src="' + esc(anh) + '" alt="">' : '<span class="hd-anh hd-khong-anh">' + ic('phim') + '</span>';
  }
  // Lệnh mẫu anh đã lưu: bấm tên là lệnh vào ô gõ, dấu × để xóa
  function khoiLenhMau() {
    var mau = (khoDl && khoDl.mau) || [];
    if (!mau.length) return '';
    return '<span class="hd-mau-nhan">Lệnh mẫu</span><div class="hd-mau-ds" role="group" aria-label="Lệnh mẫu, bấm để dùng">' + mau.map(function (x, i) {
      return '<span class="hd-mau"><button type="button" class="hd-mau-dung" data-dung-mau="' + i + '" title="' + esc(x.lenh) + '">' + ic('claude') + esc(x.ten) + '</button>' +
        '<button type="button" class="hd-mau-xoa" data-xoa-mau="' + i + '" title="Xóa lệnh mẫu" aria-label="Xóa lệnh mẫu ' + esc(x.ten) + '">' + ic('dong') + '</button></span>';
    }).join('') + '</div>';
  }
  function oLuuMau(mo) {
    if (!mo) return '<button type="button" class="hd-nut-chu" data-mo-luu-mau>' + ic('cong') + 'Lưu lệnh này làm lệnh mẫu</button>';
    return '<label class="an-chu" for="hd-ten-mau">Tên lệnh mẫu</label>' +
      '<input id="hd-ten-mau" class="hd-ten-mau" maxlength="60" autocomplete="off" placeholder="Tên lệnh mẫu, ví dụ: Video bán hàng 20 giây">' +
      '<button type="button" class="nut-trang" data-luu-mau>Lưu mẫu</button><button type="button" class="hd-nut-chu" data-huy-luu-mau>Thôi</button>';
  }
  function veHopDuyet(hop, id, tuId, ids) {
    var nhieu = ids && ids.length ? ids.map(timMuc).filter(Boolean) : null;
    var b = !nhieu && id ? timMuc(id) : null, goc = !nhieu && tuId ? mucKho(tuId) : null;
    if (nhieu ? !nhieu.length : !b && !goc) return;
    hopDuyet = { id: id, tuId: tuId, ids: nhieu ? nhieu.map(function (x) { return x.id; }) : null };
    var thieuClaude = !!(khoDl && !khoDl.coClaude);
    var mh = docLuu(KHOA_MO_HINH, 'opus');
    var dau;
    if (nhieu) {
      dau = '<div class="hd-chong">' + nhieu.slice(0, 4).map(function (x) { return anhNho(x.anh); }).join('') + '</div>' +
        '<div class="hd-tieu-de"><h2 id="t-hop-duyet">Duyệt ' + so(nhieu.length) + ' video</h2>' +
          '<p>Cùng một lệnh, Claude sửa lần lượt từng video rồi đưa vào Kho video</p></div>';
    } else {
      var ten = b ? b.ten : goc.ten, nen = b ? tenNen(b) : TEN_NGUON_KHO[goc.nguon] || '';
      dau = anhNho(b ? b.anh : goc.anh) +
        '<div class="hd-tieu-de"><h2 id="t-hop-duyet">' + (goc ? 'Sửa tiếp video' : 'Duyệt video') + '</h2>' +
          '<p title="' + esc(ten) + '">' + esc(nen) + ' · ' + esc(ten || 'Video không có mô tả') + '</p></div>';
    }
    hop.innerHTML =
      '<form class="hd-form" id="hd-form" novalidate>' +
        '<div class="hd-dau">' + dau + '<button type="button" class="nut-o hd-dong" data-dong-hop aria-label="Đóng">' + ic('dong') + '</button></div>' +
        (goc && goc.tomTat ? '<p class="hd-truoc"><b>Lần trước Claude đã sửa:</b> ' + esc(goc.tomTat) + '</p>' : '') +
        '<div class="hd-mau-khoi" id="hd-mau-khoi">' + khoiLenhMau() + '</div>' +
        '<label class="hd-nhan" for="hd-lenh">' + (nhieu ? 'Anh muốn Claude sửa các video này thế nào?' : goc ? 'Anh muốn Claude sửa thêm gì?' : 'Anh muốn Claude sửa video này thế nào?') + '</label>' +
        '<textarea id="hd-lenh" rows="4" maxlength="2000" placeholder="Ví dụ: cắt còn 20 giây đoạn hay nhất, thêm phụ đề tiếng Việt, lồng tiếng giới thiệu sản phẩm"></textarea>' +
        '<div class="hd-luu-mau" id="hd-luu-mau">' + oLuuMau(false) + '</div>' +
        '<div class="hd-goi-y" role="group" aria-label="Gợi ý, bấm để thêm vào lệnh">' + GOI_Y_LENH.map(function (g) {
          return '<button type="button" class="hd-chip" data-goi-y="' + esc(g) + '">' + ic('cong') + esc(g) + '</button>';
        }).join('') + '</div>' +
        '<div class="hd-dong-chon"><label class="nut-xep hd-mo-hinh" title="Mô hình Claude sửa video"><span id="hd-mo-hinh-chu">' + ic('claude') + (MO_HINH_CLAUDE.filter(function (x) { return x.k === mh; })[0] || MO_HINH_CLAUDE[0]).ten.split(' · ')[0] + '</span>' +
          '<select id="hd-mo-hinh" aria-label="Mô hình Claude sửa video">' + MO_HINH_CLAUDE.map(function (x) {
            return '<option value="' + x.k + '"' + (x.k === mh ? ' selected' : '') + '>' + x.ten + '</option>';
          }).join('') + '</select></label>' +
          '<span class="hd-chu-thich">Chạy bằng gói Claude Code của anh, chỉ dùng công cụ sửa video của PAO. Claude viết luôn caption và hashtag để đăng.</span></div>' +
        (thieuClaude ? baoThieuClaude() : '') +
        '<p class="hd-loi" id="hd-loi" role="alert" hidden></p>' +
        '<div class="hd-chan">' +
          (goc || nhieu ? '' : '<button type="button" class="nut-trang" data-chi-mo-pao title="Không nhờ Claude: tạo dự án và mở thẳng trong PAO để tự sửa">' + ic('lamVideo') + 'Chỉ mở trong PAO</button>') +
          '<span class="hd-gian"></span>' +
          '<button type="button" class="nut-trang" data-dong-hop>Hủy</button>' +
          '<button type="submit" class="nut-trang nut-den" id="hd-gui"' + (thieuClaude ? ' disabled' : '') + '>' + ic('claude') + 'Gửi Claude sửa' + (nhieu ? ' ' + so(nhieu.length) + ' video' : '') + '</button>' +
        '</div>' +
      '</form>';
    if (!hop.open) hop.showModal();
    $('#hd-lenh').focus();
  }
  function baoLoiHop(chu) {
    var loi = $('#hd-loi');
    if (!loi) return;
    loi.textContent = chu;
    loi.hidden = !chu;
  }
  function luuLenhMau(ds, xong) {
    return goiApi('api/kho/mau', { mau: ds }).then(function (d) {
      if (khoDl) khoDl.mau = d.mau;
      var k = $('#hd-mau-khoi');
      if (k) k.innerHTML = khoiLenhMau();
      if (xong) xong();
    }, function (e) {
      baoLoiHop(e instanceof TypeError ? 'Không gọi được máy chủ săn hàng, thử lại sau' : e.message);
    });
  }
  function luuMauTuO() {
    var o = $('#hd-ten-mau'), lenh = ($('#hd-lenh').value || '').trim();
    if (!o) return;
    var ten = o.value.trim();
    if (!lenh) { baoLoiHop('Anh gõ lệnh trước rồi mới lưu làm lệnh mẫu.'); return; }
    if (!ten) { baoLoiHop('Anh đặt tên cho lệnh mẫu.'); o.focus(); return; }
    baoLoiHop('');
    luuLenhMau(((khoDl && khoDl.mau) || []).concat([{ ten: ten, lenh: lenh }]), function () {
      $('#hd-luu-mau').innerHTML = oLuuMau(false);
      baoNhanh('Đã lưu lệnh mẫu "' + ten + '"');
    });
  }
  function dongHopDuyet() {
    var hop = $('#hop-duyet');
    if (hop && hop.open) hop.close();
  }
  function guiHopDuyet() {
    var o = $('#hd-lenh'), loi = $('#hd-loi'), nut = $('#hd-gui');
    if (!o || !hopDuyet || nut.disabled) return;
    var lenh = o.value.trim();
    if (!lenh) { loi.textContent = 'Anh gõ lệnh sửa video, hoặc bấm một gợi ý ở trên.'; loi.hidden = false; o.focus(); return; }
    var moHinh = $('#hd-mo-hinh').value;
    var than = { lenh: lenh, moHinh: moHinh };
    var soVd = 1;
    if (hopDuyet.ids) {
      than.ds = hopDuyet.ids.map(timMuc).filter(Boolean).map(function (x) {
        return { nguon: nguonCua(x), id: x.id, ten: x.ten, moTa: x.moTaVi || x.moTa || '', anh: x.anh || '' };
      });
      soVd = than.ds.length;
    } else if (hopDuyet.tuId) than.tuId = hopDuyet.tuId;
    else {
      var b = timMuc(hopDuyet.id);
      if (!b) return;
      than.nguon = nguonCua(b);
      than.id = hopDuyet.id; than.ten = b.ten; than.moTa = b.moTaVi || b.moTa || ''; than.anh = b.anh || '';
    }
    nut.disabled = true; loi.hidden = true;
    var laNhieu = !!hopDuyet.ids;
    goiApi('api/kho', than).then(function () {
      dongHopDuyet();
      if (laNhieu) datCheDoChon(false);
      baoNhanh(laNhieu ? 'Đã gửi ' + so(soVd) + ' video cho Claude sửa. Theo dõi ở màn Kho video' : 'Đã gửi Claude sửa. Theo dõi ở màn Kho video');
      taiKho();
    }, function (e) {
      nut.disabled = false;
      loi.textContent = e instanceof TypeError ? 'Không gọi được máy chủ săn hàng, thử lại sau' : e.message;
      loi.hidden = false;
    });
  }
  (function () {
    var hop = $('#hop-duyet');
    if (!hop) return;
    hop.addEventListener('submit', function (e) { e.preventDefault(); guiHopDuyet(); });
    hop.addEventListener('click', function (e) {
      var t = e.target, n;
      if (t === hop) { dongHopDuyet(); return; } // bấm ra nền mờ
      if (t.closest('[data-dong-hop]')) { dongHopDuyet(); return; }
      if (t.closest('[data-chi-mo-pao]')) { var id = hopDuyet && hopDuyet.id; dongHopDuyet(); if (id) lamVideo(id); return; }
      if ((n = t.closest('[data-dung-mau]'))) {
        var mau = ((khoDl && khoDl.mau) || [])[Number(n.getAttribute('data-dung-mau'))];
        if (mau) { var ol = $('#hd-lenh'); ol.value = mau.lenh; ol.focus(); ol.setSelectionRange(ol.value.length, ol.value.length); baoLoiHop(''); }
        return;
      }
      if ((n = t.closest('[data-xoa-mau]'))) {
        var ds = ((khoDl && khoDl.mau) || []).slice(), vt = Number(n.getAttribute('data-xoa-mau'));
        if (!ds[vt] || !window.confirm('Xóa lệnh mẫu "' + ds[vt].ten + '"?')) return;
        ds.splice(vt, 1);
        luuLenhMau(ds);
        return;
      }
      if (t.closest('[data-mo-luu-mau]')) {
        if (!$('#hd-lenh').value.trim()) { baoLoiHop('Anh gõ lệnh trước rồi mới lưu làm lệnh mẫu.'); $('#hd-lenh').focus(); return; }
        baoLoiHop('');
        $('#hd-luu-mau').innerHTML = oLuuMau(true);
        $('#hd-ten-mau').focus();
        return;
      }
      if (t.closest('[data-luu-mau]')) { luuMauTuO(); return; }
      if (t.closest('[data-huy-luu-mau]')) { $('#hd-luu-mau').innerHTML = oLuuMau(false); baoLoiHop(''); return; }
      if ((n = t.closest('[data-goi-y]'))) {
        var o = $('#hd-lenh'), g = n.getAttribute('data-goi-y'), v = o.value.replace(/\s+$/, '');
        o.value = v ? v + (/[.,;!?]$/.test(v) ? ' ' : ', ') + g.charAt(0).toLowerCase() + g.slice(1) : g;
        o.focus(); o.setSelectionRange(o.value.length, o.value.length);
        $('#hd-loi').hidden = true;
      }
    });
    hop.addEventListener('change', function (e) {
      if (e.target.id !== 'hd-mo-hinh') return;
      ghiLuu(KHOA_MO_HINH, e.target.value);
      var x = MO_HINH_CLAUDE.filter(function (m) { return m.k === e.target.value; })[0];
      if (x) $('#hd-mo-hinh-chu').innerHTML = ic('claude') + x.ten.split(' · ')[0];
    });
    hop.addEventListener('keydown', function (e) {
      // Enter trong ô tên lệnh mẫu: lưu mẫu, không gửi đi
      if (e.target.id === 'hd-ten-mau' && e.key === 'Enter' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); luuMauTuO(); return; }
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); guiHopDuyet(); }
    });
    hop.addEventListener('close', function () { hop.innerHTML = ''; hopDuyet = null; hopNoiDung = null; });
  })();

  // ---------- Chọn nhiều video để duyệt một lượt (màn Video) ----------
  function veThanhChon() {
    var el = $('#thanh-chon');
    if (!el) return;
    if (!chonDuyet) { el.hidden = true; el.innerHTML = ''; return; }
    var n = thuTuChon.length;
    el.hidden = false;
    el.innerHTML = '<span class="tc-dem" role="status">' + (n ? 'Đã chọn <b>' + so(n) + '</b> video' : 'Bấm “Chọn video này” dưới các video muốn sửa') + '</span>' +
      '<button type="button" class="hd-nut-chu" data-chon-het>Chọn hết video đang hiện</button>' +
      (n ? '<button type="button" class="hd-nut-chu" data-bo-chon>Bỏ chọn</button>' : '') +
      '<span class="hd-gian"></span>' +
      '<button type="button" class="nut-trang" data-thoi-chon>Thôi</button>' +
      '<button type="button" class="nut-trang nut-den" data-duyet-chon' + (n ? '' : ' disabled') + '>' + ic('claude') + 'Duyệt ' + so(n) + ' video</button>';
  }
  function capNhatNutChon(id) {
    var co = !!(chonDuyet && chonDuyet[id]);
    Array.prototype.forEach.call(document.querySelectorAll('[data-chon-duyet="' + id + '"]'), function (n) {
      n.setAttribute('aria-pressed', String(co));
      n.innerHTML = ic(co ? 'xong' : 'cong') + '<span>' + (co ? 'Đã chọn' : 'Chọn video này') + '</span>';
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-the="' + id + '"]'), function (a) { a.classList.toggle('chon-duyet', co); });
  }
  function batChon(id, chi) {
    if (!chonDuyet) return true;
    var co = !!chonDuyet[id];
    if (chi === true && co) return true;
    if (co) { delete chonDuyet[id]; thuTuChon = thuTuChon.filter(function (x) { return x !== id; }); }
    else {
      if (thuTuChon.length >= MAX_CHON) { baoNhanh('Mỗi lần duyệt tối đa ' + MAX_CHON + ' video'); return false; }
      chonDuyet[id] = true; thuTuChon.push(id);
    }
    capNhatNutChon(id);
    return true;
  }
  function datCheDoChon(bat) {
    chonDuyet = bat ? {} : null;
    thuTuChon = [];
    if (man === 'video') giuVideo('#man-video', veVideo);
  }
  function chepChu(chu) {
    function cach2() {
      var o = document.createElement('textarea');
      o.value = chu; o.setAttribute('readonly', ''); o.style.position = 'fixed'; o.style.opacity = '0';
      document.body.appendChild(o); o.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(o);
      return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(chu).then(function () { return true; }, cach2);
    return Promise.resolve(cach2());
  }

  // Nút trên thẻ kho, nút chọn nhiều
  document.addEventListener('click', function (e) {
    var t = e.target;
    var ctm = t.closest && t.closest('[data-chon-thu-muc]');
    if (ctm) {
      var oTm = document.getElementById(ctm.getAttribute('data-chon-thu-muc'));
      ctm.disabled = true;
      goiApi('api/chon-thu-muc', { ten: ctm.getAttribute('data-ten-chon'), tu: oTm.value.replace(/^~(?=\/|$)/, (caiDat.thuMuc.macDinhDuAn || '').replace(/\/Desktop\/PAO$/, '')) })
        .then(function (d) {
          if (d.thuMuc) { oTm.value = rutNha(d.thuMuc); oTm.dispatchEvent(new Event('input', { bubbles: true })); }
        }, function (er) { baoNhanh(er.message); })
        .then(function () { ctm.disabled = false; });
      return;
    }
    var tknL = t.closest && t.closest('[data-tkn-luu],[data-tkn-dich]');
    if (tknL) {
      var maN = tknL.getAttribute('data-tkn-luu') || tknL.getAttribute('data-tkn-dich');
      var laDich = tknL.hasAttribute('data-tkn-dich');
      var oN = document.querySelector('[data-tkn-chu="' + maN + '"]');
      if (laDich && oN.value.trim() && !window.confirm('Bỏ bộ từ khóa hiện tại của nước này để Claude dịch lại?')) return;
      tknL.disabled = true;
      var chuCu = tknL.innerHTML;
      if (laDich) tknL.innerHTML = ic('claude') + 'Claude đang dịch…';
      goiApi('api/tu-khoa-nuoc', laDich ? { ma: maN, dich: true } : { ma: maN, chu: oN.value }).then(function (d) {
        caiDat.tuKhoaNuoc = d.tuKhoaNuoc;
        var v = d.tuKhoaNuoc[maN] || {};
        oN.value = v.chu || '';
        baoNhanh(laDich ? 'Claude đã dịch xong từ khóa' : 'Đã lưu từ khóa');
      }, function (er) { baoNhanh(er.message); }).then(function () { tknL.disabled = false; tknL.innerHTML = chuCu; });
      return;
    }
    var btm = t.closest && t.closest('[data-bo-thu-muc]');
    if (btm) {
      var oB = document.getElementById(btm.getAttribute('data-bo-thu-muc'));
      oB.value = ''; oB.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }

    if (t.closest && t.closest('#thu-lai-kho')) { khoLoi = ''; capNhatKho(); taiKho(); return; }
    if (!t.closest) return;
    var c;
    if (t.closest('[data-chon-nhieu]')) { datCheDoChon(!chonDuyet); return; }
    if ((c = t.closest('[data-chon-duyet]'))) { batChon(c.getAttribute('data-chon-duyet')); veThanhChon(); return; }
    if (t.closest('[data-chon-het]')) {
      var cac = document.querySelectorAll('#cuon-video [data-chon-duyet]');
      for (var i = 0; i < cac.length; i++) if (!batChon(cac[i].getAttribute('data-chon-duyet'), true)) break;
      veThanhChon();
      return;
    }
    if (t.closest('[data-bo-chon]')) { var bo = thuTuChon.slice(); chonDuyet = {}; thuTuChon = []; bo.forEach(capNhatNutChon); veThanhChon(); return; }
    if (t.closest('[data-thoi-chon]')) { datCheDoChon(false); return; }
    if (t.closest('[data-duyet-chon]')) { if (thuTuChon.length) moHopDuyet(null, null, thuTuChon.slice()); return; }
    if ((c = t.closest('[data-kho-chep]'))) {
      var mk = mucKho(c.getAttribute('data-kho-chep'));
      if (!mk) return;
      chepChu(mk.caption + (mk.hashtag ? '\n\n' + mk.hashtag : '')).then(function (ok) { baoNhanh(ok ? 'Đã chép caption, dán vào bài đăng là xong' : 'Không chép được, anh bôi đen caption rồi ⌘C'); });
      return;
    }
    var md = t.closest && t.closest('[data-mo-du-an]');
    if (md) {
      md.disabled = true;
      goiApi('api/mo-du-an', { nguon: md.getAttribute('data-nguon'), id: md.getAttribute('data-mo-du-an') }).then(function (d) {
        md.disabled = false;
        baoNhanh('Đã mở "' + d.ten + '" trong PAO');
      }, function (e2) {
        md.disabled = false;
        baoNhanh(e2 instanceof TypeError ? 'Không gọi được máy chủ săn hàng, thử lại sau' : e2.message);
        taiKho();
      });
      return;
    }
    var xem = t.closest && t.closest('[data-kho-xem]');
    if (xem) { moHopNoiDung(xem.getAttribute('data-kho-xem')); return; }
    var n = t.closest && t.closest('[data-kho-hanh]');
    if (!n) return;
    var id = n.getAttribute('data-kho-id'), hanh = n.getAttribute('data-kho-hanh');
    if (hanh === 'sua-tiep') { if (hopNoiDung) $('#hop-duyet').close(); moHopDuyet(null, id); return; }
    if (hanh === 'xoa' && !window.confirm('Xóa video này khỏi kho? File video trong Kho cũng bị xóa; dự án PAO vẫn giữ.')) return;
    n.disabled = true;
    if (hanh === 'viet-caption') n.innerHTML = '<span class="vong"></span>Claude đang viết…';
    goiApi('api/kho/' + id + '/' + hanh).then(function () {
      baoNhanh({ 'mo-pao': 'Đã mở trong PAO', xoa: 'Đã xóa khỏi kho', dung: 'Đã dừng', 'thu-lai': 'Đã xếp lại vào hàng chờ', finder: 'Đã mở Finder', 'viet-caption': 'Claude đã viết caption' }[hanh] || 'Xong');
      return taiKho();
    }, function (e2) {
      n.disabled = false;
      baoNhanh(e2 instanceof TypeError ? 'Không gọi được máy chủ săn hàng, thử lại sau' : e2.message);
    });
  });

  function dungVideo() {
    var dp = videoDangPhat;
    if (!dp) return;
    videoDangPhat = null;
    clearTimeout(dp.hen);
    try { dp.v.pause(); } catch (e) { /* bỏ qua */ }
    dp.v.removeAttribute('src');
    try { dp.v.load(); } catch (e) { /* bỏ qua */ }
    if (dp.v.parentNode) dp.v.parentNode.removeChild(dp.v);
    boChoVideo(dp.khung);
    dp.khung.classList.remove('dang-phat');
  }
  function boChoVideo(khung) {
    var c = khung.querySelector('.tv-cho');
    if (c) c.parentNode.removeChild(c);
  }
  function xoaLoiVideo(khung) {
    var cu = khung.querySelector('.tv-loi[data-loi-phat]');
    if (cu) cu.parentNode.removeChild(cu);
    khung.classList.remove('loi-video');
  }
  // Hỏi máy chủ vì sao không phát (link hết hạn, bài không có video…). null: máy chủ trả video bình thường
  function lyDoLoiVideo(src) {
    if (!QUA_HTTP || !src) return Promise.resolve(null);
    return fetch(src, { headers: { Range: 'bytes=0-0' }, redirect: 'manual', cache: 'no-store' }).then(function (r) {
      if (r.status < 400) return null;
      return r.json().then(function (j) { return j.loi || null; }, function () { return 'Máy chủ báo lỗi ' + r.status; });
    }).catch(function () { return null; });
  }
  // ma: mã lỗi của thẻ video (1-4) hoặc 'cham' khi chờ quá lâu
  function baoLoiVideo(khung, b, src, ma) {
    xoaLoiVideo(khung);
    khung.classList.add('loi-video');
    var d = document.createElement('div');
    d.className = 'tv-loi';
    d.setAttribute('data-loi-phat', '');
    d.setAttribute('role', 'status');
    var ve = function (chu, moTab) {
      d.innerHTML = ic('canhBao') + '<span>' + esc(chu) + '</span>' +
        '<span class="tv-loi-nut">' +
          '<button type="button" data-phat="' + b.id + '">Thử lại</button>' +
          (moTab ? '<a href="' + esc(src) + '" target="_blank" rel="noopener">Mở ở tab mới</a>' : '') +
          '<a href="' + esc(linkXem(b)) + '" target="_blank" rel="noopener">Xem trên ' + tenNen(b) + '</a>' +
        '</span>';
    };
    ve('Đang kiểm tra vì sao video không phát…', false);
    khung.appendChild(d);
    lyDoLoiVideo(src).then(function (lyDo) {
      var chu = lyDo || (ma === 'cham' ? 'Video tải quá lâu. Mạng chậm hoặc máy chủ video không trả lời.'
        : QUA_HTTP ? 'Trình duyệt không phát được video này.' : 'Không phát được. Link video có thể đã hết hạn.');
      ve(chu, !lyDo && !!src);
      // Ghi lại để biết lỗi do link, do mạng hay do trình duyệt
      if (QUA_HTTP) goiApi('api/loi-video', { id: b.id, tik: !!b.tik, dy: !!b.dy, ma: typeof ma === 'number' ? ma : null, lyDo: (ma === 'cham' ? 'tải quá lâu. ' : '') + (lyDo || '') }).catch(function () {});
    });
  }
  function phatVideo(id, khung) {
    var b = timMuc(id);
    if (!b || !khung) return;
    dungVideo();
    xoaLoiVideo(khung);
    var src = nguonVideo(b);
    if (!src) { baoLoiVideo(khung, b, src, null); return; }
    var v = document.createElement('video');
    v.controls = false; // bật khi có hình, để vòng xoay của trình duyệt không chồng lên chữ "Đang tải"
    v.autoplay = true;
    v.preload = 'auto';
    v.setAttribute('playsinline', '');
    if (b.anh) v.poster = b.anh;
    // TikTok hết hạn link thì máy chủ lấy link mới mất vài giây: báo đang tải để khỏi tưởng hỏng
    var cho = document.createElement('div');
    cho.className = 'tv-cho';
    cho.innerHTML = '<span class="vong" aria-hidden="true"></span><span>Đang tải video…</span>';
    var dp = { khung: khung, v: v, hen: 0 };
    var daCo = function () { clearTimeout(dp.hen); v.controls = true; boChoVideo(dp.khung); };
    v.addEventListener('loadeddata', daCo);
    v.addEventListener('playing', daCo);
    v.addEventListener('error', function () {
      var k = dp.khung, ma = v.error ? v.error.code : null; // lấy mã trước khi dừng (dừng xóa mất lỗi)
      if (videoDangPhat === dp) dungVideo();
      baoLoiVideo(k, b, src, ma);
    });
    dp.hen = setTimeout(function () {
      if (videoDangPhat !== dp || v.readyState >= 2) return;
      var k = dp.khung;
      dungVideo();
      baoLoiVideo(k, b, src, 'cham');
    }, 30000);
    v.src = src;
    khung.classList.add('dang-phat');
    khung.appendChild(v);
    khung.appendChild(cho);
    videoDangPhat = dp;
    var p = v.play();
    if (p && p.catch) p.catch(function () { /* trình duyệt chặn tự phát: người dùng bấm nút phát trên video */ });
  }
  // Vẽ lại một vùng mà không làm đứt video đang phát trong vùng đó
  function giuVideo(sel, ve) {
    var dp = videoDangPhat, vung = $(sel);
    var giu = dp && vung && vung.contains(dp.khung) ? dp : null;
    var id = giu ? giu.khung.getAttribute('data-khung') : null;
    var cho = giu ? giu.khung.querySelector('.tv-cho') : null;
    ve();
    if (!giu) return;
    var k = $(sel).querySelector('[data-khung="' + id + '"]');
    if (!k) { dungVideo(); return; }
    k.classList.add('dang-phat');
    k.appendChild(giu.v);
    if (cho) k.appendChild(cho);
    giu.khung = k;
  }

  // Màn Video: gộp video quảng cáo Facebook (bài win có video) + video nhiều like TikTok, Douyin
  var KHOA_LOC_VD = 'san-hang-bo-loc-video-v1';
  var XEP_VD = [
    { k: 'diem', ten: 'Điểm cao nhất', lay: function (b) { return b.diem; } },
    { k: 'moi', ten: 'Mới phát hiện', lay: function (b) { return String(b.lanDau || ''); } },
    { k: 'like', ten: 'Nhiều like nhất (Douyin)', lay: function (b) { return b.like || 0; } }
  ];
  var vd = Object.assign({ nguon: 'tat-ca', nganh: 'tat-ca', nuoc: 'tat-ca', xep: 'diem' }, docLuu(KHOA_LOC_VD, {}), { dau: false, tim: '', nguon: 'tat-ca', nganh: 'tat-ca', nuoc: 'tat-ca' });
  function luuLocVd() { ghiLuu(KHOA_LOC_VD, { nguon: vd.nguon, nganh: vd.nganh, nuoc: vd.nuoc, xep: vd.xep }); }
  function nguonVd(b) { return b.tik ? 'tiktok' : b.dy ? 'douyin' : 'fb'; }
  function dsVideoGop() { return BAI_L.filter(function (b) { return b.video; }).concat(TIK_L, DY_L); }
  function locVd(boQua) {
    var q = boDau(vd.tim).trim();
    var tu = q ? q.split(/\s+/) : [];
    return dsVideoGop().filter(function (b) {
      if (boQua !== 'nguon' && vd.nguon !== 'tat-ca' && nguonVd(b) !== vd.nguon) return false;
      if (boQua !== 'nganh' && vd.nganh !== 'tat-ca' && b.nganh !== vd.nganh) return false;
      if (boQua !== 'nuoc' && vd.nuoc !== 'tat-ca' && nuocCua(b) !== vd.nuoc) return false;
      if (boQua !== 'dau' && vd.dau && !daDau(b.id)) return false;
      for (var i = 0; i < tu.length; i++) if (b.timKiem.indexOf(tu[i]) < 0) return false;
      return true;
    });
  }
  function xepVd(ds) {
    var x = XEP_VD.filter(function (k) { return k.k === vd.xep; })[0] || XEP_VD[0];
    return ds.slice().sort(function (a, b) {
      var p = x.lay(a), q = x.lay(b);
      if (p < q) return 1;
      if (p > q) return -1;
      return b.diem - a.diem;
    });
  }
  function demVd(boQua, lay) {
    var d = {};
    locVd(boQua).forEach(function (b) { var k = lay(b); d[k] = (d[k] || 0) + 1; d['tat-ca'] = (d['tat-ca'] || 0) + 1; });
    return d;
  }
  function nutChuyenVd(nhom, ds) {
    return '<div class="nut-chuyen" role="group">' + ds.map(function (x) {
      return '<button type="button" data-nhom-vd="' + nhom + '" data-gt="' + x.gt + '"' + (x.tatCa ? ' data-tat-ca' : '') + ' aria-pressed="' + (x.tatCa ? khongLocVd() : vd[nhom] === x.gt) + '">' +
        x.ten + (x.dem != null ? ' <span class="dem"' + (x.tatCa ? '' : ' data-dem-vd="' + nhom + ':' + x.gt + '"') + '>' + so(x.dem) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function veOSoVideo() {
    var fb = BAI_L.filter(function (b) { return b.video; });
    var tat = dsVideoGop();
    var bung = TIK_L.concat(DY_L).filter(function (b) { return b.nhan === 'bung'; });
    var dau = tat.filter(function (b) { return daDau(b.id); });
    var dTik = dlMay('tiktok');
    $('#o-so-video').innerHTML =
      kpi({ icon: 'phim', mau: '#2563eb', ten: 'Tất cả video', giaTri: so(tat.length), phu: 'Facebook và Douyin', title: 'Facebook, Douyin' }) +
      kpi({ icon: 'cot', mau: '#0891b2', ten: 'Quảng cáo FB', giaTri: so(fb.length), phu: 'bài win có video', title: 'Bài win Facebook có video, từ ' + so(tt.nguong) + ' ads nhân bản' }) +
      kpi({ icon: 'nhac', mau: '#0d9488', ten: 'Douyin', giaTri: so(DY_L.length), phu: DY.length ? 'từ ' + so(dy.nguong) + ' lượt thích' : 'chưa có video' }) +
      kpi({ icon: 'lua', mau: '#059669', nen: 'var(--tot-nen)', noi: true, ten: 'Bùng nổ', giaTri: so(bung.length), phu: 'like cao nhất', title: 'Video Douyin từ 50,000 like' }) +
      kpi({ icon: 'dau', mau: '#d97706', ten: 'Đã đánh dấu', giaTri: so(dau.length), phu: 'video để test' });
  }
  function veVideo() {
    veOSoVideo();
    var el = $('#khoi-video');
    var dNguon = demVd('nguon', nguonVd);
    var dNganh = demVd('nganh', function (b) { return b.nganh; });
    var dsNuocVd = nutNuoc(demVd('nuoc', nuocCua), vd.nuoc, DY_L.length > 0);
    var soDau = dsVideoGop().filter(function (b) { return daDau(b.id); }).length;
    var dangTim = document.activeElement && document.activeElement.id === 'o-tim-video';
    var xepChon = XEP_VD.filter(function (x) { return x.k === vd.xep; })[0] || XEP_VD[0];
    el.innerHTML =
      '<div class="khoi-dau"><h2 id="t-video">Video<span class="dem" id="dem-video"></span></h2>' +
        '<div class="cong-cu-bang">' +
          nutChuyenVd('nguon', [
            { gt: 'tat-ca', ten: 'Tất cả', dem: dsVideoGop().length, tatCa: true },
            { gt: 'fb', ten: 'Facebook', dem: dNguon.fb || 0 },
            { gt: 'douyin', ten: 'Douyin', dem: dNguon.douyin || 0 }
          ]) +
          nutChuyenVd('nganh', nutNganh(dNganh, vd.nganh)) +

          '<div class="nut-chuyen nut-mot"><button type="button" data-bat-vd="dau" aria-pressed="' + vd.dau + '" title="Chỉ xem video đã đánh dấu để test">' + ic('dau') + '<span class="an-hep">Đã đánh dấu</span> <span class="dem">' + so(soDau) + '</span></button></div>' +
          (QUA_HTTP ? '<div class="nut-chuyen nut-mot"><button type="button" data-chon-nhieu aria-pressed="' + !!chonDuyet + '" title="Chọn nhiều video rồi gửi Claude sửa cùng một lệnh">' + ic('claude') + '<span class="an-hep">Chọn nhiều để duyệt</span></button></div>' : '') +
          oNuoc('loc-nuoc-vd', dsNuocVd, vd.nuoc) +
          '<label class="nut-xep" title="Xếp theo: ' + xepChon.ten + '"><span>Xếp: ' + xepChon.ten.replace(/ \(.*\)$/, '') + '</span>' +
            '<select id="xep-video" aria-label="Xếp video theo">' + XEP_VD.map(function (x) {
              return '<option value="' + x.k + '"' + (x === xepChon ? ' selected' : '') + '>' + x.ten + '</option>';
            }).join('') + '</select></label>' +
          '<label class="o-tim">' + ic('kinhLup') + '<input id="o-tim-video" type="search" placeholder="Tìm tên, page, tác giả…" aria-label="Tìm video theo tên sản phẩm, page, tác giả" value="' + esc(vd.tim) + '"></label>' +
        '</div></div>' +
      '<div class="cuon-video" id="cuon-video"></div>' +
      '<div class="thanh-chon" id="thanh-chon" role="region" aria-label="Video đã chọn để duyệt" hidden></div>';
    veLuoiVideo();
    veThanhChon();
    if (dangTim) { var o = $('#o-tim-video'); o.focus(); o.setSelectionRange(o.value.length, o.value.length); }
  }
  function lopChon(b) { return chonDuyet && chonDuyet[b.id] ? ' chon-duyet' : ''; }
  function theVideo(b) {
    var dau = daDau(b.id), md = mucDiem(b.diem), het = videoHetHan(b);
    return '<article class="the-video' + lopChon(b) + '" data-the="' + b.id + '" aria-label="' + esc(b.ten) + '">' +
      '<div class="tv-khung" data-khung="' + b.id + '">' +
        (b.anh ? '<img src="' + esc(b.anh) + '" alt="" loading="lazy" decoding="async">' : '<span class="tv-khong-anh">' + ic('phim') + '</span>') +
        (het ? loiHetHan(b) : '<button type="button" class="tv-phat" data-phat="' + b.id + '" aria-label="Phát video ' + b.ma + '">' + ic('phat', 'dac') + '</button>') +
        '<span class="tv-goc">' + so(b.soNgay) + ' ngày · ' + so(b.tongAds) + ' ads</span><span class="tv-nen">Facebook</span>' +
      '</div>' +
      '<div class="tv-than">' +
        '<button type="button" class="tv-ten" data-mo="' + b.id + '" title="' + esc(b.ten) + '">' + coNuoc(b) + esc(b.ten) + '</button>' +
        '<p class="tv-page" title="' + esc(b.page) + '">' + esc(b.page) + '</p>' +
        '<div class="tv-chan">' +
          (md ? '<span class="nhan ' + md + '">' + b.diem + ' điểm</span>' : '<span class="tv-diem">' + b.diem + ' điểm</span>') +
          '<span class="nhan ' + MUC_NHAN[b.nhanMa] + '">' + TEN_NHAN[b.nhanMa] + '</span>' +
          '<span class="cac-nut-o">' +
            '<a class="nut-o" href="' + esc(b.linkBai) + '" target="_blank" rel="noopener" title="Xem bài ads trên Facebook" aria-label="Xem bài ads ' + b.ma + '">' + ic('ngoai') + '</a>' +
            (het ? '' : '<a class="nut-o" href="' + esc(linkTaiVideo(b)) + '"' + (QUA_HTTP ? ' download' : ' target="_blank" rel="noopener"') + ' title="Tải video về máy" aria-label="Tải video ' + b.ma + '">' + ic('tai') + '</a>') +
            '<button type="button" class="nut-o" data-dau="' + b.id + '" aria-pressed="' + dau + '" title="' + (dau ? 'Bỏ đánh dấu' : 'Đánh dấu để test (lưu luôn video)') + '" aria-label="' + (dau ? 'Bỏ đánh dấu ' : 'Đánh dấu để test ') + b.ma + '">' + ic('dau', dau ? 'dac' : '') + '</button>' +
          '</span>' +
        '</div>' + (het ? '' : nutLamVideo(b)) +
      '</div></article>';
  }
  function theGop(b) { return b.tik ? theTiktok(b) : b.dy ? theDouyin(b) : theVideo(b); }
  function veLuoiVideo() {
    var cuon = $('#cuon-video');
    var ds = xepVd(locVd());
    if (man === 'video') dsDangHien = ds;
    $('#dem-video').textContent = so(ds.length);
    if (!dsVideoGop().length) {
      cuon.innerHTML = '<div class="trong-bang">Chưa có video nào. Máy săn Thư viện QC, Douyin chạy xong sẽ có video ở đây.<button type="button" class="nut-xoa-loc" data-man="trung-tam">Mở Trung tâm săn</button></div>';
      return;
    }
    if (!ds.length) {
      var dT = dlMay('tiktok');
      var chuaDn = vd.nguon === 'tiktok' && !TIK.length && dT && dT.canDangNhap;
      var lyDo = chuaDn ? 'Chưa có video TikTok vì chưa đăng nhập TikTok. Máy săn TikTok lướt mục Đề xuất bằng nick của anh, cần đăng nhập một lần ở Cài đặt › Tài khoản rồi bấm Quét TikTok.'
        : vd.nguon === 'tiktok' && !TIK.length ? 'Chưa có video TikTok: máy săn TikTok chưa lướt được video nào.' : 'Không có video nào khớp bộ lọc.';
      cuon.innerHTML = '<div class="trong-bang">' + lyDo +
        (chuaDn ? '<button type="button" class="nut-trang nut-den" data-den-tai-khoan="1">' + ic('khoa') + 'Đăng nhập TikTok</button>' : '') +
        '<button type="button" class="nut-xoa-loc" id="xoa-loc-vd">Xóa bộ lọc</button></div>';
      return;
    }
    cuon.innerHTML = '<div class="luoi-video">' + ds.slice(0, soVideoHien).map(theGop).join('') + '</div>' +
      (ds.length > soVideoHien ? '<div class="hien-them"><button type="button" id="hien-them-video">Hiện thêm ' + so(Math.min(VIDEO_MOI_LAN, ds.length - soVideoHien)) + ' video (còn ' + so(ds.length - soVideoHien) + ')</button></div>' : '') +
      (QUA_HTTP ? '' : '<p class="ghi-chu-bang">Đang mở file trực tiếp nên video phát thẳng từ Facebook, Douyin (link sống vài giờ đến vài ngày). Mở qua máy chủ để video bài đã đánh dấu được lưu về máy.</p>');
  }

  // ---------- Khối dùng chung cho màn TikTok, Douyin, 1688 (theo bộ mẫu: biểu đồ gọn · bảng · danh sách tỷ trọng) ----------
  // Khoảng [tu, den): ngày đăng (ngày), độ dài video (giây), số đã bán, tỷ lệ mua lại (%)
  var KHOANG_DANG = [
    { ten: '<1', tu: 0, den: 1, dai: 'đăng trong 1 ngày' }, { ten: '1–3', tu: 1, den: 3, dai: 'đăng 1–3 ngày trước' },
    { ten: '3–7', tu: 3, den: 7, dai: 'đăng 3–7 ngày trước' }, { ten: '7–14', tu: 7, den: 14, dai: 'đăng 7–14 ngày trước' },
    { ten: '14–30', tu: 14, den: 30, dai: 'đăng 14–30 ngày trước' }, { ten: '>30', tu: 30, den: Infinity, dai: 'đăng hơn 30 ngày' }
  ];
  var KHOANG_TL = [
    { ten: 'Dưới 15 giây', tu: 0, den: 15 }, { ten: '15–30 giây', tu: 15, den: 30 }, { ten: '30–60 giây', tu: 30, den: 60 },
    { ten: '1–3 phút', tu: 60, den: 180 }, { ten: 'Trên 3 phút', tu: 180, den: Infinity }
  ];
  var KHOANG_BAN = [
    { ten: '<10K', tu: 0, den: 1e4, dai: 'bán dưới 10K' }, { ten: '10K+', tu: 1e4, den: 5e4, dai: 'bán 10K–50K' },
    { ten: '50K+', tu: 5e4, den: 1e5, dai: 'bán 50K–100K' }, { ten: '100K+', tu: 1e5, den: 2e5, dai: 'bán 100K–200K' },
    { ten: '200K+', tu: 2e5, den: 5e5, dai: 'bán 200K–500K' }, { ten: '500K+', tu: 5e5, den: Infinity, dai: 'bán từ 500K' }
  ];
  var KHOANG_ML = [
    { ten: 'Từ 60%', tu: 60, den: Infinity }, { ten: '50–59%', tu: 50, den: 60 }, { ten: '40–49%', tu: 40, den: 50 }, { ten: 'Dưới 40%', tu: 0, den: 40 }
  ];
  function viTriKhoang(ds, v) {
    if (v == null || !isFinite(v)) return -1;
    for (var i = 0; i < ds.length; i++) if (v >= ds[i].tu && v < ds[i].den) return i;
    return -1;
  }
  function tuoiNgay(b) { return b.ngayDang ? Math.max(0, (Date.now() / 1000 - b.ngayDang) / 86400) : null; }
  // Nhóm hàng máy săn nhận ra (theo từ khóa ngách); video/sản phẩm chưa rõ nhóm gom vào "Chưa rõ nhóm"
  var CHUA_RO_NHOM = 'Chưa rõ nhóm';
  function nhomCua(b) {
    var ds = Array.isArray(b.tuKhoa) ? b.tuKhoa.map(function (x) { return x && (x.nghia || x.tu); }).filter(Boolean) : [];
    return ds.length ? ds.filter(function (x, i) { return ds.indexOf(x) === i; }) : [CHUA_RO_NHOM];
  }
  // Trạng thái lọc và cách vẽ lại của từng màn
  function stMay(m) { return m === 'tiktok' ? tk : m === 'douyin' ? dy : sp; }
  function doiLocMay(m) { if (m === 'tiktok') doiLocTik(); else if (m === 'douyin') doiLocDy(); else doiLocSp(); veGiuaMay(m); }
  function veGiuaMay(m) { if (m === '1688') veGiua1688(); else veGiuaVideo(m); }

  // Biểu đồ cột chồng theo ngách, mỗi cột là một khoảng; bấm cột để lọc
  function veCotChung(el, o) {
    var dau = '<div class="khoi-dau"><h2 id="' + o.id + '">' + o.ten + '</h2><span class="ghi-nho">bấm cột để lọc</span></div>';
    if (!o.ds.length) { el.innerHTML = dau + '<div class="trong-bang">Chưa có dữ liệu</div>'; return; }
    var ngs = xepNganh(o.ds, true).map(function (x) { return x.ma; });
    var dem = o.khoang.map(function () { return { tong: 0 }; });
    o.ds.forEach(function (b) {
      var i = viTriKhoang(o.khoang, o.gt(b));
      if (i < 0) return;
      dem[i][b.nganh] = (dem[i][b.nganh] || 0) + 1; dem[i].tong++;
    });
    var lon = Math.max.apply(null, dem.map(function (d) { return d.tong; }).concat([1]));
    var buoc = buocDep(lon), tran = Math.ceil(lon / buoc) * buoc;
    var vach = [];
    for (var v = 0; v <= tran + 0.001; v += buoc) vach.push(v);
    function chiTiet(d) { return ngs.filter(function (k) { return d[k]; }).map(function (k) { return d[k] + ' ' + tenNganhThuong(k); }).join(', '); }
    el.innerHTML = dau +
      '<div class="chu-giai">' + ngs.map(function (k) { return '<span><i style="background:' + mauNganh(k) + '"></i>' + esc(tenNganhNgan(k)) + '</span>'; }).join('') +
        '<span class="ghi-nho" style="margin-left:auto">' + o.truc + '</span></div>' +
      '<div class="bieu-do">' +
        '<div class="truc-y">' + vach.map(function (x) { return '<span style="bottom:' + (x / tran * 100) + '%">' + so(x) + '</span>'; }).join('') + '</div>' +
        '<div class="vung-cot">' +
          '<div class="luoi">' + vach.map(function (x) { return '<i style="bottom:' + (x / tran * 100) + '%"></i>'; }).join('') + '</div>' +
          '<div class="cac-cot">' + dem.map(function (d, i) {
            var nhan = (o.khoang[i].dai || o.khoang[i].ten) + ': ' + so(d.tong) + ' ' + o.donVi, ct = chiTiet(d);
            return '<button type="button" class="cot" data-loc-may="' + o.may + '" data-loc-k="' + o.k + '" data-gt="' + i + '" aria-pressed="' + (o.chon === i) + '" title="' + esc(nhan + (ct ? ' (' + ct + ')' : '')) + '" aria-label="' + esc(nhan) + '">' +
              '<span class="than" style="height:' + (d.tong / tran * 100) + '%">' +
                ngs.map(function (k) { return d[k] ? '<span class="phan" style="height:' + (d[k] / d.tong * 100) + '%;background:' + mauNganh(k) + '"></span>' : ''; }).join('') +
                '<span class="nhan-cot">' + (d.tong || '') + '</span>' +
              '</span></button>';
          }).join('') + '</div>' +
          '<div class="truc-x">' + o.khoang.map(function (k) { return '<span>' + k.ten + '</span>'; }).join('') + '</div>' +
        '</div>' +
      '</div>';
  }

  // Bảng so sánh theo nhóm hàng; bấm dòng để lọc
  function veBangNhom(el, o) {
    var m = {};
    o.ds.forEach(function (b) { nhomCua(b).forEach(function (k) { (m[k] = m[k] || []).push(b); }); });
    var ds = Object.keys(m).map(function (k) { return { ten: k, ds: m[k] }; }).sort(function (a, b) {
      if ((a.ten === CHUA_RO_NHOM) !== (b.ten === CHUA_RO_NHOM)) return a.ten === CHUA_RO_NHOM ? 1 : -1;
      return b.ds.length - a.ds.length || o.cot[1].tinh(b.ds) - o.cot[1].tinh(a.ds);
    });
    var dau = '<div class="khoi-dau"><h2 id="' + o.id + '">Nhóm hàng<span class="dem">' + so(ds.length) + '</span></h2><span class="ghi-nho">bấm nhóm để lọc</span></div>';
    if (!ds.length) { el.innerHTML = dau + '<div class="trong-bang">Chưa có dữ liệu</div>'; return; }
    el.innerHTML = dau +
      '<div class="khung-bang"><table class="bang"><thead><tr><th class="trai">Nhóm hàng</th>' +
        o.cot.map(function (c) { return '<th' + (c.goiY ? ' title="' + esc(c.goiY) + '"' : '') + '>' + c.ten + '</th>'; }).join('') +
      '</tr></thead><tbody>' +
      ds.map(function (x) {
        return '<tr class="bam" data-loc-may="' + o.may + '" data-loc-k="nhom" data-gt="' + esc(x.ten) + '" aria-selected="' + (o.chon === x.ten) + '">' +
          '<td title="' + esc(x.ten) + '"><span class="ten-o">' + esc(x.ten) + '</span></td>' +
          o.cot.map(function (c) { return '<td>' + c.dang(c.tinh(x.ds)) + '</td>'; }).join('') + '</tr>';
      }).join('') +
      '</tbody><tfoot><tr><td>Tổng ' + so(ds.length) + ' nhóm</td>' + o.cot.map(function () { return '<td></td>'; }).join('') + '</tr></tfoot></table></div>';
  }

  // Danh sách có thanh tỷ trọng theo khoảng; bấm mục để lọc
  function veTyTrongChung(el, o) {
    var dau = '<div class="khoi-dau"><h2 id="' + o.id + '">' + o.ten + '</h2><span class="ghi-nho">bấm để lọc</span></div>';
    if (!o.ds.length) { el.innerHTML = dau + '<div class="trong-bang">Chưa có dữ liệu</div>'; return; }
    var nhom = o.khoang.map(function (k) { return { ten: k.ten, ds: [] }; });
    var khong = 0;
    o.ds.forEach(function (b) { var i = viTriKhoang(o.khoang, o.gt(b)); if (i < 0) khong++; else nhom[i].ds.push(b); });
    var tong = o.ds.length;
    el.innerHTML = dau + '<div class="ds-ty-trong">' + nhom.map(function (x, i) {
      var pt = x.ds.length / tong * 100;
      return '<button type="button" class="muc-ty-trong" data-loc-may="' + o.may + '" data-loc-k="' + o.k + '" data-gt="' + i + '" aria-pressed="' + (o.chon === i) + '">' +
        '<div class="muc-dong"><span class="ten">' + esc(x.ten) + '</span><span class="so-luong">' + so(x.ds.length) + ' ' + o.donVi + '</span><span class="pt">' + phanTram(pt) + '</span></div>' +
        '<div class="thanh"><i style="width:' + Math.min(100, pt).toFixed(1) + '%"></i></div>' +
        (x.ds.length && o.phu ? '<p class="muc-phu">' + o.phu(x.ds) + '</p>' : '') +
      '</button>';
    }).join('') + (khong ? '<p class="muc-phu">' + so(khong) + ' ' + o.donVi + ' ' + o.khongCo + '</p>' : '') + '</div>';
  }

  // Chip bộ lọc đang bật từ biểu đồ, bảng nhóm, danh sách tỷ trọng
  function chipMay(m) {
    var st = stMay(m), chip = '';
    function mot(k, chu) { chip += '<span class="chip-loc"><span>' + esc(chu) + '</span><button type="button" data-bo-may="' + m + '" data-loc-k="' + k + '" aria-label="Bỏ lọc ' + esc(chu) + '">' + ic('dong') + '</button></span>'; }
    var kh = m === '1688' ? KHOANG_BAN : KHOANG_DANG, kh2 = m === '1688' ? KHOANG_ML : KHOANG_TL;
    if (st.khoang >= 0 && kh[st.khoang]) mot('khoang', m === '1688' ? 'Đã ' + kh[st.khoang].dai : 'Video ' + kh[st.khoang].dai);
    if (st.nhom) mot('nhom', 'Nhóm: ' + st.nhom);
    if (st.k2 >= 0 && kh2[st.k2]) mot('k2', m === '1688' ? 'Mua lại ' + kh2[st.k2].ten.toLowerCase() : 'Dài ' + kh2[st.k2].ten.toLowerCase());
    return chip ? '<div class="hang-loc">' + chip + '<button type="button" class="nut-xoa-loc" data-xoa-loc-may="' + m + '">Xóa bộ lọc</button></div>' : '';
  }
  // Lọc theo biểu đồ, bảng nhóm, danh sách tỷ trọng (dùng chung cho locTik, locDy, locSp)
  function khopLocGiua(m, st, b) {
    if (st.khoang >= 0 && viTriKhoang(m === '1688' ? KHOANG_BAN : KHOANG_DANG, m === '1688' ? b.daBan : tuoiNgay(b)) !== st.khoang) return false;
    if (st.k2 >= 0 && viTriKhoang(m === '1688' ? KHOANG_ML : KHOANG_TL, m === '1688' ? b.muaLai : b.thoiLuong) !== st.k2) return false;
    if (st.nhom && nhomCua(b).indexOf(st.nhom) < 0) return false;
    return true;
  }
  function congCot(ds, k) { var t = 0; for (var i = 0; i < ds.length; i++) t += ds[i][k] || 0; return t; }
  function lonNhat(ds, k) { var t = 0; for (var i = 0; i < ds.length; i++) if ((ds[i][k] || 0) > t) t = ds[i][k]; return t; }
  function trungBinh(ds, k) { var t = 0, n = 0; ds.forEach(function (b) { if (b[k] != null) { t += b[k]; n++; } }); return n ? t / n : null; }

  // Hàng giữa màn TikTok / Douyin
  function veGiuaVideo(m) {
    var st = stMay(m), ds = m === 'tiktok' ? TIK_L : DY_L;
    veCotChung($('#bd-' + m), { id: 't-bd-' + m, ten: 'Video theo ngày đăng', truc: 'ngày trước', ds: ds, khoang: KHOANG_DANG, gt: tuoiNgay, chon: st.khoang, may: m, k: 'khoang', donVi: 'video' });
    veBangNhom($('#nhom-' + m), { id: 't-nhom-' + m, ds: ds, chon: st.nhom, may: m, cot: [
      { ten: 'Video', tinh: function (x) { return x.length; }, dang: so },
      { ten: 'Tổng like', tinh: function (x) { return congCot(x, 'like'); }, dang: so, goiY: 'Cộng lượt thích của các video trong nhóm' },
      { ten: 'Like cao nhất', tinh: function (x) { return lonNhat(x, 'like'); }, dang: so },
      { ten: 'Lưu', tinh: function (x) { return congCot(x, 'luu'); }, dang: so, goiY: 'Người xem lưu video để mua sau' },
      { ten: 'Bùng nổ', tinh: function (x) { return x.filter(function (b) { return b.nhan === 'bung'; }).length; }, dang: so }
    ] });
    veTyTrongChung($('#tt-' + m), { id: 't-tt-' + m, ten: 'Theo độ dài video', ds: ds, khoang: KHOANG_TL, gt: function (b) { return b.thoiLuong; }, chon: st.k2, may: m, k: 'k2', donVi: 'video', khongCo: 'chưa có độ dài',
      phu: function (x) { return 'like trung bình ' + so(trungBinh(x, 'like')) + ' · ' + so(x.filter(function (b) { return b.nhan === 'bung'; }).length) + ' bùng nổ'; } });
  }
  // Hàng giữa màn 1688
  function veGiua1688() {
    veCotChung($('#bd-1688'), { id: 't-bd-1688', ten: 'Sản phẩm theo số đã bán', truc: 'đã bán', ds: SP_L, khoang: KHOANG_BAN, gt: function (b) { return b.daBan; }, chon: sp.khoang, may: '1688', k: 'khoang', donVi: 'sản phẩm' });
    veBangNhom($('#nhom-1688'), { id: 't-nhom-1688', ds: SP_L, chon: sp.nhom, may: '1688', cot: [
      { ten: 'Sản phẩm', tinh: function (x) { return x.length; }, dang: so },
      { ten: 'Hợp COD', tinh: function (x) { return x.filter(function (b) { return mucGia(b) === 'hop'; }).length; }, dang: so, goiY: 'Giá nhập ' + tienNgan(GIA_DEP[0]) + ' đến ' + tienNgan(GIA_DEP[1]) },
      { ten: 'Giá nhập TB', tinh: function (x) { return trungBinh(x, 'giaVnd'); }, dang: function (v) { return v == null ? '—' : so(v) + 'đ'; }, goiY: 'Giá nhập trung bình đổi ra đồng, chưa gồm phí ship về Việt Nam' },
      { ten: 'Mua lại TB', tinh: function (x) { return trungBinh(x, 'muaLai'); }, dang: function (v) { return v == null ? '—' : phanTram(v); }, goiY: 'Tỷ lệ khách sỉ quay lại mua, trung bình' }
    ] });
    veTyTrongChung($('#tt-1688'), { id: 't-tt-1688', ten: 'Theo tỷ lệ mua lại', ds: SP_L, khoang: KHOANG_ML, gt: function (b) { return b.muaLai; }, chon: sp.k2, may: '1688', k: 'k2', donVi: 'sản phẩm', khongCo: '1688 không ghi tỷ lệ mua lại',
      phu: function (x) { return 'giá nhập TB ' + so(trungBinh(x, 'giaVnd')) + 'đ · ' + so(x.filter(function (b) { return mucGia(b) === 'hop'; }).length) + ' hợp COD'; } });
  }

  // Bảng video lớn (TikTok, Douyin): số đầy đủ, tiêu đề + dòng tổng dính, bấm tiêu đề cột để xếp
  function dauCotMay(m, k, ten, goiY) {
    var dang = stMay(m).xep === k;
    return '<th data-xep-may="' + m + '" data-k="' + k + '"' + (goiY ? ' title="' + esc(goiY) + '"' : '') + (dang ? ' aria-sort="descending"' : '') + '>' + ten + (dang ? ' ↓' : '') + '</th>';
  }
  function ngayNganGiay(g) {
    if (!g) return '—';
    var d = new Date(g * 1000);
    function hai(n) { return (n < 10 ? '0' : '') + n; }
    return hai(d.getDate()) + '/' + hai(d.getMonth() + 1);
  }
  function nutDanhDau(b) {
    var dau = daDau(b.id);
    return '<button type="button" class="nut-o" data-dau="' + b.id + '" aria-pressed="' + dau + '" title="' + (dau ? 'Bỏ đánh dấu' : 'Đánh dấu để test') + '" aria-label="' + (dau ? 'Bỏ đánh dấu ' : 'Đánh dấu để test ') + b.ma + '">' + ic('dau', dau ? 'dac' : '') + '</button>';
  }
  function oSanPham(b, phu) {
    return '<div class="o-sp">' + (b.anh ? '<img src="' + esc(b.anh) + '" alt="" loading="lazy" decoding="async">' : '<span class="khong-anh"></span>') +
      '<button type="button" data-mo="' + b.id + '" title="' + esc(b.tenDay || b.ten) + '"><b>' + esc(b.ten) + '</b>' + (phu || '') + '</button></div>';
  }
  // Claude đọc mô tả video: tên sản phẩm đoán được, hoặc "Không bán hàng" / "Chưa rõ"
  function dongClaude(b) {
    if (b.loai === 'sp' && b.sanPham) return '<span class="sp-claude" title="Claude đọc mô tả và đoán sản phẩm trong video' + (b.canNang ? ', cân nặng ước khi gửi hàng' : '') + '">' + ic('claude') + '<span>' + esc(b.sanPham) + (b.canNang ? ' · ' + chuKg(b.canNang) : '') + '</span></span>';
    if (b.loai === 'khong') return '<span class="sp-claude khong" title="Claude thấy video này không bán sản phẩm (giải trí, vlog, tin tức…)">' + ic('claude') + '<span>Không bán hàng</span></span>';
    if (b.loai === 'lung') return '<span class="sp-claude lung" title="Mô tả không đủ để Claude biết video có bán sản phẩm không">' + ic('claude') + '<span>Chưa rõ có bán hàng</span></span>';
    return '';
  }
  // Loại video Douyin tự xếp (居家 › 家具家电 › 猎奇好物): tầng lớn dịch sang tiếng Việt, rê chuột xem đủ
  var TEN_DM_DY = {
    '居家': 'Nhà cửa', '家居': 'Nhà cửa', '美食': 'Ăn uống', '时尚': 'Thời trang, làm đẹp', '美妆': 'Làm đẹp', '亲子': 'Mẹ và bé', '母婴': 'Mẹ và bé',
    '萌宠': 'Thú cưng', '旅游': 'Du lịch', '随拍': 'Đời thường', '生活': 'Đời sống', '舞蹈': 'Nhảy', '游戏': 'Game', '个人管理': 'Bản thân',
    '汽车': 'Xe cộ', '科技': 'Công nghệ', '数码': 'Đồ công nghệ', '健康': 'Sức khỏe', '运动': 'Thể thao', '体育': 'Thể thao', '影视': 'Phim ảnh',
    '音乐': 'Âm nhạc', '剧情': 'Phim ngắn', '搞笑': 'Hài', '情感': 'Tình cảm', '知识': 'Kiến thức', '教育': 'Giáo dục', '三农': 'Nông thôn',
    '二次元': 'Hoạt hình', '动漫': 'Hoạt hình', '才艺': 'Tài năng', '职场': 'Công việc', '财经': 'Tài chính', '房产': 'Nhà đất', '文化': 'Văn hóa',
    '艺术': 'Nghệ thuật', '摄影': 'Nhiếp ảnh', '户外': 'Ngoài trời', '明星': 'Người nổi tiếng', '新闻': 'Tin tức', '历史': 'Lịch sử'
  };
  function oDanhMuc(b) {
    if (!b.danhMuc || !b.danhMuc.length) return '';
    var dau = b.danhMuc[0];
    return '<span class="dm-dy" title="Douyin xếp video này vào: ' + esc(b.danhMuc.join(' › ')) + '">Douyin: ' + esc(TEN_DM_DY[dau] || dau) + '</span>';
  }
  // Nút hiện lại video Claude đã ẩn (đếm theo ngưỡng like đang chọn)
  function nutKhongSp(m, st, ds) {
    var n = ds.filter(function (b) { return b.loai === 'khong' && b.like >= st.nguong; }).length;
    if (!n && !st.hienKhong) return '';
    return '<div class="nut-chuyen nut-mot"><button type="button" data-khong-sp="' + m + '" aria-pressed="' + !!st.hienKhong + '" title="Claude đọc mô tả và thấy ' + so(n) + ' video không bán sản phẩm (giải trí, vlog, tin tức…), đang ' + (st.hienKhong ? 'hiện' : 'ẩn') + '">' +
      ic('claude') + '<span class="an-hep">Hiện video không bán hàng</span> <span class="dem">' + so(n) + '</span></button></div>';
  }
  function bangVideoNen(m, ds, soHienN, idThem) {
    var laTik = m === 'tiktok', ten = TEN_MAY[m];
    var rows = ds.slice(0, soHienN).map(function (b) {
      var md = mucDiem(b.diem), link = laTik ? b.linkTikTok : b.linkDouyin;
      var coVideo = laTik ? !videoHetHan(b) : !!b.video;
      return '<tr class="bam" data-id="' + b.id + '" aria-selected="' + (dangMo === b.id) + '">' +
        '<td>' + oSanPham(b, dongClaude(b)) + '</td>' +
        '<td>' + (md ? '<span class="nhan ' + md + '">' + b.diem + '</span>' : b.diem) + '</td>' +
        '<td class="trai">' + (b.quangCao ? '<span class="nhan vua" title="' + ten + ' gắn nhãn quảng cáo cho video này">Quảng cáo</span>' : '<span class="nhan ' + MUC_NHAN_TIK[b.nhan] + '">' + TEN_NHAN_TIK[b.nhan] + '</span>') + '</td>' +
        '<td><div class="dong-so">' + so(b.like) + '</div>' + (b.likeTruoc != null ? dongSoSanh(soSanh(b.like, b.likeTruoc), 'o') : '') + '</td>' +
        '<td>' + (b.likeNgay ? so(b.likeNgay) : '—') + '</td>' +
        '<td>' + so(b.luu || 0) + '</td><td>' + so(b.chiaSe || 0) + '</td><td>' + so(b.binhLuan || 0) + '</td>' +
        '<td>' + (b.thoiLuong ? thoiLuong(b.thoiLuong) : '—') + '</td>' +
        '<td class="trai">' + esc(TEN_NGANH[b.nganh] || 'Khác') + oDanhMuc(b) + '</td>' +
        '<td class="trai"><span class="o-page" title="' + esc(b.tacGia || '') + '">' + esc(b.tacGia || '—') + '</span></td>' +
        '<td>' + (b.soFan != null ? so(b.soFan) : '—') + '</td>' +
        '<td>' + ngayNganGiay(b.ngayDang) + '</td>' +
        '<td><span class="cac-nut-o">' +
          '<a class="nut-o" href="' + esc(link) + '" target="_blank" rel="noopener" title="Xem video trên ' + ten + '" aria-label="Xem video ' + b.ma + ' trên ' + ten + '">' + ic('ngoai') + '</a>' +
          (coVideo ? '<a class="nut-o" href="' + esc(linkTaiVideo(b)) + '"' + (QUA_HTTP ? ' download' : ' target="_blank" rel="noopener"') + ' title="Tải video về máy" aria-label="Tải video ' + b.ma + '">' + ic('tai') + '</a>' : '') +
          nutDanhDau(b) +
        '</span></td></tr>';
    }).join('');
    return '<div class="khung-bang"><table class="bang bang-bai bang-video"><thead><tr>' +
        '<th>Video</th>' +
        dauCotMay(m, 'diem', 'Điểm', 'Điểm 0–100: lượt thích, lượt lưu, tốc độ lên like, độ mới') +
        '<th class="trai">Nhãn</th>' +
        dauCotMay(m, 'like', 'Lượt thích', 'Lượt thích của chính video') +
        dauCotMay(m, 'tocDo', 'Like/ngày', 'Lượt thích trung bình mỗi ngày từ lúc đăng') +
        dauCotMay(m, 'luu', 'Lưu', 'Người xem lưu video để mua sau') +
        dauCotMay(m, 'chiaSe', 'Chia sẻ') +
        '<th>Bình luận</th><th>Dài</th><th class="trai">Ngành</th><th class="trai">Tác giả</th><th title="Số người theo dõi tác giả">Fan</th>' +
        dauCotMay(m, 'moi', 'Ngày đăng') +
        '<th><span class="an-chu">Thao tác</span></th>' +
      '</tr></thead><tbody>' + rows + '</tbody>' +
      '<tfoot><tr><td>Tổng ' + so(ds.length) + ' video</td><td></td><td></td><td>' + so(congCot(ds, 'like')) + '</td><td></td><td>' + so(congCot(ds, 'luu')) + '</td><td>' + so(congCot(ds, 'chiaSe')) + '</td><td>' + so(congCot(ds, 'binhLuan')) + '</td><td></td><td></td><td></td><td></td><td></td><td></td></tr></tfoot>' +
      '</table>' +
      (ds.length > soHienN ? '<div class="hien-them"><button type="button" id="' + idThem + '">Hiện thêm ' + so(Math.min(48, ds.length - soHienN)) + ' video (còn ' + so(ds.length - soHienN) + ')</button></div>' : '') +
      '</div>';
  }

  // ---------- Màn TikTok ----------
  var TIK_MOI_LAN = 48;
  var soTikHien = TIK_MOI_LAN;
  var XEP_TIK = [
    { k: 'diem', ten: 'Điểm cao nhất', ngan: 'Điểm', lay: function (b) { return b.diem; } },
    { k: 'like', ten: 'Nhiều like nhất', ngan: 'Like', lay: function (b) { return b.like; } },
    { k: 'luu', ten: 'Nhiều lượt lưu nhất', ngan: 'Lượt lưu', lay: function (b) { return b.luu || 0; } },
    { k: 'chiaSe', ten: 'Nhiều chia sẻ nhất', ngan: 'Chia sẻ', lay: function (b) { return b.chiaSe || 0; } },
    { k: 'tocDo', ten: 'Lên like nhanh nhất', ngan: 'Like/ngày', lay: function (b) { return b.likeNgay || 0; } },
    { k: 'moi', ten: 'Mới đăng nhất', ngan: 'Mới đăng', lay: function (b) { return b.ngayDang || 0; } },
    { k: 'tang', ten: 'Like tăng nhiều nhất', ngan: 'Like tăng', lay: function (b) { return b.likeTruoc != null ? b.like - b.likeTruoc : -1; } },
    { k: 'lanDau', ten: 'Mới phát hiện', ngan: 'Mới thấy', lay: function (b) { return b.lanDau || ''; } }
  ];
  function locTik(boQua) {
    var q = boDau(tk.tim).trim();
    var tu = q ? q.split(/\s+/) : [];
    return TIK_L.filter(function (b) {
      if (boQua !== 'nhan' && tk.nhan !== 'tat-ca' && b.nhan !== tk.nhan) return false;
      if (boQua !== 'nganh' && tk.nganh !== 'tat-ca' && b.nganh !== tk.nganh) return false;
      if (boQua !== 'dau' && tk.dau && !daDau(b.id)) return false;
      if (!khopLocGiua('tiktok', tk, b)) return false;
      for (var i = 0; i < tu.length; i++) if (b.timKiem.indexOf(tu[i]) < 0) return false;
      return true;
    });
  }
  function xepTik(ds) {
    var x = XEP_TIK.filter(function (k) { return k.k === tk.xep; })[0] || XEP_TIK[0];
    return ds.slice().sort(function (a, b) {
      var p = x.lay(a), q = x.lay(b);
      if (p < q) return 1;
      if (p > q) return -1;
      return b.diem - a.diem || b.like - a.like;
    });
  }
  function demTik(boQua, lay) {
    var d = {};
    locTik(boQua).forEach(function (b) { var k = lay(b); d[k] = (d[k] || 0) + 1; d['tat-ca'] = (d['tat-ca'] || 0) + 1; });
    return d;
  }
  function nutChuyenTik(nhom, ds) {
    return '<div class="nut-chuyen" role="group">' + ds.map(function (x) {
      return '<button type="button" data-nhom-tik="' + nhom + '" data-gt="' + x.gt + '"' + (x.tatCa ? ' data-tat-ca' : '') + ' aria-pressed="' + (x.tatCa ? khongLocTik() : tk[nhom] === x.gt) + '">' +
        x.ten + (x.dem != null ? ' <span class="dem"' + (x.tatCa ? '' : ' data-dem-tik="' + nhom + ':' + x.gt + '"') + '>' + so(x.dem) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function veOSoTiktok() {
    var bung = TIK_L.filter(function (b) { return b.nhan === 'bung'; });
    function demBung(ds) { return ds.filter(function (b) { return b.nhan === 'bung'; }).length; }
    var lon = TIK_L.reduce(function (m, b) { return b.like > m.like ? b : m; }, { like: 0 });
    $('#o-so-tiktok').innerHTML =
      kpi({ icon: 'tim', mau: '#e11d48', ten: 'Video nhiều like', giaTri: so(TIK_L.length), phu: 'từ ' + so(tk.nguong) + ' lượt thích', title: 'Video TikTok thuộc các ngách anh săn, lượt thích từ ' + so(tk.nguong) }) +
      kpi({ icon: 'lua', mau: '#059669', nen: 'var(--tot-nen)', noi: true, ten: 'Bùng nổ', giaTri: so(bung.length), phu: 'từ 20,000 like', title: 'Video từ 20,000 lượt thích' }) +
      kpiNganh(TIK_L, function (ds) { return so(demBung(ds)) + ' bùng nổ'; }) +
      kpi({ icon: 'cup', mau: '#d97706', ten: 'Like cao nhất', giaTri: lon.like ? so(lon.like) : '—', phu: lon.like ? esc(lon.ten) : 'chưa có video', title: lon.like ? lon.ten : '' }) +
      kpi({ icon: 'kinhLup', mau: '#0d9488', ten: 'Video đã xét', giaTri: so(TTK.soVideoDaXet || 0), phu: TTK.soVideoDaXet ? 'mọi ngành, trong ' + (TTK.chiTinhTrong || 30) + ' ngày' : 'chưa quét', title: 'Số video máy săn đã đọc ở mục Đề xuất (mọi ngành). Chỉ video ' + chuNgach() + ' đủ like mới lên danh sách.' });
  }
  function veTiktok() {
    var el = $('#khoi-tiktok');
    var dNhan = demTik('nhan', function (b) { return b.nhan; });
    var dNganh = demTik('nganh', function (b) { return b.nganh; });
    var soDau = TIK_L.filter(function (b) { return daDau(b.id); }).length;
    var dangTim = document.activeElement && document.activeElement.id === 'o-tim-tiktok';
    var xepChon = XEP_TIK.filter(function (x) { return x.k === tk.xep; })[0] || XEP_TIK[0];
    el.innerHTML =
      '<div class="khoi-dau"><h2 id="t-tiktok">Video<span class="dem" id="dem-tiktok"></span></h2>' +
        '<div class="cong-cu-bang">' +
          nutChuyenTik('nhan', [
            { gt: 'tat-ca', ten: 'Tất cả', dem: TIK_L.length, tatCa: true },
            { gt: 'bung', ten: 'Bùng nổ', dem: dNhan.bung || 0 },
            { gt: 'viral', ten: 'Viral', dem: dNhan.viral || 0 },
            { gt: 'dat', ten: 'Đạt chuẩn', dem: dNhan.dat || 0 }
          ]) +
          nutChuyenTik('nganh', nutNganh(dNganh, tk.nganh)) +
          '<div class="nut-chuyen nut-mot"><button type="button" data-bat-tik="dau" aria-pressed="' + tk.dau + '" title="Chỉ xem video đã đánh dấu để test">' + ic('dau') + '<span class="an-hep">Đã đánh dấu</span> <span class="dem">' + so(soDau) + '</span></button></div>' +
          nutKhongSp('tiktok', tk, TIK) +
          '<label class="o-tim">' + ic('kinhLup') + '<input id="o-tim-tiktok" type="search" placeholder="Tìm sản phẩm, tác giả…" aria-label="Tìm video TikTok theo mô tả, tác giả hoặc hashtag" value="' + esc(tk.tim) + '"></label>' +
        '</div></div>' +
      chipMay('tiktok') +
      '<div class="than-bai" id="cuon-tiktok"></div>';
    veLuoiTiktok();
    if (dangTim) { var o = $('#o-tim-tiktok'); o.focus(); o.setSelectionRange(o.value.length, o.value.length); }
  }
  function theTiktok(b) {
    var dau = daDau(b.id), md = mucDiem(b.diem), het = videoHetHan(b);
    var phu = [b.tacGia, b.ngayDang ? 'đăng ' + ngayTruoc(b.ngayDang) : ''].filter(Boolean).join(' · ');
    return '<article class="the-video' + lopChon(b) + '" data-the="' + b.id + '" aria-label="' + esc(b.ten) + '">' +
      '<div class="tv-khung" data-khung="' + b.id + '">' +
        (b.anh ? '<img src="' + esc(b.anh) + '" alt="" loading="lazy" decoding="async">' : '<span class="tv-khong-anh">' + ic('nhac') + '</span>') +
        (het ? loiHetHan(b) : '<button type="button" class="tv-phat" data-phat="' + b.id + '" aria-label="Phát video ' + b.ma + '">' + ic('phat', 'dac') + '</button>') +
        '<span class="tv-goc" title="Lượt thích của video">' + ic('tim', 'dac') + so(b.like) + '</span><span class="tv-nen">TikTok</span>' +
      '</div>' +
      '<div class="tv-than">' +
        '<button type="button" class="tv-ten" data-mo="' + b.id + '" title="' + esc(b.ten) + '">' + esc(b.ten) + '</button>' +
        '<p class="tv-page" title="' + esc(phu) + '">' + esc(phu || 'TikTok') + '</p>' +
        '<p class="tv-so"><span title="Lượt lưu (người xem lưu để mua sau)">' + ic('sao') + so(b.luu) + '</span><span title="Chia sẻ">' + ic('chiaSe') + so(b.chiaSe) + '</span><span title="Bình luận">' + ic('binhLuan') + so(b.binhLuan) + '</span></p>' +
        '<div class="tv-chan">' +
          (md ? '<span class="nhan ' + md + '">' + b.diem + ' điểm</span>' : '<span class="tv-diem">' + b.diem + ' điểm</span>') +
          (b.quangCao ? '<span class="nhan vua" title="TikTok gắn nhãn quảng cáo cho video này">QC</span>'
            : b.nhan !== 'dat' ? '<span class="nhan ' + MUC_NHAN_TIK[b.nhan] + '">' + TEN_NHAN_TIK[b.nhan] + '</span>' : '') + // "Đạt chuẩn" là mặc định: bỏ cho thẻ khỏi rớt dòng
          '<span class="cac-nut-o">' +
            '<a class="nut-o" href="' + esc(b.linkTikTok) + '" target="_blank" rel="noopener" title="Xem video trên TikTok" aria-label="Xem video ' + b.ma + ' trên TikTok">' + ic('ngoai') + '</a>' +
            (het ? '' : '<a class="nut-o" href="' + esc(linkTaiVideo(b)) + '"' + (QUA_HTTP ? ' download' : ' target="_blank" rel="noopener"') + ' title="Tải video về máy" aria-label="Tải video ' + b.ma + '">' + ic('tai') + '</a>') +
            '<button type="button" class="nut-o" data-dau="' + b.id + '" aria-pressed="' + dau + '" title="' + (dau ? 'Bỏ đánh dấu' : 'Đánh dấu để test') + '" aria-label="' + (dau ? 'Bỏ đánh dấu ' : 'Đánh dấu để test ') + b.ma + '">' + ic('dau', dau ? 'dac' : '') + '</button>' +
          '</span>' +
        '</div>' + (het ? '' : nutLamVideo(b)) +
      '</div></article>';
  }
  function veLuoiTiktok() {
    var cuon = $('#cuon-tiktok');
    var ds = xepTik(locTik());
    if (man === 'tiktok') dsDangHien = ds;
    $('#dem-tiktok').textContent = so(ds.length);
    if (!TIK.length) {
      var d = dlMay('tiktok');
      var daQuet = TTK.nguon === 'de-xuat' && TTK.soVideoDaXet > 0;
      cuon.innerHTML = '<div class="trong-bang">' +
        '<p>' + (daQuet ? 'Đã lướt ' + so(TTK.soVideoDaXet || 0) + ' video Đề xuất mà chưa có video ' + chuNgach() + ' nào từ ' + so(LIKE_GOC_TIK) + ' lượt thích. Mục Đề xuất đi theo sở thích của nick: anh dùng nick này trên điện thoại xem, thích, lưu video ' + chuNgach(' và ') + ' vài ngày thì TikTok mới đề xuất đúng ngành.'
          : 'Chưa quét TikTok lần nào. Máy săn lướt mục Đề xuất bằng nick TikTok đã đăng nhập, chạy ngầm và chỉ đọc: không thích, không theo dõi, không bình luận.') + '</p>' +
        (!QUA_HTTP ? '<p>Chạy <code>npm run san-tiktok</code> rồi tải lại trang.</p>'
          : d && d.canDangNhap ? '<button type="button" class="nut-trang nut-den" data-den-tai-khoan="1">' + ic('khoa') + 'Đăng nhập TikTok</button>'
          : '<button type="button" class="nut-trang nut-den" data-mo-quet="tiktok">' + ic('phat', 'dac') + 'Quét TikTok</button>') + '</div>';
      return;
    }
    if (!TIK_L.length) {
      cuon.innerHTML = '<div class="trong-bang">Không có video nào từ ' + so(tk.nguong) + ' lượt thích. Hạ ngưỡng ở nút “Like ≥ …” phía trên.</div>';
      return;
    }
    if (!ds.length) {
      cuon.innerHTML = '<div class="trong-bang">Không có video nào khớp bộ lọc.<button type="button" class="nut-xoa-loc" id="xoa-loc-tik">Xóa bộ lọc</button></div>';
      return;
    }
    cuon.innerHTML = bangVideoNen('tiktok', ds, soTikHien, 'hien-them-tiktok');
  }
  function veManTiktok() { veOSoTiktok(); veGiuaVideo('tiktok'); veTiktok(); }
  function doiLocTik() { soTikHien = TIK_MOI_LAN; luuLocTik(); giuVideo('#khoi-tiktok', veTiktok); }

  // ---------- Màn Douyin ----------
  var DY_MOI_LAN = 48;
  var soDyHien = DY_MOI_LAN;
  var XEP_DY = [
    { k: 'diem', ten: 'Điểm cao nhất', ngan: 'Điểm', lay: function (b) { return b.diem; } },
    { k: 'like', ten: 'Nhiều like nhất', ngan: 'Like', lay: function (b) { return b.like; } },
    { k: 'luu', ten: 'Nhiều lượt lưu nhất', ngan: 'Lượt lưu', lay: function (b) { return b.luu || 0; } },
    { k: 'chiaSe', ten: 'Nhiều chia sẻ nhất', ngan: 'Chia sẻ', lay: function (b) { return b.chiaSe || 0; } },
    { k: 'tocDo', ten: 'Lên like nhanh nhất', ngan: 'Like/ngày', lay: function (b) { return b.likeNgay || 0; } },
    { k: 'moi', ten: 'Mới đăng nhất', ngan: 'Mới đăng', lay: function (b) { return b.ngayDang || 0; } },
    { k: 'tang', ten: 'Like tăng nhiều nhất', ngan: 'Like tăng', lay: function (b) { return b.likeTruoc != null ? b.like - b.likeTruoc : -1; } }
  ];
  function locDy(boQua) {
    var q = boDau(dy.tim).trim();
    var tu = q ? q.split(/\s+/) : [];
    return DY_L.filter(function (b) {
      if (boQua !== 'nhan' && dy.nhan !== 'tat-ca' && b.nhan !== dy.nhan) return false;
      if (boQua !== 'nganh' && dy.nganh !== 'tat-ca' && b.nganh !== dy.nganh) return false;
      if (boQua !== 'dau' && dy.dau && !daDau(b.id)) return false;
      if (!khopLocGiua('douyin', dy, b)) return false;
      for (var i = 0; i < tu.length; i++) if (b.timKiem.indexOf(tu[i]) < 0) return false;
      return true;
    });
  }
  function xepDy(ds) {
    var x = XEP_DY.filter(function (k) { return k.k === dy.xep; })[0] || XEP_DY[0];
    return ds.slice().sort(function (a, b) {
      var p = x.lay(a), q = x.lay(b);
      if (p < q) return 1;
      if (p > q) return -1;
      return b.diem - a.diem || b.like - a.like;
    });
  }
  function demDy(boQua, lay) {
    var d = {};
    locDy(boQua).forEach(function (b) { var k = lay(b); d[k] = (d[k] || 0) + 1; d['tat-ca'] = (d['tat-ca'] || 0) + 1; });
    return d;
  }
  function nutChuyenDy(nhom, ds) {
    return '<div class="nut-chuyen" role="group">' + ds.map(function (x) {
      return '<button type="button" data-nhom-dy="' + nhom + '" data-gt="' + x.gt + '"' + (x.tatCa ? ' data-tat-ca' : '') + ' aria-pressed="' + (x.tatCa ? khongLocDy() : dy[nhom] === x.gt) + '">' +
        x.ten + (x.dem != null ? ' <span class="dem"' + (x.tatCa ? '' : ' data-dem-dy="' + nhom + ':' + x.gt + '"') + '>' + so(x.dem) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function veOSoDouyin() {
    var bung = DY_L.filter(function (b) { return b.nhan === 'bung'; });
    function demBung(ds) { return ds.filter(function (b) { return b.nhan === 'bung'; }).length; }
    var lon = DY_L.reduce(function (m, b) { return b.like > m.like ? b : m; }, { like: 0 });
    var luu = DY_L.reduce(function (m, b) { return (b.luu || 0) > (m.luu || 0) ? b : m; }, { luu: 0 });
    $('#o-so-douyin').innerHTML =
      kpi({ icon: 'tim', mau: '#e11d48', ten: 'Video nhiều like', giaTri: so(DY_L.length), phu: 'từ ' + so(dy.nguong) + ' lượt thích', title: 'Video Douyin thuộc các ngách anh săn, lượt thích từ ' + so(dy.nguong) }) +
      kpi({ icon: 'lua', mau: '#059669', nen: 'var(--tot-nen)', noi: true, ten: 'Bùng nổ', giaTri: so(bung.length), phu: 'từ 50,000 like', title: 'Video từ 50,000 lượt thích' }) +
      kpiNganh(DY_L, function (ds) { return so(demBung(ds)) + ' bùng nổ'; }) +
      kpi({ icon: 'cup', mau: '#d97706', ten: 'Like cao nhất', giaTri: lon.like ? so(lon.like) : '—', phu: lon.like ? esc(lon.ten) : 'chưa có video', title: lon.like ? lon.ten : '' }) +
      kpi({ icon: 'sao', mau: '#ca8a04', ten: 'Lưu cao nhất', giaTri: luu.luu ? so(luu.luu) : '—', phu: luu.luu ? esc(luu.ten) : 'chưa có video', title: luu.luu ? 'Người xem lưu để mua sau: ' + luu.ten : '' });
  }
  function veDouyin() {
    var el = $('#khoi-douyin');
    var dNhan = demDy('nhan', function (b) { return b.nhan; });
    var dNganh = demDy('nganh', function (b) { return b.nganh; });
    var soDau = DY_L.filter(function (b) { return daDau(b.id); }).length;
    var dangTim = document.activeElement && document.activeElement.id === 'o-tim-douyin';
    var xepChon = XEP_DY.filter(function (x) { return x.k === dy.xep; })[0] || XEP_DY[0];
    el.innerHTML =
      '<div class="khoi-dau"><h2 id="t-douyin">Video<span class="dem" id="dem-douyin"></span></h2>' +
        '<div class="cong-cu-bang">' +
          nutChuyenDy('nhan', [
            { gt: 'tat-ca', ten: 'Tất cả', dem: DY_L.length, tatCa: true },
            { gt: 'bung', ten: 'Bùng nổ', dem: dNhan.bung || 0 },
            { gt: 'viral', ten: 'Viral', dem: dNhan.viral || 0 },
            { gt: 'dat', ten: 'Đạt chuẩn', dem: dNhan.dat || 0 }
          ]) +
          nutChuyenDy('nganh', nutNganh(dNganh, dy.nganh)) +
          '<div class="nut-chuyen nut-mot"><button type="button" data-bat-dy="dau" aria-pressed="' + dy.dau + '" title="Chỉ xem video đã đánh dấu để test">' + ic('dau') + '<span class="an-hep">Đã đánh dấu</span> <span class="dem">' + so(soDau) + '</span></button></div>' +
          nutKhongSp('douyin', dy, DY) +
          '<label class="o-tim">' + ic('kinhLup') + '<input id="o-tim-douyin" type="search" placeholder="Tìm sản phẩm, tác giả…" aria-label="Tìm video Douyin theo mô tả (tiếng Việt hoặc tiếng Trung), tác giả, hashtag, từ khóa" value="' + esc(dy.tim) + '"></label>' +
        '</div></div>' +
      chipMay('douyin') +
      '<div class="than-bai" id="cuon-douyin"></div>';
    veLuoiDouyin();
    if (dangTim) { var o = $('#o-tim-douyin'); o.focus(); o.setSelectionRange(o.value.length, o.value.length); }
  }
  function theDouyin(b) {
    var dau = daDau(b.id), md = mucDiem(b.diem);
    var phu = [b.tacGia, b.ngayDang ? 'đăng ' + ngayTruoc(b.ngayDang) : ''].filter(Boolean).join(' · ');
    return '<article class="the-video' + lopChon(b) + '" data-the="' + b.id + '" aria-label="' + esc(b.ten) + '">' +
      '<div class="tv-khung" data-khung="' + b.id + '">' +
        (b.anh ? '<img src="' + esc(b.anh) + '" alt="" loading="lazy" decoding="async">' : '<span class="tv-khong-anh">' + ic('nhac') + '</span>') +
        (b.video ? '<button type="button" class="tv-phat" data-phat="' + b.id + '" aria-label="Phát video ' + b.ma + '">' + ic('phat', 'dac') + '</button>' : '') +
        '<span class="tv-goc" title="Lượt thích của video">' + ic('tim', 'dac') + so(b.like) + '</span><span class="tv-nen">Douyin</span>' +
      '</div>' +
      '<div class="tv-than">' +
        '<button type="button" class="tv-ten" data-mo="' + b.id + '" title="' + esc(b.ten) + '">' + esc(b.ten) + '</button>' +
        '<p class="tv-page" title="' + esc(phu) + '">' + esc(phu || 'Douyin') + '</p>' +
        '<p class="tv-so"><span title="Lượt lưu (người xem lưu để mua sau)">' + ic('sao') + so(b.luu) + '</span><span title="Chia sẻ">' + ic('chiaSe') + so(b.chiaSe) + '</span><span title="Bình luận">' + ic('binhLuan') + so(b.binhLuan) + '</span></p>' +
        '<div class="tv-chan">' +
          (md ? '<span class="nhan ' + md + '">' + b.diem + ' điểm</span>' : '<span class="tv-diem">' + b.diem + ' điểm</span>') +
          (b.nhan !== 'dat' ? '<span class="nhan ' + MUC_NHAN_TIK[b.nhan] + '">' + TEN_NHAN_TIK[b.nhan] + '</span>' : '') + // "Đạt chuẩn" là mặc định: bỏ cho thẻ khỏi rớt dòng
          '<span class="cac-nut-o">' +
            '<a class="nut-o" href="' + esc(b.linkDouyin) + '" target="_blank" rel="noopener" title="Xem video trên Douyin" aria-label="Xem video ' + b.ma + ' trên Douyin">' + ic('ngoai') + '</a>' +
            (b.video ? '<a class="nut-o" href="' + esc(linkTaiVideo(b)) + '"' + (QUA_HTTP ? ' download' : ' target="_blank" rel="noopener"') + ' title="Tải video về máy" aria-label="Tải video ' + b.ma + '">' + ic('tai') + '</a>' : '') +
            '<button type="button" class="nut-o" data-dau="' + b.id + '" aria-pressed="' + dau + '" title="' + (dau ? 'Bỏ đánh dấu' : 'Đánh dấu để test') + '" aria-label="' + (dau ? 'Bỏ đánh dấu ' : 'Đánh dấu để test ') + b.ma + '">' + ic('dau', dau ? 'dac' : '') + '</button>' +
          '</span>' +
        '</div>' + (!b.video ? '' : nutLamVideo(b)) +
      '</div></article>';
  }
  function veLuoiDouyin() {
    var cuon = $('#cuon-douyin');
    var ds = xepDy(locDy());
    if (man === 'douyin') dsDangHien = ds;
    $('#dem-douyin').textContent = so(ds.length);
    if (!DY.length) {
      var d = dlMay('douyin');
      cuon.innerHTML = '<div class="trong-bang">' +
        '<p>' + (DL_DY ? 'Đã lướt ' + so(TDY.soVideoDaXet || 0) + ' video 推荐 mà chưa có video ' + chuNgach() + ' nào từ ' + so(LIKE_GOC_DY) + ' lượt thích. Mục 推荐 đi theo sở thích của nick: anh dùng nick này trên điện thoại xem, thích, lưu video ' + chuNgach(' và ') + ' vài ngày thì Douyin mới đề xuất đúng ngành.' : 'Chưa quét Douyin lần nào. Máy săn lướt mục 推荐 (Đề xuất) bằng nick Douyin đã đăng nhập, chạy ngầm và chỉ đọc: không thích, không theo dõi, không bình luận.') + '</p>' +
        (!QUA_HTTP ? '<p>Chạy <code>npm run san-douyin</code> rồi tải lại trang.</p>'
          : d && d.canDangNhap ? '<button type="button" class="nut-trang nut-den" data-den-tai-khoan="1">' + ic('khoa') + 'Đăng nhập Douyin</button>'
          : '<button type="button" class="nut-trang nut-den" data-mo-quet="douyin">' + ic('phat', 'dac') + 'Quét Douyin</button>') + '</div>';
      return;
    }
    if (!DY_L.length) {
      cuon.innerHTML = '<div class="trong-bang">Không có video nào từ ' + so(dy.nguong) + ' lượt thích. Hạ ngưỡng ở nút “Like ≥ …” phía trên.</div>';
      return;
    }
    if (!ds.length) {
      cuon.innerHTML = '<div class="trong-bang">Không có video nào khớp bộ lọc.<button type="button" class="nut-xoa-loc" id="xoa-loc-dy">Xóa bộ lọc</button></div>';
      return;
    }
    cuon.innerHTML = bangVideoNen('douyin', ds, soDyHien, 'hien-them-douyin');
  }
  function veManDouyin() { veOSoDouyin(); veGiuaVideo('douyin'); veDouyin(); }
  function doiLocDy() { soDyHien = DY_MOI_LAN; luuLocDy(); giuVideo('#khoi-douyin', veDouyin); }

  // ---------- Màn 1688 ----------
  var SP_MOI_LAN = 48;
  var soSpHien = SP_MOI_LAN;
  var XEP_SP = [
    { k: 'diem', ten: 'Điểm cao nhất', ngan: 'Điểm', lay: function (b) { return b.diem; } },
    { k: 'ban', ten: 'Bán nhiều nhất', ngan: 'Đã bán', lay: function (b) { return b.daBan; } },
    { k: 'muaLai', ten: 'Mua lại nhiều nhất', ngan: 'Mua lại', lay: function (b) { return b.muaLai == null ? -1 : b.muaLai; } },
    { k: 'giaThap', ten: 'Giá nhập thấp nhất', ngan: 'Giá thấp', lay: function (b) { return b.gia == null ? -Infinity : -b.gia; } },
    { k: 'giaCao', ten: 'Giá nhập cao nhất', ngan: 'Giá cao', lay: function (b) { return b.gia == null ? -1 : b.gia; } },
    { k: 'moi', ten: 'Mới phát hiện', ngan: 'Mới thấy', lay: function (b) { return String(b.lanDau || ''); } }
  ];
  function locSp(boQua) {
    var q = boDau(sp.tim).trim();
    var tu = q ? q.split(/\s+/) : [];
    return SP_L.filter(function (b) {
      if (boQua !== 'nganh' && sp.nganh !== 'tat-ca' && b.nganh !== sp.nganh) return false;
      if (boQua !== 'gia' && sp.gia !== 'tat-ca' && mucGia(b) !== sp.gia) return false;
      if (boQua !== 'dau' && sp.dau && !daDau(b.id)) return false;
      if (!khopLocGiua('1688', sp, b)) return false;
      for (var i = 0; i < tu.length; i++) if (b.timKiem.indexOf(tu[i]) < 0) return false;
      return true;
    });
  }
  function xepSp(ds) {
    var x = XEP_SP.filter(function (k) { return k.k === sp.xep; })[0] || XEP_SP[0];
    return ds.slice().sort(function (a, b) {
      var p = x.lay(a), q = x.lay(b);
      if (p < q) return 1;
      if (p > q) return -1;
      return b.diem - a.diem || b.daBan - a.daBan;
    });
  }
  function demSp(boQua, lay) {
    var d = {};
    locSp(boQua).forEach(function (b) { var k = lay(b); d[k] = (d[k] || 0) + 1; d['tat-ca'] = (d['tat-ca'] || 0) + 1; });
    return d;
  }
  function nutChuyenSp(nhom, ds) {
    return '<div class="nut-chuyen" role="group">' + ds.map(function (x) {
      return '<button type="button" data-nhom-sp="' + nhom + '" data-gt="' + x.gt + '" aria-pressed="' + (sp[nhom] === x.gt) + '"' + (x.title ? ' title="' + esc(x.title) + '"' : '') + '>' +
        x.ten + (x.dem != null ? ' <span class="dem" data-dem-sp="' + nhom + ':' + x.gt + '">' + so(x.dem) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function veOSo1688() {
    var bung = SP_L.filter(function (b) { return b.nhan === 'bung'; });
    var hop = SP_L.filter(function (b) { return mucGia(b) === 'hop'; });
    function demHop(ds) { return ds.filter(function (b) { return mucGia(b) === 'hop'; }).length; }
    var lon = SP_L.reduce(function (m, b) { return b.daBan > m.daBan ? b : m; }, { daBan: 0 });
    $('#o-so-1688').innerHTML =
      kpi({ icon: 'cuaHang', mau: '#ea580c', ten: 'Sản phẩm', giaTri: so(SP_L.length), phu: 'đã bán từ ' + so(sp.nguong), title: 'Sản phẩm 1688 thuộc các ngách anh săn, đã bán từ ' + so(sp.nguong) }) +
      kpi({ icon: 'tien', mau: '#059669', nen: 'var(--tot-nen)', noi: true, ten: 'Hợp bán COD', giaTri: so(hop.length), phu: 'giá nhập ' + tienNgan(GIA_DEP[0]) + '–' + tienNgan(GIA_DEP[1]), title: 'Giá nhập đổi ra đồng nằm trong khoảng giá vốn đẹp, bán gấp 3-4 lần vẫn dễ chốt COD' }) +
      kpiNganh(SP_L, function (ds) { return so(demHop(ds)) + ' hợp bán COD'; }) +
      kpi({ icon: 'lua', mau: '#0891b2', ten: 'Bán cực chạy', giaTri: so(bung.length), phu: 'đã bán từ 50,000', title: 'Sản phẩm 1688 ghi đã bán từ 50 K+' }) +
      kpi({ icon: 'cup', mau: '#d97706', ten: 'Bán nhiều nhất', giaTri: lon.daBan ? esc(lon.daBanChu || so(lon.daBan)) : '—', phu: lon.daBan ? esc(lon.ten) : 'chưa có sản phẩm', title: lon.daBan ? lon.ten : '' });
  }
  function ve1688() {
    var el = $('#khoi-1688');
    var dNganh = demSp('nganh', function (b) { return b.nganh; });
    var dGia = demSp('gia', mucGia);
    var soDau = SP_L.filter(function (b) { return daDau(b.id); }).length;
    var dangTim = document.activeElement && document.activeElement.id === 'o-tim-1688';
    var xepChon = XEP_SP.filter(function (x) { return x.k === sp.xep; })[0] || XEP_SP[0];
    el.innerHTML =
      '<div class="khoi-dau"><h2 id="t-1688">Sản phẩm<span class="dem" id="dem-1688"></span></h2>' +
        '<div class="cong-cu-bang">' +
          nutChuyenSp('gia', [
            { gt: 'tat-ca', ten: 'Mọi giá', dem: dGia['tat-ca'] || 0 },
            { gt: 'hop', ten: 'Hợp COD', dem: dGia.hop || 0, title: 'Giá nhập ' + tienNgan(GIA_DEP[0]) + ' đến ' + tienNgan(GIA_DEP[1]) },
            { gt: 're', ten: 'Rẻ', dem: dGia.re || 0, title: 'Giá nhập dưới ' + tienNgan(GIA_DEP[0]) + ': hợp bán combo, quà tặng kèm' },
            { gt: 'dat', ten: 'Cao', dem: dGia.dat || 0, title: 'Giá nhập trên ' + tienNgan(GIA_DEP[1]) }
          ]) +
          nutChuyenSp('nganh', nutNganh(dNganh, sp.nganh)) +
          '<div class="nut-chuyen nut-mot"><button type="button" data-bat-sp="dau" aria-pressed="' + sp.dau + '" title="Chỉ xem sản phẩm đã đánh dấu để test">' + ic('dau') + '<span class="an-hep">Đã đánh dấu</span> <span class="dem">' + so(soDau) + '</span></button></div>' +
          '<label class="o-tim">' + ic('kinhLup') + '<input id="o-tim-1688" type="search" placeholder="Tìm tên sản phẩm…" aria-label="Tìm sản phẩm 1688 theo tên, từ khóa" value="' + esc(sp.tim) + '"></label>' +
        '</div></div>' +
      chipMay('1688') +
      '<div class="than-bai" id="cuon-1688"></div>';
    veLuoi1688();
    if (dangTim) { var o = $('#o-tim-1688'); o.focus(); o.setSelectionRange(o.value.length, o.value.length); }
  }
  function the1688(b) {
    var dau = daDau(b.id), md = mucDiem(b.diem), mg = mucGia(b);
    var tuDau = b.tuKhoa[0];
    var phu = [tuDau && tuDau.nghia, b.xuong ? 'shop uy tín' : ''].filter(Boolean).join(' · ');
    return '<article class="the-video the-sp" data-the="' + b.id + '" aria-label="' + esc(b.ten) + '">' +
      '<div class="tv-khung">' +
        (b.anh ? '<img src="' + esc(b.anh) + '" alt="" loading="lazy" decoding="async">' : '<span class="tv-khong-anh">' + ic('cuaHang') + '</span>') +
        '<button type="button" class="tv-mo-anh" data-mo="' + b.id + '" tabindex="-1" aria-hidden="true"></button>' +
        '<span class="tv-goc" title="Số đã bán 1688 ghi trên sản phẩm">Đã bán ' + esc(b.daBanChu || so(b.daBan)) + '</span>' +
      '</div>' +
      '<div class="tv-than">' +
        '<button type="button" class="tv-ten" data-mo="' + b.id + '" title="' + esc(b.tenDay) + '">' + esc(b.ten) + '</button>' +
        (phu ? '<p class="tv-page" title="' + esc(phu) + '">' + esc(phu) + '</p>' : '') +
        '<p class="tv-gia" title="Giá nhập trên 1688, chưa gồm phí ship về Việt Nam"><b>' + giaTe(b.gia) + '</b><span class="' + (mg === 'hop' ? 'hop' : '') + '">≈ ' + tienNgan(b.giaVnd) + '</span></p>' +
        '<p class="tv-so">' +
          '<span title="Tỷ lệ khách sỉ quay lại mua">' + ic('taiLai') + (b.muaLai != null ? b.muaLai + '%' : '—') + '</span>' +
          (b.sao != null ? '<span title="Số sao đánh giá">' + ic('sao') + String(b.sao).replace('.', ',') + '</span>' : '') +
          (b.datToiThieu ? '<span title="Đặt ít nhất">' + ic('lop') + '≥' + so(b.datToiThieu) + '</span>' : '') +
          (b.canNang ? '<span title="Cân nặng Claude ước từ tên sản phẩm, khi gửi hàng">' + chuKg(b.canNang) + '</span>' : '') +
        '</p>' +
        '<div class="tv-chan">' +
          (md ? '<span class="nhan ' + md + '">' + b.diem + ' điểm</span>' : '<span class="tv-diem">' + b.diem + ' điểm</span>') +
          (b.nhan !== 'dat' ? '<span class="nhan ' + MUC_NHAN_SP[b.nhan] + '">' + TEN_NHAN_SP[b.nhan] + '</span>' : '') +
          '<span class="cac-nut-o">' +
            '<a class="nut-o" href="' + esc(b.link1688) + '" target="_blank" rel="noopener" title="Xem sản phẩm trên 1688" aria-label="Xem ' + b.ma + ' trên 1688">' + ic('ngoai') + '</a>' +
            '<button type="button" class="nut-o" data-dau="' + b.id + '" aria-pressed="' + dau + '" title="' + (dau ? 'Bỏ đánh dấu' : 'Đánh dấu để test') + '" aria-label="' + (dau ? 'Bỏ đánh dấu ' : 'Đánh dấu để test ') + b.ma + '">' + ic('dau', dau ? 'dac' : '') + '</button>' +
          '</span>' +
        '</div>' +
      '</div></article>';
  }
  function bang1688(ds) {
    var rows = ds.slice(0, soSpHien).map(function (b) {
      var md = mucDiem(b.diem), nh = nhomCua(b)[0];
      return '<tr class="bam" data-id="' + b.id + '" aria-selected="' + (dangMo === b.id) + '">' +
        '<td>' + oSanPham(b) + '</td>' +
        '<td>' + (md ? '<span class="nhan ' + md + '">' + b.diem + '</span>' : b.diem) + '</td>' +
        '<td class="trai"><span class="nhan ' + MUC_NHAN_SP[b.nhan] + '">' + TEN_NHAN_SP[b.nhan] + '</span></td>' +
        '<td>' + giaTe(b.gia) + '</td>' +
        '<td>' + (b.giaVnd != null ? so(b.giaVnd) + 'đ' : '—') + '</td>' +
        '<td title="Số 1688 ghi trên sản phẩm (theo bậc)"><div class="dong-so">' + esc(b.daBanChu || so(b.daBan)) + '</div>' + (b.daBanTruoc != null ? dongSoSanh(soSanh(b.daBan, b.daBanTruoc), 'o') : '') + '</td>' +
        '<td>' + (b.muaLai != null ? b.muaLai + '%' : '—') + '</td>' +
        '<td>' + (b.sao != null ? String(b.sao).replace('.', ',') : '—') + '</td>' +
        '<td>' + (b.datToiThieu ? so(b.datToiThieu) : '—') + '</td>' +
        '<td class="trai">' + esc(TEN_NGANH[b.nganh] || 'Khác') + '</td>' +
        '<td class="trai"><span class="o-page" title="' + esc(nh) + '">' + esc(nh) + '</span></td>' +
        '<td>' + ngayNgan(b.lanDau) + '</td>' +
        '<td><span class="cac-nut-o">' +
          '<a class="nut-o" href="' + esc(b.link1688) + '" target="_blank" rel="noopener" title="Xem sản phẩm trên 1688" aria-label="Xem ' + b.ma + ' trên 1688">' + ic('ngoai') + '</a>' +
          nutDanhDau(b) +
        '</span></td></tr>';
    }).join('');
    return '<div class="khung-bang"><table class="bang bang-bai bang-sp"><thead><tr>' +
        '<th>Sản phẩm</th>' +
        dauCotMay('1688', 'diem', 'Điểm', 'Điểm 0–100: số đã bán, tỷ lệ mua lại, giá nhập hợp bán COD, uy tín shop') +
        '<th class="trai">Nhãn</th>' +
        '<th title="Giá trên 1688">Giá ¥</th>' +
        dauCotMay('1688', 'giaThap', 'Giá nhập', 'Giá 1688 đổi ra đồng theo tỷ giá trong Cài đặt, chưa gồm phí ship về Việt Nam. Bấm để xếp giá thấp trước') +
        dauCotMay('1688', 'ban', 'Đã bán', 'Số đã bán 1688 ghi trên sản phẩm') +
        dauCotMay('1688', 'muaLai', 'Mua lại', 'Tỷ lệ khách sỉ quay lại mua') +
        '<th>Sao</th><th title="Số lượng đặt ít nhất">Đặt từ</th><th class="trai">Ngành</th><th class="trai">Nhóm hàng</th>' +
        dauCotMay('1688', 'moi', 'Phát hiện', 'Ngày máy săn thấy sản phẩm lần đầu') +
        '<th><span class="an-chu">Thao tác</span></th>' +
      '</tr></thead><tbody>' + rows + '</tbody>' +
      '<tfoot><tr><td>Tổng ' + so(ds.length) + ' sản phẩm</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr></tfoot>' +
      '</table>' +
      (ds.length > soSpHien ? '<div class="hien-them"><button type="button" id="hien-them-1688">Hiện thêm ' + so(Math.min(SP_MOI_LAN, ds.length - soSpHien)) + ' sản phẩm (còn ' + so(ds.length - soSpHien) + ')</button></div>' : '') +
      '</div>';
  }
  function veLuoi1688() {
    var cuon = $('#cuon-1688');
    var ds = xepSp(locSp());
    if (man === '1688') dsDangHien = ds;
    $('#dem-1688').textContent = so(ds.length);
    if (!SP.length) {
      var d = dlMay('1688');
      cuon.innerHTML = '<div class="trong-bang">' +
        '<p>' + (DL_SP ? 'Lần quét 1688 vừa rồi chưa có sản phẩm nào bán từ ' + so(BAN_GOC_SP) + ' trong các ngách anh săn.' : 'Chưa quét 1688 lần nào. Máy săn mở trang chủ 1688 bằng nick đã đăng nhập, lướt bảng tin như người xem rồi lọc hàng ' + chuNgach() + ' bán chạy. Chạy ngầm và chỉ đọc: không nhắn shop, không đặt hàng.') + '</p>' +
        (!QUA_HTTP ? '<p>Chạy <code>npm run san-1688</code> rồi tải lại trang.</p>'
          : d && d.canDangNhap ? '<button type="button" class="nut-trang nut-den" data-den-tai-khoan="1">' + ic('khoa') + 'Đăng nhập 1688</button>'
          : '<button type="button" class="nut-trang nut-den" data-mo-quet="1688">' + ic('phat', 'dac') + 'Quét 1688</button>') + '</div>';
      return;
    }
    if (!SP_L.length) {
      cuon.innerHTML = '<div class="trong-bang">Không có sản phẩm nào bán từ ' + so(sp.nguong) + '. Hạ ngưỡng ở nút “Bán ≥ …” phía trên.</div>';
      return;
    }
    if (!ds.length) {
      cuon.innerHTML = '<div class="trong-bang">Không có sản phẩm nào khớp bộ lọc.<button type="button" class="nut-xoa-loc" id="xoa-loc-sp">Xóa bộ lọc</button></div>';
      return;
    }
    cuon.innerHTML = bang1688(ds);
  }
  function veMan1688() { veOSo1688(); veGiua1688(); ve1688(); }
  function doiLocSp() { soSpHien = SP_MOI_LAN; luuLocSp(); ve1688(); }

  // ---------- Quét (các máy săn độc lập: Facebook, TikTok, Douyin, 1688) ----------
  var quet = { dl: null, mo: false, may: 'fb', kieu: 'day-du', dangGui: false, loi: '', neo: null };
  var henQuet = null;
  var LUC_TRANG = { fb: msGioVN(TT.capNhat), tiktok: msGioVN(TTK.capNhat), douyin: msGioVN(TDY.capNhat), 1688: msGioVN(TSP.capNhat) };
  function dlMay(may) { return quet.dl && quet.dl[may] || null; }
  // Danh sách trên máy chủ mới hơn trang đang xem (vừa quét xong hoặc vừa lọc lại)
  function coBaoCaoMoi(may) {
    var d = dlMay(may);
    if (!d || d.dangChay || !d.baoCaoLuc) return false;
    if (!LUC_TRANG[may]) return (may === 'tiktok' && !DL_TIK) || (may === 'douyin' && !DL_DY) || (may === '1688' && !DL_SP); // trang chưa có dữ liệu mà máy chủ đã có
    return d.baoCaoLuc - LUC_TRANG[may] > 15000;
  }
  function coMayChay() { return CAC_MAY.some(function (m) { var d = dlMay(m); return !!(d && d.dangChay); }); }
  function hoiQuet() {
    if (!QUA_HTTP) return;
    clearTimeout(henQuet);
    fetch('api/quet', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.fb) nhanTrangThai(d); })
      .catch(function () { /* máy chủ tắt: thử lại sau */ })
      .then(henHoiQuet);
  }
  function henHoiQuet() {
    clearTimeout(henQuet);
    var d = quet.dl;
    var cho = coMayChay() || (d && d.fb && d.fb.dangXuatBaoCao) ? 3000 : quet.mo ? 6000 : 20000;
    henQuet = setTimeout(function () { if (document.hidden) henHoiQuet(); else hoiQuet(); }, cho);
  }
  function nhanTrangThai(d) {
    var truoc = quet.dl;
    quet.dl = d;
    CAC_MAY.forEach(function (may) {
      if (truoc && truoc[may] && truoc[may].dangChay && d[may] && !d[may].dangChay) {
        var kq = d[may].phien && d[may].phien.ketQua;
        baoNhanh('Máy săn ' + TEN_MAY[may] + ': ' + (kq === 'xong' ? 'quét xong, bấm “Xem kết quả mới”' : kq === 'dung' ? 'đã dừng, danh sách cập nhật phần đã quét' : 'đã dừng'));
      }
    });
    veNutQuet();
    veNav();
    if (quet.mo) veBangQuet();
    if (caiDat) {
      CAC_MAY.forEach(function (m) { caiDat[KHOA_DANG_QUET[m]] = !!(d[m] && d[m].dangChay); });
      capNhatThanhLuu();
    }
    if (man === 'trung-tam') { capNhatMayTt(); veThanhLuuTt(); }
    if (man === 'tiktok' && !TIK.length) veLuoiTiktok();
    if (man === 'douyin' && !DY.length) veLuoiDouyin(); // nút Quét / Đăng nhập trong màn trống đổi theo trạng thái đăng nhập
    if (man === 'video') { veOSoVideo(); if (vd.nguon === 'tiktok' && !TIK.length) veLuoiVideo(); }
    if (man === '1688' && !SP.length) veLuoi1688();
  }
  function veNutQuet() {
    var el = $('#o-quet');
    var may = mayCuaMan();
    if (!may) {
      // Màn Video, Trung tâm: máy săn nào vừa quét xong thì hiện nút tải danh sách mới
      var moi = (man === 'video' ? ['fb', 'douyin'] : man === 'trung-tam' ? CAC_MAY : []).filter(coBaoCaoMoi);
      el.innerHTML = moi.length ? '<button type="button" class="nut-trang nut-den nut-quet" data-tai-lai="1" title="' + moi.map(function (k) { return TEN_MAY[k]; }).join(', ') + ' vừa quét xong, bấm để tải danh sách mới">' + ic('taiLai') + 'Xem kết quả mới</button>' : '';
      return;
    }
    var d = dlMay(may);
    var ten = may === 'fb' ? '' : ' ' + TEN_MAY[may];
    if (d && d.dangChay) {
      var pt = d.phien ? d.phien.phanTram : 0;
      el.innerHTML = '<button type="button" class="nut-trang nut-quet dang-quet" id="nut-quet" data-may="' + may + '" aria-expanded="' + (quet.mo && quet.may === may) + '" aria-controls="bang-quet" style="--pt:' + pt + '%">' +
        '<span class="cham-song" aria-hidden="true"></span>Đang quét<span class="chu-rong">' + ten + '</span> <b>' + pt + '%</b></button>';
    } else if (d && d.canDangNhap) {
      el.innerHTML = '<button type="button" class="nut-trang nut-den nut-quet" data-den-tai-khoan="1" title="Máy săn ' + TEN_MAY[may] + ' lướt bằng nick của anh, cần đăng nhập một lần ở Cài đặt › Tài khoản">' + ic('khoa') + '<span>Đăng nhập<span class="chu-rong">' + ten + '</span></span></button>';
    } else if (coBaoCaoMoi(may)) {
      el.innerHTML = '<button type="button" class="nut-trang nut-den nut-quet" id="nut-quet" data-tai-lai="1" title="Danh sách đã cập nhật, bấm để tải lại">' + ic('taiLai') + 'Xem kết quả mới</button>';
    } else {
      el.innerHTML = '<button type="button" class="nut-trang nut-den nut-quet" id="nut-quet" data-may="' + may + '" aria-expanded="' + (quet.mo && quet.may === may) + '" aria-controls="bang-quet">' + ic('phat', 'dac') + '<span>Quét<span class="chu-rong">' + (ten || ' ngay') + '</span></span></button>';
    }
  }
  function soVongBat(c) {
    return c ? [c.vong_1_hien_thi_cao, c.vong_2_moi_nhat, c.vong_3_theo_doi_page].filter(function (v) { return v && v.bat; }).length : 3;
  }
  // Facebook: ước tính theo số đo lần quét thật (24 từ khóa, cuộn 12 + 4, nghỉ 8–20 giây, 30 page hết khoảng 46 phút)
  function uocTinhGiay(c, soTk) {
    if (!c) return null;
    var nghi = c.nghi_giua_tu_khoa_giay || [8, 20];
    var tbNghi = (Number(nghi[0]) + Number(nghi[1])) / 2;
    var moiTk = 0;
    if (c.vong_1_hien_thi_cao.bat) moiTk += 15 + c.vong_1_hien_thi_cao.so_lan_cuon * 2.6;
    if (c.vong_2_moi_nhat.bat) moiTk += 15 + c.vong_2_moi_nhat.so_lan_cuon * 2.6;
    var g = soTk * moiTk + Math.max(0, soTk - 1) * tbNghi + 30;
    var v3 = c.vong_3_theo_doi_page;
    if (v3.bat) g += v3.so_page_toi_da * (8 + v3.so_lan_cuon * 0.4 + tbNghi);
    return g;
  }
  // TikTok, Douyin: mở mục Đề xuất khoảng 15 giây, mỗi video xem ngẫu nhiên vài giây + 1 giây lướt; mỗi lần API trả nhiều video nên đọc được nhanh hơn số lượt lướt
  function uocTinhDeXuat(t, them) {
    if (!t) return null;
    var nghi = t.nghi_moi_video_giay || [3, 7];
    var tbNghi = (Number(nghi[0]) + Number(nghi[1])) / 2;
    return 15 + (Number(t.so_video) || 0) * 0.75 * (tbNghi + 1) + them;
  }
  // cuối lần quét TikTok tải ảnh và video đạt (mỗi video khoảng 3 giây)
  function uocTinhTiktok(c) { var t = c && c.tiktok; return t ? uocTinhDeXuat(t, 20 + (t.luu_video ? (t.luu_video_toi_da || 0) * 3 : 0)) : null; }
  // cuối lần quét Douyin dịch mô tả và tải ảnh khoảng 30 giây
  function uocTinhDouyin(c) { var d = c && c.douyin; return d ? uocTinhDeXuat(d, 30) : null; }
  // 1688: mở trang chủ khoảng 15 giây, mỗi trang bảng tin một lần cuộn (nghỉ ngẫu nhiên + 2 giây lăn chuột), cuối lần quét tải ảnh khoảng 30 giây
  function uocTinh1688(c) {
    var s = c && c['1688'];
    if (!s) return null;
    var nghi = s.nghi_giua_lan_cuon_giay || [3, 8];
    var tbNghi = (Number(nghi[0]) + Number(nghi[1])) / 2;
    return 15 + (s.so_trang_bang_tin || 0) * (tbNghi + 2) + 30;
  }
  var KHOA_DANG_QUET = { fb: 'dangQuet', tiktok: 'dangQuetTiktok', douyin: 'dangQuetDouyin', 1688: 'dangQuet1688' };
  function donViDoc(may) { return may === 'douyin' || may === 'tiktok' ? 'video' : may === '1688' ? 'sản phẩm' : 'ads'; }
  // Giống lúc chạy thử (node src/chay.js --thu, node src/chay-tiktok.js --thu, node src/chay-douyin.js --thu, node src/chay-1688.js --thu)
  function cauHinhThu(c) {
    return Object.assign({}, c, {
      vong_1_hien_thi_cao: Object.assign({}, c.vong_1_hien_thi_cao, { so_lan_cuon: 3 }),
      vong_2_moi_nhat: Object.assign({}, c.vong_2_moi_nhat, { so_lan_cuon: 2 }),
      vong_3_theo_doi_page: Object.assign({}, c.vong_3_theo_doi_page, { so_page_toi_da: 3, so_lan_cuon: 3 }),
      nghi_giua_tu_khoa_giay: [4, 8],
      tiktok: Object.assign({}, c.tiktok, { so_video: Math.min(15, c.tiktok.so_video), nghi_moi_video_giay: [2, 3], luu_video_toi_da: Math.min(3, c.tiktok.luu_video_toi_da) }),
      douyin: Object.assign({}, c.douyin, { so_video: Math.min(15, c.douyin.so_video), nghi_moi_video_giay: [2, 3] }),
      1688: Object.assign({}, c['1688'], { so_trang_bang_tin: 2, nghi_giua_lan_cuon_giay: [2, 4] })
    });
  }
  function tenBang(may) { return may === 'fb' ? 'Quét Thư viện quảng cáo' : 'Quét ' + TEN_MAY[may]; }
  function dauBang(tieuDe) {
    return '<div class="bq-dau"><h2 id="t-quet">' + tieuDe + '</h2><button type="button" class="nut-dong" id="dong-quet" aria-label="Đóng">' + ic('dong') + '</button></div>';
  }
  function nutDung(p) {
    if (p && p.dangDung && !p.ketQua) {
      return '<p class="bq-nho">Đang dừng: xong lượt đang quét sẽ dừng và cập nhật danh sách phần đã quét.</p>' +
        '<button type="button" class="nut-trang nut-rong" id="dung-quet" data-ngay="1"' + (quet.dangGui ? ' disabled' : '') + '>' + ic('dung', 'dac') + 'Dừng ngay, bỏ lượt đang quét</button>';
    }
    return '<button type="button" class="nut-trang nut-rong" id="dung-quet"' + (quet.dangGui ? ' disabled' : '') + '>' + ic('dung', 'dac') + 'Dừng quét</button>';
  }
  function giaiDoanQuet(may, p) {
    if (p.giaiDoan === 'bao-cao') return may === 'tiktok' ? 'Đang lưu ảnh, video và cập nhật danh sách' : may === 'douyin' || may === '1688' ? 'Đang lưu ảnh và cập nhật danh sách' : 'Đang cập nhật danh sách';
    if (may === '1688') {
      if (p.giaiDoan === 'dich') return 'Đang dịch tên sản phẩm sang tiếng Việt';
      if (p.giaiDoan === 'luu') return 'Đang lưu và lọc sản phẩm vừa đọc';
      return 'Lướt bảng tin · trang ' + so(Math.max(1, p.tuKhoaXong)) + '/' + so(p.soTuKhoa);
    }
    if (may === 'douyin' || may === 'tiktok') {
      if (p.giaiDoan === 'dich') return 'Đang dịch mô tả video sang tiếng Việt';
      if (p.giaiDoan === 'luu') return 'Đang lưu và lọc video vừa đọc';
      return 'Lướt ' + (may === 'douyin' ? '推荐' : 'Đề xuất') + ' · đã đọc ' + so(p.tuKhoaXong) + '/' + so(p.soTuKhoa) + ' video';
    }
    if (p.giaiDoan === 'page') return 'Vòng 3 · theo dõi page ' + so(p.pageXong) + '/' + so(p.soPage);
    return 'Từ khóa ' + so(Math.max(1, p.tuKhoaXong)) + '/' + so(p.soTuKhoa);
  }
  function veDangQuet(may, d) {
    var p = d.phien;
    if (!p) {
      return '<div class="bq-than"><p class="bq-trang-thai"><span class="cham-song" aria-hidden="true"></span>Đang mở trình duyệt…</p>' +
        '<div class="tien-do"><i style="width:2%"></i></div>' + nutDung(null) + '</div>';
    }
    if (p.ketQua) {
      return '<div class="bq-than"><p class="bq-trang-thai"><span class="cham-song" aria-hidden="true"></span>Đang kết thúc, cập nhật danh sách…</p>' +
        '<div class="tien-do"><i style="width:' + Math.max(2, p.phanTram) + '%"></i></div>' +
        '<p class="bq-nho">Đã đọc ' + so(p.soAds) + ' lượt ' + donViDoc(may) + ' trong ' + phut(p.daChayGiay) + '.</p></div>';
    }
    return '<div class="bq-than">' +
      '<p class="bq-trang-thai"><span class="cham-song" aria-hidden="true"></span><span>' + giaiDoanQuet(may, p) + '</span><b>' + p.phanTram + '%</b></p>' +
      '<div class="tien-do" role="progressbar" aria-label="Tiến độ quét" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p.phanTram + '"><i style="width:' + Math.max(2, p.phanTram) + '%"></i></div>' +
      '<dl class="bq-so">' +
        '<div><dt>' + (donViDoc(may) === 'video' ? 'Video đã đọc' : may === '1688' ? 'Sản phẩm đã đọc' : 'Ads đã đọc') + '</dt><dd>' + so(p.soAds) + '</dd></div>' +
        '<div><dt>Đã chạy</dt><dd>' + phut(p.daChayGiay) + '</dd></div>' +
        '<div><dt>Còn khoảng</dt><dd>' + (p.conLaiGiay != null ? phut(p.conLaiGiay) : '—') + '</dd></div>' +
      '</dl>' +
      '<ol class="bq-log" aria-label="Nhật ký gần nhất">' + (p.dong || []).slice(-5).map(function (x) {
        return '<li><time>' + esc(x.gio) + '</time><span>' + esc(x.chu) + '</span></li>';
      }).join('') + '</ol>' +
      (quet.loi ? '<p class="bq-loi" role="alert">' + esc(quet.loi) + '</p>' : '') +
      nutDung(p) +
    '</div>';
  }
  function luaChon(k, ten, phu) {
    return '<label class="bq-lua-chon"><input type="radio" name="kieu-quet" value="' + k + '"' + (quet.kieu === k ? ' checked' : '') + '>' +
      '<span><b>' + ten + '</b><small>' + phu + '</small></span></label>';
  }
  function veChoQuet(may, d) {
    var lc = d.lanCuoi, dong = '';
    var nhatKy = 'du-lieu/' + (may === 'fb' ? 'nhat-ky.log' : 'nhat-ky-' + may + '.log');
    if (lc) {
      var luc = gioNgay(lc.ket_thuc || lc.bat_dau);
      if (lc.trang_thai === 'xong') dong = 'Lần gần nhất xong lúc ' + luc + ' · ' + (may === '1688' ? so(lc.so_tu_khoa) + ' trang bảng tin · đọc ' + so(lc.so_ads) + ' sản phẩm'
        : donViDoc(may) === 'video' ? 'đọc ' + so(lc.so_ads) + ' video ' + (may === 'douyin' ? '推荐' : 'Đề xuất') + ', ' + so(lc.so_bai_win) + ' video đạt'
        : so(lc.so_tu_khoa) + ' từ khóa · đọc ' + so(lc.so_ads) + ' lượt ' + donViDoc(may));
      else if (lc.trang_thai === 'dung som') dong = 'Lần gần nhất dừng sớm lúc ' + luc + (lc.ghi_chu ? ': ' + esc(lc.ghi_chu) : '');
      else if (lc.trang_thai === 'loi') dong = 'Lần gần nhất bị lỗi' + (lc.ghi_chu ? ': ' + esc(lc.ghi_chu) : '') + '. Xem ' + nhatKy;
      else dong = 'Lần gần nhất bị ngắt giữa chừng (bắt đầu ' + gioNgay(lc.bat_dau) + ')';
    } else if (may !== 'fb') dong = 'Chưa quét ' + TEN_MAY[may] + ' lần nào.';
    if (MAY_NICK.indexOf(may) >= 0 && d.canDangNhap) {
      return '<div class="bq-than">' +
        '<p class="bq-chu">' + (may === '1688' ? '1688 cần đăng nhập mới hiện số đã bán, tỷ lệ mua lại trên bảng tin. Đăng nhập nick 1688 một lần'
          : 'Máy săn lướt mục ' + (may === 'douyin' ? '推荐' : 'Đề xuất') + ' bằng nick của anh, nên cần đăng nhập ' + TEN_MAY[may] + ' một lần') + ' ở Cài đặt › Tài khoản, sau đó máy săn tự chạy ngầm.</p>' +
        '<button type="button" class="nut-trang nut-den nut-bat-dau" data-den-tai-khoan="1">' + ic('khoa') + 'Đăng nhập ' + TEN_MAY[may] + '</button>' +
        (dong ? '<p class="bq-nho">' + dong + '</p>' : '') +
      '</div>';
    }
    if (may === '1688' && d.nghi) {
      return '<div class="bq-than">' +
        '<p class="bq-chu">1688 bắt kéo thanh xác minh lúc ' + esc(d.nghi.luc) + '. Nick đang nghỉ tới <b>' + esc(d.nghi.den) +
          (d.nghi.khacNgay ? ' ngày ' + esc(String(d.nghi.ngay).split('-').reverse().join('/')) : '') + '</b>, trước giờ đó máy săn không mở 1688 để nick không bị khóa.</p>' +
        '<button type="button" class="nut-trang nut-den nut-bat-dau" disabled>' + ic('khoa') + 'Nick 1688 đang nghỉ</button>' +
        '<p class="bq-nho">Máy săn không tự kéo thanh xác minh. Danh sách cũ vẫn xem bình thường.</p>' +
      '</div>';
    }
    var c = caiDat && caiDat.cauHinh;
    var soTk = may === 'douyin' || may === 'tiktok' ? (c && c[may] ? c[may].so_video : (may === 'douyin' ? TDY : TTK).soVideoMoiLan || 0)
      : may === '1688' ? (c && c['1688'] ? c['1688'].so_trang_bang_tin : TSP.soTrang || 0)
      : ngSua ? soTuKhoaFb(ngSua) : caiDat && caiDat.soTuKhoaFb != null ? caiDat.soTuKhoaFb : TT.soTuKhoa || 0;
    var uoc = may === 'tiktok' ? uocTinhTiktok : may === 'douyin' ? uocTinhDouyin : may === '1688' ? uocTinh1688 : uocTinhGiay;
    var uocDu = uoc(c, soTk), uocThu = c ? uoc(cauHinhThu(c), Math.min(2, soTk)) : null;
    var moTaDu = may === 'tiktok' || may === 'douyin'
      ? 'Lướt mục ' + (may === 'douyin' ? '推荐' : 'Đề xuất') + ' tới khi đọc ' + so(soTk) + ' video, lọc ' + chuNgach() + ' nhiều like' + (uocDu ? ' · khoảng ' + phut(uocDu) : '')
      : may === '1688'
      ? 'Lướt ' + so(soTk) + ' trang bảng tin trang chủ, khoảng ' + so(soTk * 20) + ' sản phẩm, lọc ' + chuNgach() + ' bán chạy' + (uocDu ? ' · khoảng ' + phut(uocDu) : '')
      : so(soTk) + ' từ khóa · ' + soVongBat(c) + ' vòng' + (uocDu ? ' · khoảng ' + phut(uocDu) : '');
    var moTaThu = may === 'tiktok' || may === 'douyin' ? 'Lướt khoảng 15 video' : may === '1688' ? '2 trang bảng tin' : '2 từ khóa, 3 page';
    return '<div class="bq-than">' +
      (dong ? '<p class="bq-nho">' + dong + '</p>' : '') +
      (coBaoCaoMoi(may) ? '<div class="bq-moi">' + ic('xong') + '<span>Danh sách đã cập nhật sau lần quét vừa rồi.</span><button type="button" class="nut-chu" data-tai-lai="1">Tải lại để xem</button></div>' : '') +
      '<fieldset class="bq-chon"><legend class="an-chu">Kiểu quét</legend>' +
        luaChon('day-du', 'Quét đầy đủ', moTaDu) +
        luaChon('thu', 'Chạy thử nhanh', moTaThu + (uocThu ? ' · khoảng ' + phut(uocThu) : '') + ' · xem máy săn còn chạy tốt không') +
      '</fieldset>' +
      (quet.loi ? '<p class="bq-loi" role="alert">' + esc(quet.loi) + '</p>' : '') +
      '<button type="button" class="nut-trang nut-den nut-bat-dau" id="bat-dau-quet"' + (quet.dangGui || d.dangXuatBaoCao ? ' disabled' : '') + '>' +
        ic('phat', 'dac') + (quet.dangGui ? 'Đang bật máy săn…' : d.dangXuatBaoCao ? 'Đang lọc lại danh sách…' : 'Bắt đầu quét') + '</button>' +
      '<p class="bq-nho">' + (may === 'douyin' || may === 'tiktok'
        ? 'Máy săn lướt bằng nick ' + TEN_MAY[may] + ' ' + (d.nick ? '<b>' + esc(d.nick) + '</b> ' : '') + 'đã đăng nhập, xem mỗi video vài giây như người thật. Chạy ngầm và chỉ đọc: không thích, không theo dõi, không bình luận. Đóng trang này vẫn quét tiếp.'
        : may === '1688'
        ? 'Máy săn mở trang chủ bằng nick 1688 đã đăng nhập, cuộn chậm như người xem, không tìm từ khóa. Chạy ngầm và chỉ đọc: không nhắn shop, không thêm giỏ, không đặt hàng. Đóng trang này vẫn quét tiếp.'
        : 'Máy săn chạy nền trên máy tính, không dùng nick Facebook. Đóng trang này vẫn quét tiếp, xong tự cập nhật danh sách.') + '</p>' +
    '</div>';
  }
  function veBangQuet() {
    var el = $('#bang-quet');
    var may = quet.may;
    var d = dlMay(may);
    if (!QUA_HTTP) {
      el.innerHTML = dauBang(tenBang(may)) + '<div class="bq-than">' +
        '<p class="bq-chu">Nút quét điều khiển máy săn trên máy tính, nên cần mở trang qua máy chủ nội bộ:</p>' +
        '<ol class="bq-buoc"><li>Mở Terminal ở thư mục dự án, chạy <code>npm run xem</code></li><li>Vào <a href="http://127.0.0.1:3200">http://127.0.0.1:3200</a></li></ol>' +
        '<p class="bq-nho">Hoặc chạy <code>' + (may === 'fb' ? 'npm run san' : 'npm run san-' + may) + '</code> trong Terminal.</p></div>';
      return;
    }
    if (!d) { el.innerHTML = dauBang(tenBang(may)) + '<div class="bq-than"><p class="bq-chu">Đang hỏi máy chủ…</p></div>'; return; }
    if (d.dangChay) {
      el.innerHTML = dauBang((d.kieu === 'thu' ? 'Đang chạy thử ' : 'Đang quét ') + TEN_MAY[may]) + veDangQuet(may, d);
      return;
    }
    el.innerHTML = dauBang(tenBang(may)) + veChoQuet(may, d);
  }
  // Bảng quét neo vào chỗ đã bấm: tên nhóm ở menu trái, hoặc nút Quét ở đầu trang
  function nutNeo() {
    if (quet.neo === 'tb') {
      var nhom = document.querySelector('[data-nhom-may="' + quet.may + '"]');
      if (nhom && nhom.offsetParent) return nhom;
    }
    var nut = $('#nut-quet');
    return nut && nut.offsetParent ? nut : null;
  }
  function datViTriBangQuet() {
    var el = $('#bang-quet'), nut = nutNeo();
    if (laDienThoai.matches || !nut) { el.style.top = ''; el.style.right = ''; el.style.left = ''; return; }
    var r = nut.getBoundingClientRect();
    if (quet.neo === 'tb') {
      // Mở từ menu trái: bảng nằm sát bên phải menu
      el.style.right = '';
      el.style.left = Math.round(r.right + 12) + 'px';
      el.style.top = Math.max(12, Math.min(Math.round(r.top - 12), window.innerHeight - el.offsetHeight - 12)) + 'px';
      return;
    }
    el.style.left = '';
    el.style.top = Math.round(r.bottom + 8) + 'px';
    el.style.right = Math.max(12, Math.round(window.innerWidth - r.right)) + 'px';
  }
  var truocQuet = null;
  function moBangQuet(may, neo) {
    if (dangMo) dongNgan();
    if (quet.mo && quet.may !== may) quet.kieu = 'day-du';
    quet.mo = true;
    quet.may = may;
    quet.neo = neo || null;
    quet.loi = '';
    truocQuet = document.activeElement;
    var el = $('#bang-quet');
    veBangQuet();
    veNutQuet();
    el.hidden = false;
    datViTriBangQuet();
    if (laDienThoai.matches) { $('#man-che').hidden = false; document.documentElement.classList.add('khoa-cuon'); }
    el.focus({ preventScroll: true });
    hoiQuet();
    if (QUA_HTTP && !caiDat) taiCaiDat().then(function () { if (quet.mo && !(dlMay(quet.may) && dlMay(quet.may).dangChay)) veBangQuet(); }, function () {});
  }
  function dongBangQuet() {
    if (!quet.mo) return;
    quet.mo = false;
    $('#bang-quet').hidden = true;
    if (!dangMo) { $('#man-che').hidden = true; document.documentElement.classList.remove('khoa-cuon'); }
    veNutQuet();
    var ve = truocQuet && document.contains(truocQuet) ? truocQuet
      : quet.neo === 'tb' ? document.querySelector('[data-nhom-may="' + quet.may + '"] button') : $('#nut-quet');
    if (ve && ve.focus) ve.focus({ preventScroll: true });
    henHoiQuet();
  }
  function batDauQuet() {
    var chon = document.querySelector('input[name="kieu-quet"]:checked');
    var may = quet.may;
    quet.kieu = chon ? chon.value : 'day-du';
    quet.dangGui = true;
    quet.loi = '';
    veBangQuet();
    goiApi('api/quet', { may: may, kieu: quet.kieu }).then(function (d) {
      quet.dangGui = false;
      nhanTrangThai(d);
      baoNhanh((quet.kieu === 'thu' ? 'Đã bật chạy thử ' : 'Đã bật máy săn ') + TEN_MAY[may] + ', đang quét nền');
      henHoiQuet();
    }, function (e) {
      quet.dangGui = false;
      quet.loi = e.message;
      veBangQuet();
      hoiQuet();
    });
  }
  function dungQuet(ngay) {
    var may = quet.may;
    quet.dangGui = true;
    quet.loi = '';
    veBangQuet();
    goiApi('api/quet/dung', { may: may }).then(function () {
      quet.dangGui = false;
      baoNhanh(ngay ? 'Đã dừng ngay' : 'Đang dừng, xong lượt đang quét sẽ dừng');
      hoiQuet();
    }, function (e) {
      quet.dangGui = false;
      quet.loi = e.message;
      hoiQuet();
    });
  }

  // ---------- Cài đặt ----------
  var caiDat = null;     // dữ liệu máy chủ trả về
  var cdGoc = '';        // bản đã lưu, để biết có sửa chưa
  var cdTrangThai = {};  // { dang, loi, luc }
  var thanhLuuCu = '';
  var tabCd = 'fb';      // tab cài đặt đang mở: fb | tiktok
  function taiCaiDat() {
    return fetch('api/cai-dat', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('máy chủ báo lỗi ' + r.status); return r.json(); })
      .then(function (d) { caiDat = d; return d; });
  }
  function demTuKhoaChu(s) {
    return String(s || '').split('\n').filter(function (d) { d = d.trim(); return d && d.charAt(0) !== '#'; }).length;
  }
  function layDuong(o, duong) { return duong.split('.').reduce(function (x, k) { return x == null ? undefined : x[k]; }, o); }
  function ganDuong(o, duong, v) {
    var k = duong.split('.'), x = o;
    for (var i = 0; i < k.length - 1; i++) { if (!x[k[i]] || typeof x[k[i]] !== 'object') x[k[i]] = {}; x = x[k[i]]; }
    x[k[k.length - 1]] = v;
  }
  function mb(byte) {
    var m = (byte || 0) / 1048576;
    return m >= 1024 ? (m / 1024).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' GB' : Math.round(m).toLocaleString('en-US') + ' MB';
  }

  // Dùng chung cho 2 máy săn
  var NHOM_CHUNG = { id: 'cd-chung', ten: 'Dùng chung các máy săn', o: [
    { k: 'an_trinh_duyet', loai: 'bat', ten: 'Chạy ẩn trình duyệt', goiY: 'Tắt để xem máy săn lướt web trong một cửa sổ của PAO' },
    { k: 'thu_muc_du_an', loai: 'thuMuc', ten: 'Thư mục dự án', goiY: 'Video bấm Duyệt được dựng thành dự án PAO trong thư mục này. Dự án cũ vẫn ở chỗ cũ' },
    { k: 'thu_muc_kho', loai: 'thuMuc', ten: 'Thư mục Kho video', goiY: 'Video Claude sửa xong được xuất vào đây, kèm file caption .txt. Video cũ vẫn ở chỗ cũ' },
    { k: 'kho_cung_luc', ten: 'Kho video làm cùng lúc', don: 'video', min: 1, max: 10, goiY: 'Số video Claude sửa và xuất cùng lúc. Nhiều thì nhanh hơn nhưng tốn lượt gói Claude nhanh hơn và máy nóng hơn' },
    { k: 'can_nang_toi_da', ten: 'Ẩn sản phẩm nặng hơn', don: 'kg', min: 0, max: 100, buoc: 0.1, goiY: 'Claude ước cân nặng khi gửi hàng từ mô tả video Douyin. 0 là không ẩn' }
  ] };
  var NHOM_FB = [
    { id: 'cd-nuoc', ten: 'Nước quét', o: [
      { k: 'quoc_gia_quet', loai: 'nuoc', ten: 'Thư viện quảng cáo của', goiY: 'Mỗi nước quét bằng từ khóa tiếng nước đó (Claude dịch từ khóa các ngách đang bật). Mỗi nước thêm là thời gian quét dài thêm' }
    ] },
    { id: 'cd-win', ten: 'Điều kiện bài win', o: [
      { k: 'so_ads_nhan_ban_toi_thieu', ten: 'Bài có từ', don: 'ads nhân bản', min: 1, max: 100, goiY: 'Chủ shop nhân bản nhiều ads cùng nội dung là dấu hiệu bài có lời. Facebook không công khai lượt thích của bài quảng cáo' },
      { k: 'dieu_kien_win.so_ngay_chay_toi_thieu', ten: 'Chạy liên tục từ', don: 'ngày', min: 1, max: 90, goiY: 'Facebook xác nhận bài chạy từ chừng này ngày mới tính là win' },
      { k: 'dieu_kien_win.chi_tinh_ads_thay_trong_so_ngay', ten: 'Chỉ tính ads thấy trong', don: 'ngày gần nhất', min: 1, max: 365, goiY: 'Bài lâu không thấy lại thì bỏ khỏi danh sách' },
      { k: 'so_bai_toi_da_moi_page', ten: 'Mỗi page giữ tối đa', don: 'bài', min: 1, max: 100, goiY: 'Giữ bài điểm cao nhất, để page lớn không chiếm hết danh sách' },
      { k: 'page_ca_map_toi_thieu_so_bai_win', ten: 'Page cá mập khi có từ', don: 'bài win', min: 2, max: 50 }
    ] },
    { id: 'cd-page', ten: 'Lọc page', o: [
      { k: 'page_toi_thieu_so_luot_thich', ten: 'Page có từ', don: 'lượt thích', min: 0, max: 100000000, buoc: 100, rong: true, goiY: '0 là lấy mọi page' },
      { k: 'bo_qua_page_tren_so_luot_thich', ten: 'Bỏ page lớn hơn', don: 'lượt thích', min: 1000, max: 1000000000, buoc: 1000, rong: true, goiY: 'Sàn TMĐT, thương hiệu lớn, không phải đối thủ bán COD' },
      { k: 'bo_qua_quang_cao_catalog', loai: 'bat', ten: 'Bỏ quảng cáo catalog', goiY: 'Quảng cáo nhiều sản phẩm tự động của shop lớn' },
      { k: 'bo_qua_page', loai: 'ds', ten: 'Page bỏ qua', goiY: 'Mỗi dòng một tên page' },
      { k: 'bo_qua_nganh_page', loai: 'ds', ten: 'Loại page bỏ qua', goiY: 'Mỗi dòng một loại page trên Facebook (Education, Spa…)' }
    ] },
    { id: 'cd-quet', ten: 'Cách quét Facebook', phu: 'fb', o: [
      { k: 'vong_1_hien_thi_cao.bat', loai: 'bat', ten: 'Vòng 1 · Lượt hiển thị cao', goiY: 'Bài đang được đổ tiền nhiều nhất', kem: [{ k: 'vong_1_hien_thi_cao.so_lan_cuon', don: 'lần cuộn', min: 1, max: 40 }] },
      { k: 'vong_2_moi_nhat.bat', loai: 'bat', ten: 'Vòng 2 · Mới nhất', goiY: 'Bài vừa lên, lưu lại để theo dõi', kem: [{ k: 'vong_2_moi_nhat.so_lan_cuon', don: 'lần cuộn', min: 1, max: 40 }] },
      { k: 'vong_3_theo_doi_page.bat', loai: 'bat', ten: 'Vòng 3 · Theo dõi page', goiY: 'Quay lại page đang test và page cá mập', kem: [
        { k: 'vong_3_theo_doi_page.so_page_toi_da', don: 'page', min: 1, max: 200 },
        { k: 'vong_3_theo_doi_page.so_lan_cuon', don: 'lần cuộn', min: 1, max: 40 }
      ] },
      { k: 'nghi_giua_tu_khoa_giay', loai: 'khoang', ten: 'Nghỉ giữa 2 từ khóa', don: 'giây', min: 2, max: 600, goiY: 'Nghỉ ngẫu nhiên trong khoảng này cho giống người thật' },
      { k: 'dung_lai_sau_so_tu_khoa_rong', ten: 'Dừng khi liên tiếp', don: 'lượt rỗng', min: 1, max: 20, goiY: 'Nhiều lượt liên tiếp không ra kết quả là dấu hiệu Facebook đang chặn' }
    ] }
  ];
  var NHOM_TIK = [
    { id: 'cd-tik-dat', ten: 'Video TikTok đạt', o: [
      { k: 'tiktok.luot_thich_toi_thieu', ten: 'Video có từ', don: 'lượt thích', min: 0, max: 100000000, buoc: 100, rong: true, goiY: 'Trên trang vẫn hạ hoặc nâng ngưỡng được ở nút “Like ≥ …”' },
      { k: 'tiktok.chi_tinh_video_thay_trong_so_ngay', ten: 'Chỉ tính video thấy trong', don: 'ngày gần nhất', min: 1, max: 365, goiY: 'Video lâu không gặp lại ở mục Đề xuất thì bỏ khỏi danh sách' },
      { k: 'tiktok.claude_loc', loai: 'bat', ten: 'Claude lọc video không bán hàng', goiY: 'Claude Code của anh (gói Claude, mô hình Claude Haiku 5.5) đọc mô tả, hashtag, tên kênh của video mới lên danh sách và ẩn video giải trí, vlog, tin tức. Mỗi video chấm một lần' }
    ] },
    { id: 'cd-tik-quet', ten: 'Cách lướt TikTok', phu: 'tiktok', o: [
      { k: 'tiktok.so_video', ten: 'Mỗi lần quét đọc', don: 'video', min: 10, max: 1000, buoc: 10, goiY: 'Lướt mục Đề xuất tới khi đọc đủ chừng này video (mọi ngành), rồi lọc ' + chuNgach() + '' },
      { k: 'tiktok.nghi_moi_video_giay', loai: 'khoang', ten: 'Xem mỗi video', don: 'giây', min: 1, max: 120, goiY: 'Xem ngẫu nhiên trong khoảng này rồi mới lướt tiếp, cho giống người thật' },
      { k: 'tiktok.luu_video', loai: 'bat', ten: 'Lưu video về máy', goiY: 'Link video TikTok chết sau vài giờ, lưu video nhiều like nhất trước', kem: [{ k: 'tiktok.luu_video_toi_da', don: 'video', min: 1, max: 200 }] }
    ] }
  ];

  var NHOM_DY = [
    { id: 'cd-dy-dat', ten: 'Video Douyin đạt', o: [
      { k: 'douyin.luot_thich_toi_thieu', ten: 'Video có từ', don: 'lượt thích', min: 0, max: 100000000, buoc: 100, rong: true, goiY: 'Trên trang vẫn hạ hoặc nâng ngưỡng được ở nút “Like ≥ …”' },
      { k: 'douyin.chi_tinh_video_thay_trong_so_ngay', ten: 'Chỉ tính video thấy trong', don: 'ngày gần nhất', min: 1, max: 365, goiY: 'Video lâu không gặp lại ở mục 推荐 thì bỏ khỏi danh sách' },
      { k: 'douyin.claude_loc', loai: 'bat', ten: 'Claude lọc video không bán hàng', goiY: 'Claude Code của anh (gói Claude, mô hình Claude Haiku 5.5) đọc mô tả, hashtag, tên kênh của video mới lên danh sách và ẩn video giải trí, vlog, tin tức. Mỗi video chấm một lần' }
    ] },
    { id: 'cd-dy-quet', ten: 'Cách lướt Douyin', phu: 'douyin', o: [
      { k: 'douyin.so_video', ten: 'Mỗi lần quét đọc', don: 'video', min: 10, max: 1000, buoc: 10, goiY: 'Lướt mục 推荐 tới khi đọc đủ chừng này video (mọi ngành), rồi lọc ' + chuNgach() + '' },
      { k: 'douyin.nghi_moi_video_giay', loai: 'khoang', ten: 'Xem mỗi video', don: 'giây', min: 1, max: 120, goiY: 'Xem ngẫu nhiên trong khoảng này rồi mới lướt tiếp, cho giống người thật' },
      { k: 'douyin.dich_tieng_viet', loai: 'bat', ten: 'Dịch mô tả sang tiếng Việt', goiY: 'Dùng Google Dịch, chỉ gửi mô tả công khai của video' }
    ] }
  ];

  var NHOM_SP = [
    { id: 'cd-sp-dat', ten: 'Sản phẩm 1688 đạt', o: [
      { k: '1688.da_ban_toi_thieu', ten: 'Sản phẩm đã bán từ', don: 'cái', min: 0, max: 100000000, buoc: 1000, rong: true, goiY: 'Trên trang vẫn hạ hoặc nâng ngưỡng được ở nút “Bán ≥ …”' },
      { k: '1688.gia_von_dep', loai: 'khoang', ten: 'Giá vốn đẹp để bán COD', don: 'đồng', min: 1000, max: 100000000, buoc: 1000, rong: true, goiY: 'Giá nhập trong khoảng này được trọn điểm giá' },
      { k: '1688.ty_gia', ten: 'Tỷ giá 1 tệ', don: 'đồng', min: 1000, max: 10000, buoc: 10, rong: true, goiY: 'Để đổi giá 1688 ra đồng, chưa gồm phí ship về Việt Nam' },
      { k: '1688.chi_tinh_sp_thay_trong_so_ngay', ten: 'Chỉ tính sản phẩm thấy trong', don: 'ngày gần nhất', min: 1, max: 365, goiY: 'Sản phẩm lâu không thấy lại trên bảng tin thì bỏ khỏi danh sách' }
    ] },
    { id: 'cd-sp-quet', ten: 'Cách lướt bảng tin', phu: '1688', o: [
      { k: '1688.so_trang_bang_tin', ten: 'Mỗi lần quét lướt', don: 'trang', min: 1, max: 100, goiY: 'Mỗi trang bảng tin khoảng 20 sản phẩm, đã bỏ quảng cáo trả tiền' },
      { k: '1688.nghi_giua_lan_cuon_giay', loai: 'khoang', ten: 'Nghỉ giữa 2 lần cuộn', don: 'giây', min: 1, max: 120, goiY: 'Nghỉ ngẫu nhiên như người đang xem, giữ an toàn cho nick' }
    ] }
  ];

  var demIdCd = 0;
  function oNhapSo(o, c, id, nhanPhu, i) {
    var gt = layDuong(c, o.k);
    if (i != null) gt = (gt || [])[i];
    return '<input type="number" class="cd-so' + (o.rong ? ' rong' : '') + '"' + (id ? ' id="' + id + '"' : '') +
      (nhanPhu ? ' aria-label="' + esc(nhanPhu) + '"' : '') + ' data-k="' + o.k + '"' + (i != null ? ' data-i="' + i + '"' : '') +
      ' data-ten="' + esc(o.ten || nhanPhu || '') + '" inputmode="numeric" min="' + o.min + '" max="' + o.max + '" step="' + (o.buoc || 1) + '" value="' + esc(gt == null ? '' : gt) + '">';
  }
  var ma2;
  function hangCd(o, c) {
    var id = 'cd-' + (++demIdCd);
    var gt = layDuong(c, o.k);
    var goiY = o.goiY ? '<span class="an-chu" id="' + id + '-gy">' + o.goiY + '</span>' : '';
    var mo = o.goiY ? ' aria-describedby="' + id + '-gy"' : '';
    var chu = '<div class="cd-chu"' + (o.goiY ? ' title="' + esc(o.goiY) + '"' : '') + '><label for="' + id + '">' + o.ten + '</label>' + goiY + '</div>';
    if (o.loai === 'bat') {
      var kem = (o.kem || []).map(function (x) {
        return '<span class="cd-cap">' + oNhapSo(x, c, null, o.ten + ': ' + x.don) + '<span class="don">' + x.don + '</span></span>';
      }).join('');
      return '<div class="hang-cd' + (o.kem && !gt ? ' tat' : '') + '">' + chu + '<div class="cd-o">' + kem +
        '<input type="checkbox" role="switch" class="cong-tac" id="' + id + '" data-k="' + o.k + '"' + (gt ? ' checked' : '') + mo + '></div></div>';
    }
    if (o.loai === 'chon') {
      return '<div class="hang-cd">' + chu + '<div class="cd-o"><select class="cd-chon" id="' + id + '" data-k="' + o.k + '"' + mo + '>' +
        o.ds.map(function (x) { return '<option value="' + x[0] + '"' + (Number(gt) === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') +
        '</select></div></div>';
    }
    if (o.loai === 'ds') {
      var ds = Array.isArray(gt) ? gt : [];
      return '<div class="hang-cd doc"><div class="cd-chu"><label for="' + id + '">' + o.ten + ' <span class="cd-dem" data-dem-ds="' + id + '">' + so(ds.length) + '</span></label>' + goiY + '</div>' +
        '<textarea id="' + id + '" class="cd-ds" data-k="' + o.k + '" data-loai="ds" rows="4" spellcheck="false"' + mo + (o.goiY ? ' placeholder="' + esc(o.goiY) + '"' : '') + '>' + esc(ds.join('\n')) + '</textarea></div>';
    }
    if (o.loai === 'nuoc') {
      var chon = Array.isArray(gt) ? gt : ['VN'];
      var dsN = caiDat.nuoc || {};
      var tkN = caiDat.tuKhoaNuoc || {};
      return '<div class="hang-cd doc">' + chu + '<div class="cd-chips" role="group" aria-label="' + esc(o.ten) + '">' +
        Object.keys(dsN).map(function (ma) {
          return '<label class="cd-chip"><input type="checkbox" data-k="' + o.k + '" data-loai="nuoc" value="' + ma + '"' + (chon.indexOf(ma) >= 0 ? ' checked' : '') + '>' +
            dsN[ma].co + ' ' + esc(dsN[ma].ten) + '</label>';
        }).join('') + '</div>' +
        (ma2 = chon.filter(function (ma) { return ma !== 'VN' && dsN[ma]; }), ma2.length ? '<div class="cd-tk-nuoc">' + ma2.map(function (ma) {
          var v = tkN[ma] || {};
          var n = String(v.chu || '').split('\n').filter(function (x) { x = x.trim(); return x && x.charAt(0) !== '#'; }).length;
          return '<details class="tkn" data-tkn="' + ma + '"><summary>' + dsN[ma].co + ' Từ khóa ' + esc(dsN[ma].ten) + ' <span class="cd-dem">' + (n ? so(n) : 'chưa có, lần quét sau Claude dịch') + '</span>' + (v.sua ? ' <span class="cd-dem">· anh đã sửa</span>' : '') + '</summary>' +
            '<textarea class="cd-ds" rows="8" spellcheck="false" data-tkn-chu="' + ma + '" placeholder="Mỗi dòng một từ khóa. Dòng # Tên ngách mở một ngách">' + esc(v.chu || '') + '</textarea>' +
            '<div class="tkn-nut"><button type="button" class="hd-nut-chu" data-tkn-luu="' + ma + '">' + ic('xong') + 'Lưu từ khóa</button>' +
            '<button type="button" class="hd-nut-chu" data-tkn-dich="' + ma + '" title="Bỏ bộ hiện tại, Claude dịch lại từ ngách đang bật">' + ic('claude') + 'Claude dịch lại</button></div></details>';
        }).join('') + '<p class="cd-ghi-nho">Bật nước mới rồi bấm Lưu: lần quét sau Claude tự dịch từ khóa cho nước đó.</p></div>' : '') +
        '</div>';
    }
    if (o.loai === 'thuMuc') {
      var tm = caiDat.thuMuc || {};
      var macDinh = o.k === 'thu_muc_kho' ? (gt ? '' : rutNha(tm.kho || '')) : rutNha(tm.macDinhDuAn || '');
      return '<div class="hang-cd doc">' + chu + '<div class="cd-thu-muc">' +
        '<input type="text" class="cd-duong" id="' + id + '" data-k="' + o.k + '" data-loai="chu" spellcheck="false" autocomplete="off"' + mo +
        ' placeholder="' + esc(macDinh || 'Mặc định') + '" value="' + esc(gt ? rutNha(gt) : '') + '">' +
        '<button type="button" class="hd-nut-chu" data-chon-thu-muc="' + id + '" data-ten-chon="' + esc(o.ten) + '">' + ic('thuMuc') + 'Chọn…</button>' +
        (gt ? '<button type="button" class="hd-nut-chu" data-bo-thu-muc="' + id + '" title="Về thư mục mặc định">Mặc định</button>' : '') +
        '</div></div>';
    }
    if (o.loai === 'khoang') {
      return '<div class="hang-cd">' + chu + '<div class="cd-o">' +
        oNhapSo(o, c, id, o.ten + ' từ', 0) + '<span class="don">đến</span>' + oNhapSo(o, c, null, o.ten + ' đến', 1) + '<span class="don">' + o.don + '</span></div></div>';
    }
    return '<div class="hang-cd">' + chu + '<div class="cd-o">' + oNhapSo(o, c, id) + (o.don ? '<span class="don">' + o.don + '</span>' : '') + '</div></div>';
  }
  function rutNha(d) { var nha = (caiDat.thuMuc && caiDat.thuMuc.macDinhDuAn || '').replace(/\/Desktop\/PAO$/, ''); return nha && d.indexOf(nha + '/') === 0 ? '~' + d.slice(nha.length) : d; }
  function khoiCd(nhom, c) {
    return '<section class="khoi cd-khoi" aria-labelledby="t-' + nhom.id + '">' +
      '<div class="khoi-dau"><h2 id="t-' + nhom.id + '">' + nhom.ten + '</h2>' + (nhom.phu ? '<span class="ghi-nho" data-uoc="' + nhom.phu + '"></span>' : '') + '</div>' +
      nhom.o.map(function (o) { return hangCd(o, c); }).join('') +
    '</section>';
  }
  function thuThap() {
    var c = {};
    var cac = $('#man-cai-dat').querySelectorAll('[data-k]');
    for (var i = 0; i < cac.length; i++) {
      var e = cac[i], k = e.getAttribute('data-k');
      if (e.getAttribute('data-loai') === 'nuoc') {
        var dsChon = layDuong(c, k) || [];
        if (e.checked) dsChon.push(e.value);
        ganDuong(c, k, dsChon);
        continue;
      }
      if (e.type === 'checkbox') { ganDuong(c, k, e.checked); continue; }
      if (e.getAttribute('data-loai') === 'ds') {
        ganDuong(c, k, e.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean));
        continue;
      }
      if (e.getAttribute('data-loai') === 'chu') { ganDuong(c, k, e.value.trim()); continue; }
      var v = e.value === '' ? null : Number(e.value);
      if (e.hasAttribute('data-i')) {
        var mang = layDuong(c, k) || [];
        mang[Number(e.getAttribute('data-i'))] = v;
        ganDuong(c, k, mang);
        continue;
      }
      ganDuong(c, k, v);
    }
    return c;
  }
  function trangThaiForm() {
    return $('#man-cai-dat .luoi-cd') ? JSON.stringify(thuThap()) : '';
  }
  function kiemTraForm() {
    var goc = $('#man-cai-dat');
    var cac = goc.querySelectorAll('input[type="number"]');
    for (var i = 0; i < cac.length; i++) {
      var e = cac[i];
      if (e.disabled) continue;
      if (e.value === '' || !e.checkValidity()) {
        return { o: e, chu: (e.getAttribute('data-ten') || 'Ô số') + ': nhập số ' + (Number(e.step) < 1 ? '' : 'nguyên ') + 'từ ' + so(Number(e.min)) + ' đến ' + so(Number(e.max)) };
      }
    }
    var cap = [['nghi_giua_tu_khoa_giay', 'Facebook, nghỉ giữa 2 từ khóa'], ['tiktok.nghi_moi_video_giay', 'TikTok, xem mỗi video'], ['douyin.nghi_moi_video_giay', 'Douyin, xem mỗi video'],
      ['1688.nghi_giua_lan_cuon_giay', '1688, nghỉ giữa 2 lần cuộn'], ['1688.gia_von_dep', '1688, giá vốn đẹp']];
    for (var j = 0; j < cap.length; j++) {
      var kh = goc.querySelectorAll('[data-k="' + cap[j][0] + '"]');
      if (kh.length === 2 && Number(kh[0].value) > Number(kh[1].value)) return { o: kh[0], chu: cap[j][1] + ': số đầu phải nhỏ hơn số sau' };
    }
    return null;
  }
  // Tab Facebook / TikTok: chỉ ẩn hiện cột, mọi ô vẫn nằm trong trang nên lưu một lần là đủ
  function apTabCd() {
    var cac = $('#man-cai-dat').querySelectorAll('[data-tab]');
    for (var i = 0; i < cac.length; i++) cac[i].hidden = cac[i].getAttribute('data-tab') !== tabCd;
    var luoi = $('#man-cai-dat .luoi-cd');
    if (luoi) luoi.setAttribute('data-tab-dang', tabCd);
    // Tab Tài khoản không có gì để lưu: ẩn cột từ khóa chung và thanh lưu
    var tk = tabCd === 'tai-khoan';
    var chung = $('#man-cai-dat .cot-chung'), tl = $('#thanh-luu');
    if (chung) chung.hidden = tabCd !== 'fb'; // chỉ Facebook tìm theo từ khóa; TikTok, Douyin, 1688 lướt bảng tin của nick
    if (tl) tl.hidden = tk;
    if (tk) taiDangNhap();
  }
  function doiTabCd(k) {
    if (k !== 'fb' && k !== 'douyin' && k !== 'tai-khoan') return;
    tabCd = k;
    apTabCd();
    veDau();
  }

  // ---------- Tài khoản: đăng nhập Facebook, Douyin cho máy săn ----------
  var dn = null;           // trạng thái từ máy chủ
  var dnDaBao = null;      // { nen: lúc } thông báo đã hiện, để không báo lại
  var dnHen = 0;
  var MO_TA_NEN = {
    facebook: { thu: 'Mở thử', thuGoiY: 'Chạy ngầm, mở thử bảng tin', cach: 'Hỏi lưu thông tin đăng nhập thì bấm Lưu' },
    tiktok: { thu: 'Lướt thử', thuGoiY: 'Chạy ngầm, lướt thử mục Đề xuất', cach: 'Chọn Dùng mã QR, quét bằng app TikTok' },
    douyin: { thu: 'Lướt thử', thuGoiY: 'Chạy ngầm, lướt thử mục 推荐', cach: 'Quét mã bằng app Douyin › 扫一扫' },
    1688: { thuGoiY: 'Chạy ngầm, lướt thử trang chủ', cach: 'Quét mã bằng app 1688 hoặc Taobao' }
  };
  var CAC_NEN_TK = ['facebook', 'douyin'];
  var TEN_NEN_TK = { facebook: 'Facebook', tiktok: 'TikTok', douyin: 'Douyin', 1688: '1688' };
  var IC_NEN_TK = { facebook: 'cot', tiktok: 'tim', douyin: 'nhac', 1688: 'cuaHang' };
  var demDnCu = '';
  function demDangNhap() {
    if (!dn) return '';
    return CAC_NEN_TK.filter(function (nen) { return dn[nen] && dn[nen].daDangNhap; }).length + '/' + CAC_NEN_TK.length;
  }
  function taiDangNhap() {
    if (!QUA_HTTP) return;
    fetch('api/dang-nhap', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(nhanDangNhap, function () {});
  }
  function nhanDangNhap(d) {
    var dauTien = !dnDaBao;
    if (dauTien) dnDaBao = {};
    Object.keys(d).forEach(function (nen) {
      var tb = d[nen].thongBao;
      if (!tb) return;
      if (!dauTien && dnDaBao[nen] !== tb.luc) baoNhanh(tb.chu);
      dnDaBao[nen] = tb.luc;
    });
    dn = d;
    veTaiKhoan();
    if (man === 'cai-dat' && demDangNhap() !== demDnCu) veDau();
    var mayTt = $('#tt-may');
    if (man === 'trung-tam' && mayTt && !mayTt.contains(document.activeElement)) veMayTt();
    clearTimeout(dnHen);
    var dangMo = Object.keys(d).some(function (nen) { return d[nen].dangMo; });
    if (dangMo) dnHen = setTimeout(taiDangNhap, 1500);
  }
  function theTaiKhoan(nen) {
    var s = dn && dn[nen];
    var mt = MO_TA_NEN[nen];
    var logo = '<span class="tk-logo" aria-hidden="true">' + ic(IC_NEN_TK[nen]) + '</span>';
    if (!s) return '<section class="khoi tk-nick"><div class="tk-dau">' + logo + '<div class="tk-ten"><h2>' + TEN_NEN_TK[nen] + '</h2><p>Đang tải…</p></div></div></section>';
    var ngam = s.dangMo === 'kiem-tra'; // lướt thử chạy ngầm, không có cửa sổ
    var thu = mt.thu || 'Tìm thử';
    var trang = s.dangMo ? '<span class="tk-pill dang"><span class="cham-song" aria-hidden="true"></span>' + (ngam ? 'Đang ' + thu.toLowerCase() : 'Đang mở') + '</span>'
      : s.daDangNhap ? '<span class="tk-pill da">' + ic('xong') + 'Đã đăng nhập</span>'
      : '';
    var phu = s.daDangNhap ? (s.nick ? esc(s.nick) : 'Không đọc được tên') + '<span class="tk-cham">·</span>' + gioPhut(s.luc)
      : 'Chưa đăng nhập' + (s.batBuoc === false ? '<span class="tk-cham">·</span>không bắt buộc' : '');
    var kt = s.kiemTra;
    var dong = s.dangMo
      ? '<p class="tk-buoc" role="status">' + esc(s.buoc || '') + (!ngam && mt.cach ? '<span>' + mt.cach + '</span>' : '') + '</p>'
      : kt ? '<p class="tk-kq ' + (kt.ok ? 'cd-xong' : 'cd-loi') + '" title="' + esc(kt.chu) + '">' + ic(kt.ok ? 'xong' : 'canhBao') +
          '<span>' + (kt.ok ? 'Phiên còn dùng được<span class="tk-mo"><span class="tk-cham">·</span>thử ' + gioPhut(kt.luc) + '</span>' : esc(kt.chu)) + '</span></p>'
      : '';
    var nut = s.dangMo
      ? '<button type="button" class="nut-trang" data-dn="dong" data-nen="' + nen + '">' + (ngam ? 'Dừng' : 'Đóng cửa sổ') + '</button>'
      : s.daDangNhap
        ? '<button type="button" class="nut-trang" data-dn="kiem-tra" data-nen="' + nen + '" title="' + esc(mt.thuGoiY) + '">' + ic('kinhLup') + thu + '</button>' +
          '<button type="button" class="nut-trang" data-dn="mo" data-nen="' + nen + '">' + ic('khoa') + 'Đăng nhập lại</button>' +
          '<button type="button" class="nut-trang tk-thoat" data-dn="thoat" data-nen="' + nen + '">Đăng xuất</button>'
        : '<button type="button" class="nut-trang nut-den" data-dn="mo" data-nen="' + nen + '">' + ic('khoa') + 'Đăng nhập</button>';
    return '<section class="khoi tk-nick' + (s.daDangNhap ? ' da' : '') + '" aria-labelledby="t-tk-' + nen + '">' +
      '<div class="tk-dau">' + logo +
        '<div class="tk-ten"><h2 id="t-tk-' + nen + '">' + esc(s.ten) + '</h2><p>' + phu + '</p></div>' + trang +
      '</div>' + dong +
      '<div class="tk-nut">' + nut + '</div>' +
    '</section>';
  }
  function veTaiKhoan() {
    CAC_NEN_TK.forEach(function (nen) {
      var el = $('#tk-' + nen);
      if (el) el.innerHTML = theTaiKhoan(nen);
    });
  }
  function lenhDangNhap(nen, viec) {
    if (viec === 'thoat' && !window.confirm('Đăng xuất ' + (dn && dn[nen] ? dn[nen].ten : nen) + '? Máy sẽ xóa phiên đăng nhập lưu trên máy này.')) return;
    goiApi('api/dang-nhap', { nen: nen, viec: viec }).then(function (d) {
      if (viec === 'thoat') baoNhanh('Đã đăng xuất ' + d[nen].ten);
      if (viec === 'mo' && d[nen].dangMo) baoNhanh('Đã mở cửa sổ đăng nhập của PAO, anh đăng nhập ở đó');
      nhanDangNhap(d);
    }, function (e) { baoNhanh(e.message); });
  }
  function moTabChua(el) {
    var cot = el && el.closest ? el.closest('[data-tab]') : null;
    if (cot && cot.hidden) doiTabCd(cot.getAttribute('data-tab'));
  }
  // Tổng từ khóa của các nước đang chọn (nước chưa có từ khóa: ước 80 từ)
  function soTuKhoaCacNuoc(c, soViet) {
    var ds = Array.isArray(c.quoc_gia_quet) ? c.quoc_gia_quet : ['VN'];
    var tk = (caiDat && caiDat.tuKhoaNuoc) || {};
    return ds.reduce(function (t, ma) {
      if (ma === 'VN') return t + soViet;
      var n = String((tk[ma] || {}).chu || '').split('\n').filter(function (x) { x = x.trim(); return x && x.charAt(0) !== '#'; }).length;
      return t + (n || 80);
    }, 0);
  }
  function capNhatUocTinh() {
    var cac = $('#man-cai-dat').querySelectorAll('[data-uoc]');
    if (!cac.length) return;
    var c = null, soTk = 0;
    try { if (!kiemTraForm()) { c = thuThap(); soTk = ngSua ? soTuKhoaFb(ngSua) : caiDat.soTuKhoaFb || TT.soTuKhoa || 0; soTk = soTuKhoaCacNuoc(c, soTk); } } catch (e) { c = null; }
    for (var i = 0; i < cac.length; i++) {
      var may = cac[i].getAttribute('data-uoc');
      var g = !c ? null : may === 'tiktok' ? uocTinhTiktok(c) : may === 'douyin' ? uocTinhDouyin(c)
        : may === '1688' ? uocTinh1688(c) : uocTinhGiay(c, soTk);
      cac[i].textContent = g ? 'Mỗi lần quét ~' + phut(g) : '';
    }
  }
  function capNhatThanhLuu() {
    var el = $('#thanh-luu');
    if (!el || !caiDat) return;
    var sua = trangThaiForm() !== cdGoc;
    var ban = !!cdTrangThai.dang;
    var chay = CAC_MAY.filter(function (m) { return caiDat[KHOA_DANG_QUET[m]]; });
    var tenChay = chay.map(function (m) { return TEN_MAY[m]; }).join(', ');
    var v = caiDat.video || { soFile: 0, tongByte: 0 };
    var chu = cdTrangThai.dang ? '<span class="cham-song" aria-hidden="true"></span>' + cdTrangThai.dang
      : cdTrangThai.loi ? '<span class="cd-loi">' + ic('canhBao') + esc(cdTrangThai.loi) + '</span>'
      : sua ? 'Có thay đổi chưa lưu'
      : cdTrangThai.luc ? '<span class="cd-xong">' + ic('xong') + 'Đã lưu lúc ' + gioPhut(cdTrangThai.luc) + (tenChay ? '. Máy săn ' + tenChay + ' đang quét, áp dụng từ lần quét sau' : '') + '</span>'
      : 'Video đã lưu trên máy: ' + so(v.soFile) + ' video · ' + mb(v.tongByte);
    var tieuDeLoc = chay.length === CAC_MAY.length ? 'Cả ' + CAC_MAY.length + ' máy săn đang quét, xong sẽ tự cập nhật danh sách'
      : tenChay ? 'Lưu rồi lọc lại danh sách ' + CAC_MAY.filter(function (m) { return chay.indexOf(m) < 0; }).map(function (m) { return TEN_MAY[m]; }).join(', ') + '. Máy săn ' + tenChay + ' đang quét, xong tự cập nhật'
      : 'Lưu rồi lọc lại danh sách ' + CAC_MAY.map(function (m) { return TEN_MAY[m]; }).join(', ') + ' theo điều kiện mới, mất khoảng 30 giây';
    var html = '<p class="tl-chu" role="status">' + chu + '</p>' +
      '<div class="tl-nut">' +
        '<button type="button" class="nut-trang" id="cd-hoan-tac"' + (!sua || ban ? ' disabled' : '') + '>Hoàn tác</button>' +
        '<button type="button" class="nut-trang" id="cd-luu"' + (!sua || ban ? ' disabled' : '') + '>Lưu</button>' +
        '<button type="button" class="nut-trang nut-den" id="cd-luu-loc"' + (ban || chay.length === CAC_MAY.length ? ' disabled' : '') + ' title="' + tieuDeLoc + '">' +
          ic('taiLai') + 'Lưu & lọc lại danh sách</button>' +
      '</div>';
    if (html !== thanhLuuCu) { el.innerHTML = html; thanhLuuCu = html; }
  }
  function veCaiDat() {
    var el = $('#man-cai-dat');
    thanhLuuCu = '';
    if (!QUA_HTTP) {
      el.innerHTML = '<section class="khoi khoi-lon"><div class="khoi-dau"><h2>Cài đặt máy săn</h2></div><div class="trong-bang cd-ngoai">' +
        '<p>Cài đặt ghi thẳng vào máy tính nên cần mở trang qua máy chủ nội bộ: chạy <code>npm run xem</code> rồi vào <a href="http://127.0.0.1:3200/#cai-dat">http://127.0.0.1:3200</a>.</p>' +
        '<p>Hoặc sửa tay 2 file <code>tu-khoa.txt</code> và <code>cau-hinh.json</code> trong thư mục dự án.</p></div></section>';
      return;
    }
    if (!caiDat) {
      el.innerHTML = '<section class="khoi khoi-lon"><div class="trong-bang">Đang tải cài đặt…</div></section>';
      taiCaiDat().then(function () { if (man === 'cai-dat') veCaiDat(); }, function (e) {
        el.innerHTML = '<section class="khoi khoi-lon"><div class="trong-bang">Không tải được cài đặt (' + esc(e.message) + '). Máy chủ có đang chạy không?' +
          '<button type="button" class="nut-xoa-loc" id="thu-lai-cd">Thử lại</button></div></section>';
      });
      return;
    }
    demIdCd = 0;
    var c = caiDat.cauHinh;
    function cot(tab, ds) { return '<div class="cd-cot" data-tab="' + tab + '"' + (tabCd !== tab ? ' hidden' : '') + '>' + ds.map(function (n) { return khoiCd(n, c); }).join('') + '</div>'; }
    el.innerHTML =
      '<div class="cd-cuon"><div class="luoi-cd">' +
        '<div class="cd-cot cot-chung">' +
          '<section class="khoi cd-khoi tk-the" aria-labelledby="t-cd-tk">' +
            '<div class="khoi-dau"><h2 id="t-cd-tk">Ngách và từ khóa</h2><span class="ghi-nho">' + so(caiDat.soTuKhoaFb || 0) + ' từ khóa Facebook</span></div>' +
            '<div class="tk-nut"><button type="button" class="nut-trang nut-den" data-man="trung-tam">' + ic('tieuDe') + 'Mở Trung tâm săn</button></div>' +
          '</section>' +
          khoiCd(NHOM_CHUNG, c) +
        '</div>' +
        cot('fb', [NHOM_FB[0], NHOM_FB[1]]) + cot('fb', [NHOM_FB[2], NHOM_FB[3]]) +
        cot('douyin', [NHOM_DY[0]]) + cot('douyin', [NHOM_DY[1]]) +
        '<div class="cd-cot cot-tk" data-tab="tai-khoan"' + (tabCd !== 'tai-khoan' ? ' hidden' : '') + '><div class="tk-luoi">' +
          CAC_NEN_TK.map(function (nen) { return '<div id="tk-' + nen + '">' + theTaiKhoan(nen) + '</div>'; }).join('') +
        '</div></div>' +
      '</div></div>' +
      '<div class="thanh-luu" id="thanh-luu"></div>';
    var tat = el.querySelectorAll('.hang-cd.tat input[type="number"]');
    for (var i = 0; i < tat.length; i++) tat[i].disabled = true;
    cdGoc = trangThaiForm();
    capNhatUocTinh();
    capNhatThanhLuu();
    apTabCd();
  }
  function luuCaiDat(locLai) {
    var loi = kiemTraForm();
    if (loi) {
      cdTrangThai = { loi: loi.chu };
      capNhatThanhLuu();
      if (loi.o) { moTabChua(loi.o); loi.o.disabled = false; loi.o.focus(); }
      return;
    }
    cdTrangThai = { dang: 'Đang lưu…' };
    capNhatThanhLuu();
    var cauHinhMoi = thuThap();
    goiApi('api/cai-dat', { cauHinh: cauHinhMoi }).then(function (d) {
      cdGoc = trangThaiForm();
      if (datCanNangMax(cauHinhMoi.can_nang_toi_da)) veTatCa();
      caiDat.dangQuet = d.dangQuet;
      caiDat.dangQuetTiktok = d.dangQuetTiktok;
      caiDat.dangQuetDouyin = d.dangQuetDouyin;
      caiDat.dangQuet1688 = d.dangQuet1688;
      taiCaiDat().then(capNhatThanhLuu, function () {});
      if (!locLai) {
        cdTrangThai = { luc: Date.now() };
        capNhatThanhLuu();
        baoNhanh('Đã lưu cài đặt');
        return;
      }
      cdTrangThai = { dang: 'Đang lọc lại danh sách theo điều kiện mới, khoảng 30 giây…' };
      capNhatThanhLuu();
      return goiApi('api/bao-cao', { may: 'ca-hai' }).then(function (kq) {
        var boQua = (kq && kq.boQua) || [];
        baoNhanh(boQua.length ? 'Đã lọc lại. Máy săn ' + boQua.map(function (m) { return TEN_MAY[m]; }).join(', ') + ' đang quét nên xong mới cập nhật' : 'Đã lọc lại, đang mở danh sách mới');
        history.replaceState(null, '', location.pathname + location.search + '#cai-dat');
        setTimeout(function () { location.reload(); }, boQua.length ? 1200 : 0);
      });
    }).catch(function (e) {
      cdTrangThai = { loi: e.message };
      if (/^TikTok/.test(e.message)) doiTabCd('tiktok');
      if (/^Douyin/.test(e.message)) doiTabCd('douyin');
      if (/^1688/.test(e.message)) doiTabCd('1688');
      capNhatThanhLuu();
    });
  }

  // ---------- Trung tâm săn: ngách, từ khóa, chạy liên tục trên một màn ----------
  var td = null;          // trạng thái chạy liên tục (api/tu-dong)
  var ngDl = null;        // ngách đã lưu trên máy (api/ngach)
  var ngSua = null;       // bản đang sửa { ngach, tuKhoaChung }
  var ngGoc = '';
  var ngChon = 0;         // ngách đang mở phần từ khóa
  var ngTrangThai = {};   // { dang, loi, luc }
  var ngLuuCu = '';
  var henTt = 0;
  var ttLoi = '';
  var TEN_MAY_NGAN = { fb: 'Thư viện', tiktok: 'TikTok', douyin: 'Douyin', 1688: '1688' };
  var MAY_TT = [
    { k: 'fb', ten: 'Thư viện QC', icon: 'cot', mau: '#2563eb', mo: function () { return 'Thư viện quảng cáo Facebook · tìm ' + so(ngDl ? soTuKhoaFb(ngDl) : 0) + ' từ khóa của ngách đang bật · không cần nick nên quét nối tiếp, chạy cả giờ ngủ'; } },
    { k: 'douyin', ten: 'Douyin', icon: 'nhac', mau: '#0f172a', mo: function () { return 'Lướt mục 推荐 bằng nick' + nickTt('douyin') + ' · xem kỹ video đúng ngách'; } }
  ];
  var KQ_PHIEN = { xong: 'xong', dung: 'anh dừng', chan: 'bị chặn', loi: 'lỗi', ngat: 'bị ngắt' };

  function nickTt(k) { var d = dlMay(k); return d && d.nick ? ' ' + esc(d.nick) : ''; }
  function soTuKhoaFb(d) {
    var co = {};
    d.ngach.forEach(function (n) { if (n.bat) n.tuKhoa.forEach(function (k) { co[String(k).toLowerCase()] = 1; }); });
    (d.tuKhoaChung || []).forEach(function (k) { co[String(k).toLowerCase()] = 1; });
    return Object.keys(co).length;
  }
  function ngCoSua() { return !!ngSua && JSON.stringify(ngSua) !== ngGoc; }
  function tachDong(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  // 14:05 hôm nay, "14:05 mai", hoặc "14:05 12/12"
  function gioNgan(ms) {
    if (!ms) return '';
    var d = new Date(ms), nay = new Date();
    function hai(n) { return (n < 10 ? '0' : '') + n; }
    var hm = hai(d.getHours()) + ':' + hai(d.getMinutes());
    if (d.toDateString() === nay.toDateString()) return hm;
    if (d.toDateString() === new Date(nay.getTime() + 864e5).toDateString()) return hm + ' mai';
    return hm + ' ' + hai(d.getDate()) + '/' + hai(d.getMonth() + 1);
  }
  function demHangNgach(ma) {
    function dem(ds) { var n = 0; for (var i = 0; i < ds.length; i++) if (ds[i].nganh === ma) n++; return n; }
    return { fb: dem(BAI_L), tiktok: dem(TIK_L), douyin: dem(DY_L), 1688: dem(SP_L) };
  }
  function layJson(duong) {
    return fetch(duong, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('máy chủ báo lỗi ' + r.status); return r.json(); });
  }
  function nhanNgach(d) {
    ngDl = d;
    ngSua = JSON.parse(JSON.stringify({ ngach: d.ngach, tuKhoaChung: d.tuKhoaChung || [] }));
    ngGoc = JSON.stringify(ngSua);
    if (ngChon >= ngSua.ngach.length) ngChon = 0;
  }
  function taiTrungTam() {
    return Promise.all([layJson('api/tu-dong'), ngDl ? null : layJson('api/ngach'), quet.dl ? null : layJson('api/quet')]).then(function (kq) {
      td = kq[0];
      if (kq[1]) nhanNgach(kq[1]);
      if (kq[2] && kq[2].fb) quet.dl = kq[2];
      ttLoi = '';
    });
  }
  function henHoiTt() {
    clearTimeout(henTt);
    if (man !== 'trung-tam' || !QUA_HTTP) return;
    henTt = setTimeout(function () {
      if (document.hidden || man !== 'trung-tam') { henHoiTt(); return; }
      layJson('api/tu-dong').then(function (d) {
        td = d;
        // Máy chủ vừa tự bật một máy săn mà trang chưa biết: hỏi tiến độ ngay
        if (CAC_MAY.some(function (k) { var x = dlMay(k); return d.may[k] && d.may[k].trangThai === 'dang-chay' && !(x && x.dangChay); })) hoiQuet();
        capNhatMayTt();
      }, function () {}).then(henHoiTt);
    }, coMayChay() ? 3000 : 6000);
  }

  function veTrungTam() {
    var el = $('#man-trung-tam');
    ngLuuCu = '';
    if (!QUA_HTTP) {
      el.innerHTML = '<section class="khoi khoi-lon"><div class="khoi-dau"><h2>Trung tâm săn</h2></div><div class="trong-bang cd-ngoai">' +
        '<p>Trung tâm săn điều khiển máy săn trên máy tính này nên cần mở trang qua máy chủ nội bộ: chạy <code>npm run xem</code> rồi vào <a href="http://127.0.0.1:3200/#trung-tam">http://127.0.0.1:3200</a>.</p></div></section>';
      return;
    }
    if (!td || !ngSua) {
      el.innerHTML = '<section class="khoi khoi-lon"><div class="trong-bang">' + (ttLoi
        ? 'Không tải được Trung tâm săn (' + esc(ttLoi) + '). Máy chủ có đang chạy không?<button type="button" class="nut-xoa-loc" id="thu-lai-tt">Thử lại</button>'
        : 'Đang tải Trung tâm săn…') + '</div></section>';
      if (!ttLoi) taiTrungTam().then(function () { if (man === 'trung-tam') { veTrungTam(); veDau(); } }, function (e) { ttLoi = e.message; if (man === 'trung-tam') veTrungTam(); });
      return;
    }
    el.innerHTML =
      '<div class="hang-o-so" id="o-so-tt"></div>' +
      '<div class="hang-tt">' +
        '<section class="khoi tt-khoi-ngach" aria-labelledby="t-tt-ngach" id="tt-ngach"></section>' +
        '<section class="khoi tt-khoi-may" aria-labelledby="t-tt-may" id="tt-may"></section>' +
        '<section class="khoi tt-khoi-tk" aria-labelledby="t-tt-tk" id="tt-tk"></section>' +
      '</div>' +
      '<div class="thanh-luu" id="tt-luu"></div>';
    veMayTt(); veDsNgach(); veTuKhoaTt(); veThanhLuuTt();
    henHoiTt();
    if (!dn) taiDangNhap();
  }

  // Ô số đầu màn
  function veOSoTt() {
    var el = $('#o-so-tt');
    if (!el || !td) return;
    var chay = CAC_MAY.filter(function (k) { var d = dlMay(k); return (d && d.dangChay) || (td.may[k] && td.may[k].trangThai === 'dang-chay'); });
    var phien = CAC_MAY.reduce(function (a, k) { return a + ((td.may[k] && td.may[k].phienHomNay) || 0); }, 0);
    var ke = null;
    if (td.bat) CAC_MAY.forEach(function (k) {
      var s = td.may[k];
      if (s && (s.trangThai === 'nghi' || s.trangThai === 'ngu') && s.den && (!ke || s.den < ke.den)) ke = { den: s.den, k: k };
    });
    var ngBat = ngDl.ngach.filter(function (n) { return n.bat; }).length;
    var tong = BAI_L.length + TIK_L.length + DY_L.length + SP_L.length;
    var ngu = td.gioNgu || [1, 7];
    el.innerHTML =
      kpi({ icon: 'taiLai', mau: td.bat ? '#059669' : '#9ca3af', nen: 'var(--tot-nen)', noi: td.bat, ten: 'Chạy liên tục', giaTri: td.bat ? 'Đang bật' : 'Đang tắt', phu: ngu[0] === ngu[1] ? 'không nghỉ đêm' : 'ngủ ' + ngu[0] + '–' + ngu[1] + ' giờ' }) +
      kpi({ icon: 'tocDo', mau: '#2563eb', ten: 'Máy đang chạy', giaTri: so(chay.length) + '/' + CAC_MAY.length, phu: chay.length ? chay.map(function (k) { return TEN_MAY[k]; }).join(', ') : 'không máy nào' }) +
      kpi({ icon: 'lich', mau: '#7c3aed', ten: 'Phiên kế tiếp', giaTri: ke ? gioNgan(ke.den) : '—', phu: ke ? TEN_MAY[ke.k] + (td.may[ke.k].trangThai === 'ngu' ? ' · sau giờ ngủ' : '') : td.bat ? 'chưa hẹn' : 'chạy liên tục tắt' }) +
      kpi({ icon: 'xong', mau: '#0d9488', ten: 'Phiên hôm nay', giaTri: so(phien), phu: 'cả ' + MAY_TT.length + ' máy săn' }) +
      kpi({ icon: 'lop', mau: '#d97706', ten: 'Ngách săn', giaTri: so(ngBat), phu: so(soTuKhoaFb(ngDl)) + ' từ khóa FB' }) +
      kpi({ icon: 'cup', mau: '#0891b2', ten: 'Hàng đang có', giaTri: so(tong), title: 'Facebook ' + so(BAI_L.length) + ' bài win, TikTok ' + so(TIK_L.length) + ' video, Douyin ' + so(DY_L.length) + ' video, 1688 ' + so(SP_L.length) + ' sản phẩm', phu: 'cả 4 nền tảng' });
  }

  // Khối máy săn: mỗi máy một hàng, bật tự chạy, khoảng nghỉ, trạng thái
  function oGioNgu(i, v) {
    return '<input type="number" class="cd-so" id="td-ngu-' + i + '" data-td-ngu="' + i + '" inputmode="numeric" min="0" max="23" step="1" value="' + v + '" aria-label="Giờ ngủ ' + (i ? 'đến' : 'từ') + ' (giờ)">';
  }
  function hangMayTt(m) {
    var s = td.may[m.k] || {};
    var nghi = s.nghiPhut || [30, 60];
    var d = dlMay(m.k);
    return '<tr data-may-tt="' + m.k + '">' +
      '<td><span class="tt-may-ten" title="' + esc(m.mo()) + '"><span class="tt-may-icon" style="background:' + m.mau + '">' + ic(m.icon) + '</span>' + m.ten + '</span></td>' +
      '<td class="giua"><input type="checkbox" role="switch" class="cong-tac" data-td-may="' + m.k + '"' + (s.bat ? ' checked' : '') + ' aria-label="Cho máy săn ' + m.ten + ' tự chạy liên tục" title="Cho máy săn ' + m.ten + ' tự chạy liên tục"></td>' +
      '<td class="trai"><span class="tt-trang" data-tt-trang="' + m.k + '"></span></td>' +
      '<td class="trai"><span class="tt-lan" data-tt-phu="' + m.k + '"></span></td>' +
      '<td><span class="tt-nghi">' +
        '<input type="number" class="cd-so" data-td-nghi="' + m.k + '" data-i="0" inputmode="numeric" min="' + (m.k === '1688' ? 60 : 0) + '" max="1440" value="' + nghi[0] + '" aria-label="' + m.ten + ': nghỉ ít nhất (phút)">' +
        '<span class="don">–</span>' +
        '<input type="number" class="cd-so" data-td-nghi="' + m.k + '" data-i="1" inputmode="numeric" min="' + (m.k === 'fb' ? 0 : 5) + '" max="1440" value="' + nghi[1] + '" aria-label="' + m.ten + ': nghỉ nhiều nhất (phút)">' +
      '</span></td>' +
      '<td><span class="tt-may-nut" data-tt-nut="' + m.k + '"></span></td>' +
    '</tr>';
  }
  function hangBangTinFb() {
    var s = dn && dn.facebook;
    var da = !!(s && s.daDangNhap);
    return '<tr class="tat"><td><span class="tt-may-ten" title="Lướt bảng tin bằng nick, dừng ở bài “Được tài trợ” để đọc like, bình luận, chia sẻ"><span class="tt-may-icon tt-may-sap">' + ic('lop') + '</span>Bảng tin FB</span></td>' +
      '<td class="giua">—</td><td class="trai"><span class="tt-trang tat">Sắp có</span></td>' +
      '<td class="trai">' + (da ? '<span class="tt-lan">Đang làm</span>' : '<button type="button" class="nut-chu tt-lan" data-den-tai-khoan="1" title="Đăng nhập Facebook ở Cài đặt › Tài khoản">Cần đăng nhập</button>') + '</td>' +
      '<td>—</td><td></td></tr>';
  }
  function veMayTt() {
    var el = $('#tt-may');
    if (!el || !td) return;
    var ngu = td.gioNgu || [1, 7];
    var tongPhien = CAC_MAY.reduce(function (a, k) { return a + ((td.may[k] && td.may[k].phienHomNay) || 0); }, 0);
    var soTu = CAC_MAY.filter(function (k) { return td.may[k] && td.may[k].bat; }).length;
    el.innerHTML =
      '<div class="khoi-dau"><h2 id="t-tt-may">Máy săn<span class="dem">' + so(soTu) + '/4 tự chạy</span></h2>' +
        '<label class="tt-ngu" title="Máy săn dùng nick không mở phiên mới trong giờ này, như người đi ngủ. Thư viện QC không dùng nick nên vẫn chạy. Để 2 số bằng nhau là chạy cả đêm"><span class="don">Giờ ngủ</span>' + oGioNgu(0, ngu[0]) + '<span class="don">–</span>' + oGioNgu(1, ngu[1]) + '<span class="don">giờ</span></label>' +
      '</div>' +
      '<div class="khung-bang"><table class="bang bang-may"><thead><tr>' +
        '<th>Máy săn</th><th class="giua" title="Tự chạy khi bật Chạy liên tục">Tự chạy</th><th class="trai">Trạng thái</th><th class="trai">Lần gần nhất</th>' +
        '<th title="Nghỉ ngẫu nhiên trong khoảng này giữa 2 phiên, như người thật">Nghỉ (phút)</th><th><span class="an-chu">Chạy ngay</span></th>' +
      '</tr></thead><tbody>' + MAY_TT.map(hangMayTt).join('') + hangBangTinFb() + '</tbody>' +
      '<tfoot><tr><td>Tổng ' + MAY_TT.length + ' máy</td><td class="giua">' + so(soTu) + '/' + MAY_TT.length + '</td><td class="trai" colspan="2" data-tt-hom="tong">' + so(tongPhien) + ' phiên hôm nay</td><td></td><td></td></tr></tfoot></table></div>' +
      '<p class="ghi-chu-bang">' + (td.giuMayThuc ? 'Đang giữ máy Mac không ngủ. ' : 'Máy Mac phải bật, máy chủ phải chạy. ') + 'Thư viện QC không dùng nick nên quét nối tiếp, chạy cả giờ ngủ. Máy dùng nick nghỉ giữa 2 phiên như người thật. Bị chặn hay bắt xác minh thì máy đó tự nghỉ 6 tiếng, không tự giải.</p>';
    capNhatMayTt();
  }
  function trangMayTt(k) {
    var s = (td && td.may[k]) || {};
    var d = dlMay(k);
    if (d && d.dangChay) return { lop: 'dang', chu: 'Đang chạy ' + (d.phien ? d.phien.phanTram : 0) + '%' };
    if (s.trangThai === 'dang-chay') return { lop: 'dang', chu: 'Đang chạy' };
    if (d && d.canDangNhap) return { lop: 'cho', chu: 'Chờ', title: 'Chưa đăng nhập ' + TEN_MAY[k] + '. Đăng nhập ở Cài đặt › Tài khoản thì máy này mới chạy được' };
    if (!s.bat) return { lop: 'tat', chu: 'Tắt', title: 'Máy này không tự chạy. Gạt Tự chạy để bật' };
    if (!td.bat) return { lop: 'tat', chu: 'Đang dừng', title: 'Bật Chạy liên tục ở góc trên để máy tự chạy' };
    if (s.trangThai === 'cho') return { lop: 'cho', chu: s.lyDo || 'Đang chờ' };
    if (s.trangThai === 'ngu') return { lop: 'ngu', chu: 'Ngủ tới ' + gioNgan(s.den) };
    if (s.trangThai === 'nghi') return { lop: 'nghi', chu: 'Nghỉ tới ' + gioNgan(s.den) };
    return { lop: 'sap', chu: 'Sắp chạy' };
  }
  function phuMayTt(k) {
    var s = (td && td.may[k]) || {};
    var d = dlMay(k);
    if (d && d.canDangNhap && !d.dangChay) return '<button type="button" class="nut-chu tt-lan" data-den-tai-khoan="1" title="Đăng nhập ' + TEN_MAY[k] + ' ở Cài đặt › Tài khoản">Cần đăng nhập</button>';
    var ngan = '', dai = '';
    if (d && d.dangChay && d.phien) {
      ngan = giaiDoanQuet(k, d.phien) + (d.phien.conLaiGiay ? ' · còn ' + phut(d.phien.conLaiGiay) : '');
      dai = ngan;
    } else if (s.lanCuoi) {
      var lc = s.lanCuoi;
      ngan = (KQ_PHIEN[lc.ketQua] || 'xong') + ' ' + gioNgan(lc.luc);
      dai = 'Phiên trước ' + ngan + (lc.ghiChu && lc.ketQua !== 'xong' ? ': ' + lc.ghiChu : '');
    } else if (d && d.phien && d.phien.ketThuc) {
      ngan = (KQ_PHIEN[d.phien.ketQua] || 'xong') + ' ' + gioNgan(d.phien.ketThuc);
      dai = 'Lần quét trước ' + ngan + (d.phien.ghiChu && d.phien.ketQua !== 'xong' ? ': ' + d.phien.ghiChu : '');
    } else { ngan = 'chưa quét'; dai = 'Chưa quét lần nào'; }
    return '<span title="' + esc(dai) + '">' + esc(ngan.charAt(0).toUpperCase() + ngan.slice(1)) + '</span>';
  }
  function nutMayTt(k) {
    var d = dlMay(k);
    if (d && d.dangChay) return '<button type="button" class="nut-trang nut-vuong-nho" data-tt-dung="' + k + '" title="Dừng phiên đang chạy" aria-label="Dừng ' + TEN_MAY[k] + '">' + ic('dung') + '</button>';
    if (d && d.canDangNhap) return '<button type="button" class="nut-trang nut-vuong-nho" data-den-tai-khoan="1" title="Cần đăng nhập ' + TEN_MAY[k] + ' ở Cài đặt › Tài khoản" aria-label="Đăng nhập ' + TEN_MAY[k] + '">' + ic('khoa') + '</button>';
    var nghi = d && d.nghi;
    return '<button type="button" class="nut-trang nut-vuong-nho" data-tt-chay="' + k + '" aria-label="Chạy ngay ' + TEN_MAY[k] + '"' + (nghi ? ' disabled title="Nick 1688 đang nghỉ tới ' + esc(nghi.den) + ' sau khi bị bắt xác minh"' : ' title="Chạy một phiên ngay, không đợi hết giờ nghỉ"') + '>' +
      ic('phat', 'dac') + '</button>';
  }
  function datNeuKhac(el, html) { if (el && el.getAttribute('data-html') !== html) { el.innerHTML = html; el.setAttribute('data-html', html); } }
  function capNhatMayTt() {
    if (man !== 'trung-tam' || !td) return;
    CAC_MAY.forEach(function (k) {
      var t = trangMayTt(k);
      var e = $('[data-tt-trang="' + k + '"]');
      if (e) { e.className = 'tt-trang ' + t.lop; e.title = t.title || t.chu; datNeuKhac(e, (t.lop === 'dang' ? '<span class="cham-song" aria-hidden="true"></span>' : '') + esc(t.chu)); }
      datNeuKhac($('[data-tt-phu="' + k + '"]'), phuMayTt(k));
      datNeuKhac($('[data-tt-nut="' + k + '"]'), nutMayTt(k));
      var hang = $('[data-may-tt="' + k + '"]');
      if (hang) hang.classList.toggle('tat', !(td.may[k] && td.may[k].bat));
      var hom = $('[data-tt-hom="' + k + '"]');
      if (hom) hom.textContent = so((td.may[k] && td.may[k].phienHomNay) || 0);
    });
    var homTong = $('[data-tt-hom="tong"]');
    if (homTong) homTong.textContent = so(CAC_MAY.reduce(function (a, k) { return a + ((td.may[k] && td.may[k].phienHomNay) || 0); }, 0)) + ' phiên hôm nay';
    var bat = $('#td-bat');
    if (bat) { bat.checked = !!td.bat; bat.disabled = false; }
    veOSoTt();
  }
  function guiTuDong(than, bao) {
    return goiApi('api/tu-dong', than).then(function (d) {
      td = d;
      capNhatMayTt();
      veDau();
      if (bao) baoNhanh(bao);
      if (than.bat) setTimeout(hoiQuet, 1200);
    }, function (e) { baoNhanh(e.message); veMayTt(); veDau(); });
  }
  function chayMayTt(k) {
    goiApi('api/quet', { may: k }).then(function (d) {
      nhanTrangThai(d);
      henHoiQuet();
      baoNhanh('Đã bật máy săn ' + TEN_MAY[k] + ', chạy ngầm trên máy này');
    }, function (e) { baoNhanh(e.message); });
  }
  function dungMayTt(k) {
    if (!window.confirm('Dừng máy săn ' + TEN_MAY[k] + '? Phần đã quét vẫn được giữ.')) return;
    goiApi('api/quet/dung', { may: k }).then(function () { baoNhanh('Đang dừng máy săn ' + TEN_MAY[k]); hoiQuet(); }, function (e) { baoNhanh(e.message); });
  }
  function chayHetTt() {
    var nut = $('#td-chay-het');
    if (nut) nut.disabled = true;
    goiApi('api/tu-dong/chay-het', {}).then(function (d) {
      td = d.trangThai;
      var chu = d.daChay.length ? 'Đã bật ' + d.daChay.map(function (k) { return TEN_MAY[k]; }).join(', ') : 'Không bật thêm máy săn nào';
      if (d.boQua.length) chu += '. ' + d.boQua.map(function (x) { return TEN_MAY[x.may] + ': ' + x.lyDo; }).join('; ');
      baoNhanh(chu);
      hoiQuet();
      capNhatMayTt();
    }, function (e) { baoNhanh(e.message); }).then(function () { if (nut) nut.disabled = false; });
  }

  // Khối ngách: tích để săn, bấm tên để sửa từ khóa
  function veDsNgach() {
    var el = $('#tt-ngach');
    if (!el || !ngSua) return;
    var ds = ngSua.ngach;
    var soBat = ds.filter(function (n) { return n.bat; }).length;
    el.innerHTML =
      '<div class="khoi-dau"><h2 id="t-tt-ngach">Ngách săn<span class="dem">' + so(soBat) + '/' + so(ds.length) + ' đang bật</span></h2>' +
        '<button type="button" class="nut-trang nut-nho" id="ng-them">' + ic('cong') + 'Thêm ngách</button></div>' +
      '<p class="ghi-nho tt-goi-y">Tích để săn · bấm tên để sửa từ khóa</p>' +
      '<ul class="ds-ngach">' + ds.map(function (n, i) {
        var dem = n.ma ? demHangNgach(n.ma) : null;
        var hang = dem ? CAC_MAY.filter(function (k) { return dem[k]; }).map(function (k) { return TEN_MAY_NGAN[k] + ' ' + so(dem[k]); }).join(' · ') : '';
        var ten = n.ten.trim() || 'Ngách chưa đặt tên';
        return '<li class="ngach-muc' + (n.bat ? '' : ' tat') + '"' + (i === ngChon ? ' aria-current="true"' : '') + '>' +
          '<input type="checkbox" data-ng-bat="' + i + '"' + (n.bat ? ' checked' : '') + ' aria-label="Săn ngách ' + esc(ten) + '">' +
          '<button type="button" class="ngach-chon" data-ng-chon="' + i + '" aria-label="Sửa từ khóa ngách ' + esc(ten) + '">' +
            '<i class="cham-mau" style="background:' + (MAU_COT[n.mau] || '#94a3b8') + '" aria-hidden="true"></i>' +
            '<span class="ngach-chu"><span class="ngach-ten"><span>' + esc(ten) + '</span>' + (n.coSan ? '' : '<span class="nhan trong">tự thêm</span>') + '</span>' +
              '<span class="ngach-so">' + so(n.tuKhoa.length) + ' từ khóa' + (hang ? ' · ' + hang : '') + '</span></span>' +
            ic('phai') +
          '</button></li>';
      }).join('') + '</ul>';
  }
  function veTuKhoaTt() {
    var el = $('#tt-tk');
    if (!el || !ngSua) return;
    var n = ngSua.ngach[ngChon];
    if (!n) { el.innerHTML = ''; return; }
    el.innerHTML =
      '<div class="khoi-dau"><h2 id="t-tt-tk">Từ khóa ngách<span class="dem" id="ng-dem">' + so(n.tuKhoa.length) + '</span></h2>' +
        (n.coSan ? '<span class="ghi-nho">ngách có sẵn, chỉ tắt được</span>' : '<button type="button" class="nut-trang nut-nho" id="ng-xoa">' + ic('thung') + 'Xóa ngách</button>') + '</div>' +
      '<div class="tt-o"><label class="cd-nhan" for="ng-ten">Tên ngách</label>' +
        '<input type="text" id="ng-ten" class="cd-chu-o" maxlength="40" autocomplete="off" placeholder="Ví dụ: Đồ câu cá" value="' + esc(n.ten) + '"></div>' +
      '<div class="tt-o tt-o-tk"><label class="cd-nhan" for="ng-tk">Từ khóa</label>' +
        '<p class="cd-goi-y" id="ng-tk-gy" title="Facebook tìm từng từ khóa trong Thư viện quảng cáo. Douyin dùng chúng để nhận ra hàng của ngách.' + (n.coSan ? ' Ngách có sẵn còn có bộ từ nhận diện riêng.' : '') + '">Mỗi dòng một từ, gõ như khách tìm. Thêm từ tiếng Trung để Douyin, 1688 nhận ra tốt hơn.</p>' +
        '<textarea id="ng-tk" class="cd-tk" spellcheck="false" aria-describedby="ng-tk-gy" placeholder="máy câu cá&#10;cần câu carbon&#10;钓鱼竿">' + esc(n.tuKhoa.join('\n')) + '</textarea></div>' +
      '<div class="tt-o"><label class="cd-nhan" for="ng-chung">Từ khóa chung <span class="cd-dem" id="ng-dem-chung">' + so(ngSua.tuKhoaChung.length) + '</span></label>' +
        '<p class="cd-goi-y" id="ng-chung-gy">Chỉ Facebook dùng, ví dụ “kiểm tra hàng trước khi thanh toán”.</p>' +
        '<textarea id="ng-chung" class="cd-ds" rows="3" spellcheck="false" aria-describedby="ng-chung-gy">' + esc(ngSua.tuKhoaChung.join('\n')) + '</textarea></div>';
  }
  function veThanhLuuTt() {
    var el = $('#tt-luu');
    if (!el || !ngSua) return;
    var sua = ngCoSua(), ban = !!ngTrangThai.dang;
    var chay = CAC_MAY.filter(function (m) { var d = dlMay(m); return d && d.dangChay; });
    var chu = ngTrangThai.dang ? '<span class="cham-song" aria-hidden="true"></span>' + ngTrangThai.dang
      : ngTrangThai.loi ? '<span class="cd-loi">' + ic('canhBao') + esc(ngTrangThai.loi) + '</span>'
      : sua ? 'Ngách, từ khóa có thay đổi chưa lưu'
      : ngTrangThai.luc ? '<span class="cd-xong">' + ic('xong') + 'Đã lưu lúc ' + gioPhut(ngTrangThai.luc) + '. Máy săn dùng từ phiên sau</span>'
      : 'Máy săn, giờ nghỉ đổi là lưu ngay. Ngách, từ khóa bấm Lưu.';
    var html = '<p class="tl-chu" role="status">' + chu + '</p>' +
      '<div class="tl-nut">' +
        '<button type="button" class="nut-trang" id="ng-hoan-tac"' + (!sua || ban ? ' disabled' : '') + '>Hoàn tác</button>' +
        '<button type="button" class="nut-trang" id="ng-luu"' + (!sua || ban ? ' disabled' : '') + '>Lưu</button>' +
        '<button type="button" class="nut-trang nut-den" id="ng-luu-loc"' + (ban || chay.length === CAC_MAY.length ? ' disabled' : '') +
          ' title="Lưu rồi xếp lại hàng đã săn vào ngách theo từ khóa mới, khoảng 30 giây. Máy săn đang chạy thì xong phiên mới cập nhật">' +
          ic('taiLai') + 'Lưu & lọc lại danh sách</button>' +
      '</div>';
    if (html !== ngLuuCu) { el.innerHTML = html; ngLuuCu = html; }
  }
  function suaNgach() {
    if (ngTrangThai.loi || ngTrangThai.luc) ngTrangThai = {};
    veDsNgach(); veThanhLuuTt();
  }
  function themNgach() {
    if (ngSua.ngach.length >= 40) { baoNhanh('Tối đa 40 ngách'); return; }
    var dung = {};
    ngSua.ngach.forEach(function (n) { dung[n.mau] = (dung[n.mau] || 0) + (n.bat ? 10 : 1); }); // tránh màu của ngách đang bật
    var mau = Object.keys(MAU_COT).sort(function (a, b) { return (dung[a] || 0) - (dung[b] || 0); })[0];
    ngSua.ngach.push({ ma: '', ten: '', bat: true, coSan: false, mau: mau, tuKhoa: [] });
    ngChon = ngSua.ngach.length - 1;
    suaNgach(); veTuKhoaTt();
    var o = $('#ng-ten');
    if (o) { o.focus(); if (laDienThoai.matches) o.scrollIntoView({ block: 'center' }); }
  }
  function xoaNgach() {
    var n = ngSua.ngach[ngChon];
    if (!n || n.coSan) return;
    if (!window.confirm('Xóa ngách “' + (n.ten.trim() || 'chưa đặt tên') + '”? Hàng đã săn của ngách này về mục Khác sau khi lọc lại danh sách.')) return;
    ngSua.ngach.splice(ngChon, 1);
    ngChon = Math.max(0, ngChon - 1);
    suaNgach(); veTuKhoaTt();
  }
  function kiemNgach() {
    var ds = ngSua.ngach;
    for (var i = 0; i < ds.length; i++) if (!ds[i].ten.trim()) return { i: i, o: '#ng-ten', chu: 'Ngách thứ ' + (i + 1) + ' chưa có tên' };
    if (!ds.some(function (n) { return n.bat; })) return { chu: 'Bật ít nhất 1 ngách' };
    for (var j = 0; j < ds.length; j++) {
      if (ds[j].bat && !ds[j].coSan && !ds[j].tuKhoa.length) return { i: j, o: '#ng-tk', chu: 'Ngách “' + ds[j].ten.trim() + '” cần ít nhất 1 từ khóa để máy nhận ra hàng của ngách' };
    }
    if (!soTuKhoaFb(ngSua)) return { o: '#ng-tk', chu: 'Facebook cần ít nhất 1 từ khóa: thêm từ khóa cho ngách đang bật' };
    return null;
  }
  function luuNgach(locLai) {
    var loi = kiemNgach();
    if (loi) {
      ngTrangThai = { loi: loi.chu };
      if (loi.i != null && loi.i !== ngChon) { ngChon = loi.i; veDsNgach(); veTuKhoaTt(); }
      veThanhLuuTt();
      if (loi.o && $(loi.o)) $(loi.o).focus();
      return;
    }
    ngTrangThai = { dang: 'Đang lưu…' };
    veThanhLuuTt();
    goiApi('api/ngach', ngSua).then(function (d) {
      var tenNgan = {};
      (ngDl.coSan || []).forEach(function (c) { tenNgan[c.ma] = c.tenNgan; });
      nhanNgach({ ngach: d.ngach, tuKhoaChung: d.tuKhoaChung, coSan: ngDl.coSan });
      napNgach(d.ngach.map(function (n) { return { ma: n.ma, ten: n.ten, tenNgan: tenNgan[n.ma] || n.ten, mau: n.mau, bat: n.bat }; }));
      if (caiDat) caiDat.soTuKhoaFb = soTuKhoaFb(ngDl);
      if (!locLai) {
        ngTrangThai = { luc: Date.now() };
        veDsNgach(); veTuKhoaTt(); veThanhLuuTt(); veMayTt(); veDau();
        baoNhanh('Đã lưu ngách và từ khóa');
        return;
      }
      ngTrangThai = { dang: 'Đang lọc lại danh sách theo ngách mới, khoảng 30 giây…' };
      veThanhLuuTt();
      return goiApi('api/bao-cao', { may: 'ca-hai' }).then(function (kq) {
        var boQua = (kq && kq.boQua) || [];
        baoNhanh(boQua.length ? 'Đã lọc lại. Máy săn ' + boQua.map(function (m) { return TEN_MAY[m]; }).join(', ') + ' đang quét nên xong mới cập nhật' : 'Đã lọc lại, đang mở danh sách mới');
        history.replaceState(null, '', location.pathname + location.search + '#trung-tam');
        setTimeout(function () { location.reload(); }, boQua.length ? 1600 : 0);
      });
    }).catch(function (e) {
      ngTrangThai = { loi: e.message };
      veThanhLuuTt();
    });
  }

  // ---------- Chuyển màn hình ----------
  function hienMan() {
    $('#man-tong-quan').hidden = man !== 'tong-quan';
    $('#man-video').hidden = man !== 'video';
    $('#man-kho').hidden = man !== 'kho';
    $('#man-nhap-tay').hidden = man !== 'nhap-tay';
    $('#man-tiktok').hidden = man !== 'tiktok';
    $('#man-douyin').hidden = man !== 'douyin';
    $('#man-1688').hidden = man !== '1688';
    $('#man-cai-dat').hidden = man !== 'cai-dat';
    $('#man-trung-tam').hidden = man !== 'trung-tam';
    if (man !== 'trung-tam') clearTimeout(henTt);
    veDau();
    if (man === 'video') { soVideoHien = VIDEO_MOI_LAN; veVideo(); }
    else if (man === 'tiktok') { soTikHien = TIK_MOI_LAN; veManTiktok(); }
    else if (man === 'douyin') { soDyHien = DY_MOI_LAN; veManDouyin(); }
    else if (man === '1688') { soSpHien = SP_MOI_LAN; veMan1688(); }
    else if (man === 'cai-dat') { if (!caiDat || !$('#man-cai-dat .luoi-cd')) veCaiDat(); else apTabCd(); }
    else if (man === 'trung-tam') veTrungTam();
    else if (man === 'kho') veKho();
    else if (man === 'nhap-tay') veNhapTay();
    else veBai();
  }
  function chuyenMan(k, tuLichSu) {
    if (k === man) return;
    if (dangMo) dongNgan();
    if (quet.mo) dongBangQuet();
    dungVideo();
    // Vào cài đặt từ màn TikTok thì mở sẵn tab TikTok
    if (k === 'cai-dat') tabCd = man === 'douyin' ? man : 'fb';
    man = k;
    if (k === 'tiktok' || k === 'douyin') ghiLuu(KHOA_MAN_TD, k);
    if (!tuLichSu) history.pushState(null, '', k === 'tong-quan' ? location.pathname + location.search : '#' + k);
    hienMan();
    window.scrollTo(0, 0);
  }

  // ---------- Vẽ ----------
  // Mở trang: lấy mức cân nặng đang lưu ở máy chủ (cài đặt có thể đổi ở cửa sổ khác)
  setTimeout(function () {
    taiCaiDat().then(function (d) { if (d && d.cauHinh && datCanNangMax(d.cauHinh.can_nang_toi_da)) veTatCa(); }, function () {});
  }, 0);
  function veTatCa() {
    apNguong(); apNguongTik(); apNguongDy(); apNguongSp();
    veDau(); veOSo(); veNgay(); vePage(); veTuKhoa(); veBai();
    if (man === 'video') giuVideo('#man-video', veVideo);
    if (man === 'tiktok') giuVideo('#man-tiktok', veManTiktok);
    if (man === 'douyin') giuVideo('#man-douyin', veManDouyin);
    if (man === '1688') veMan1688();
  }
  function cuonToiBang() { if (laDienThoai.matches && man === 'tong-quan') $('#khoi-bai').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function doiLoc() { soHien = MOI_LAN; luuLoc(); veBai(); }
  function doiLocVd() { soVideoHien = VIDEO_MOI_LAN; luuLocVd(); giuVideo('#man-video', veVideo); }

  // ---------- Sự kiện ----------
  document.addEventListener('click', function (e) {
    var t = e.target, n;
    // Bảng quét: bấm ra ngoài thì đóng
    if (quet.mo && !t.closest('#bang-quet') && !t.closest('#nut-quet') && !t.closest('[data-mo-quet]')) dongBangQuet();
    if (t.closest('#tai-lai') || t.closest('[data-tai-lai]')) { location.reload(); return; }
    if ((n = t.closest('[data-man]'))) { chuyenMan(n.getAttribute('data-man')); return; }
    // Lọc bằng biểu đồ, bảng nhóm, danh sách tỷ trọng (TikTok, Douyin, 1688): bấm lại để bỏ
    if ((n = t.closest('[data-loc-may]'))) {
      var lm = n.getAttribute('data-loc-may'), lk = n.getAttribute('data-loc-k'), lg = n.getAttribute('data-gt');
      var lst = stMay(lm), lv = lk === 'nhom' ? lg : Number(lg);
      lst[lk] = lst[lk] === lv ? (lk === 'nhom' ? '' : -1) : lv;
      doiLocMay(lm);
      if (lst[lk] !== '' && lst[lk] !== -1 && laDienThoai.matches) $('#khoi-' + lm).scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if ((n = t.closest('[data-bo-may]'))) {
      var bm = n.getAttribute('data-bo-may'), bk = n.getAttribute('data-loc-k');
      stMay(bm)[bk] = bk === 'nhom' ? '' : -1;
      doiLocMay(bm);
      return;
    }
    if ((n = t.closest('[data-xoa-loc-may]'))) {
      var xm = n.getAttribute('data-xoa-loc-may'), xs = stMay(xm);
      xs.khoang = -1; xs.k2 = -1; xs.nhom = ''; xs.dau = false; xs.tim = ''; xs.nganh = 'tat-ca';
      if (xm === '1688') xs.gia = 'tat-ca'; else xs.nhan = 'tat-ca';
      doiLocMay(xm);
      return;
    }
    if ((n = t.closest('th[data-xep-may]'))) {
      var sm = n.getAttribute('data-xep-may');
      stMay(sm).xep = n.getAttribute('data-k');
      doiLocMay(sm);
      return;
    }
    if ((n = t.closest('[data-nhom-vd][data-tat-ca]'))) { vd.nguon = 'tat-ca'; vd.nganh = 'tat-ca'; vd.nuoc = 'tat-ca'; vd.dau = false; vd.tim = ''; doiLocVd(); return; }
    if ((n = t.closest('[data-nhom-vd]'))) { vd[n.getAttribute('data-nhom-vd')] = n.getAttribute('data-gt'); doiLocVd(); return; }
    if ((n = t.closest('[data-bat-vd]'))) { var kv = n.getAttribute('data-bat-vd'); vd[kv] = !vd[kv]; doiLocVd(); return; }
    if (t.closest('#xoa-loc-vd')) { vd.nguon = 'tat-ca'; vd.nganh = 'tat-ca'; vd.nuoc = 'tat-ca'; vd.dau = false; vd.tim = ''; doiLocVd(); return; }
    if ((n = t.closest('[data-mo-quet]'))) {
      var mq = n.getAttribute('data-mo-quet');
      if (quet.mo && quet.may === mq) dongBangQuet(); else moBangQuet(mq, n.closest('.thanh-ben') ? 'tb' : 'dau');
      return;
    }
    if ((n = t.closest('#nut-quet'))) {
      var mn = n.getAttribute('data-may') || mayCuaMan();
      if (quet.mo && quet.may === mn) dongBangQuet(); else moBangQuet(mn, 'dau');
      return;
    }
    if (t.closest('#dong-quet')) { dongBangQuet(); return; }
    if (t.closest('#bat-dau-quet')) { batDauQuet(); return; }
    if ((n = t.closest('#dung-quet'))) { dungQuet(n.hasAttribute('data-ngay')); return; }
    if ((n = t.closest('[data-tab-cd]'))) { doiTabCd(n.getAttribute('data-tab-cd')); return; }
    if (t.closest('[data-den-tai-khoan]')) {
      if (quet.mo) dongBangQuet();
      if (man !== 'cai-dat') chuyenMan('cai-dat');
      doiTabCd('tai-khoan');
      return;
    }
    if ((n = t.closest('[data-dn]'))) { lenhDangNhap(n.getAttribute('data-nen'), n.getAttribute('data-dn')); return; }
    if (t.closest('#td-chay-het')) { chayHetTt(); return; }
    if ((n = t.closest('[data-tt-chay]'))) { chayMayTt(n.getAttribute('data-tt-chay')); return; }
    if ((n = t.closest('[data-tt-dung]'))) { dungMayTt(n.getAttribute('data-tt-dung')); return; }
    if ((n = t.closest('[data-ng-chon]'))) { ngChon = Number(n.getAttribute('data-ng-chon')); veDsNgach(); veTuKhoaTt(); return; }
    if (t.closest('#ng-them')) { themNgach(); return; }
    if (t.closest('#ng-xoa')) { xoaNgach(); return; }
    if (t.closest('#ng-luu')) { luuNgach(false); return; }
    if (t.closest('#ng-luu-loc')) { luuNgach(true); return; }
    if (t.closest('#ng-hoan-tac')) { nhanNgach(ngDl); ngTrangThai = {}; veDsNgach(); veTuKhoaTt(); veThanhLuuTt(); return; }
    if (t.closest('#thu-lai-tt')) { ttLoi = ''; veTrungTam(); return; }
    if ((n = t.closest('[data-phat]'))) { phatVideo(n.getAttribute('data-phat'), n.closest('[data-khung]')); return; }
    if ((n = t.closest('[data-mo]'))) { moNgan(n.getAttribute('data-mo')); return; }
    if (t.closest('#hien-them-video')) { soVideoHien += VIDEO_MOI_LAN; giuVideo('#man-video', veLuoiVideo); return; }
    if (t.closest('#hien-them-tiktok')) { soTikHien += TIK_MOI_LAN; giuVideo('#khoi-tiktok', veLuoiTiktok); return; }
    if (t.closest('#hien-them-douyin')) { soDyHien += DY_MOI_LAN; giuVideo('#khoi-douyin', veLuoiDouyin); return; }
    if (t.closest('#hien-them-1688')) { soSpHien += SP_MOI_LAN; veLuoi1688(); return; }
    if (t.closest('#cd-luu')) { luuCaiDat(false); return; }
    if (t.closest('#cd-luu-loc')) { luuCaiDat(true); return; }
    if (t.closest('#cd-hoan-tac')) { cdTrangThai = {}; veCaiDat(); baoNhanh('Đã hoàn tác về bản đã lưu'); return; }
    if (t.closest('#thu-lai-cd')) { caiDat = null; veCaiDat(); return; }
    if ((n = t.closest('[data-nhom-tik][data-tat-ca]'))) { tk.nhan = 'tat-ca'; tk.nganh = 'tat-ca'; tk.dau = false; tk.tim = ''; doiLocTik(); return; }
    if ((n = t.closest('[data-nhom-tik]'))) { tk[n.getAttribute('data-nhom-tik')] = n.getAttribute('data-gt'); doiLocTik(); return; }
    if ((n = t.closest('[data-bat-tik]'))) { var kt = n.getAttribute('data-bat-tik'); tk[kt] = !tk[kt]; doiLocTik(); return; }
    if ((n = t.closest('[data-khong-sp]'))) {
      if (n.getAttribute('data-khong-sp') === 'tiktok') { tk.hienKhong = !tk.hienKhong; soTikHien = TIK_MOI_LAN; luuLocTik(); apNguongTik(); veDau(); giuVideo('#man-tiktok', veManTiktok); }
      else { dy.hienKhong = !dy.hienKhong; soDyHien = DY_MOI_LAN; luuLocDy(); apNguongDy(); veDau(); giuVideo('#man-douyin', veManDouyin); }
      return;
    }
    if (t.closest('#xoa-loc-tik')) { tk.nhan = 'tat-ca'; tk.nganh = 'tat-ca'; tk.dau = false; tk.tim = ''; doiLocTik(); return; }
    if ((n = t.closest('[data-nhom-dy][data-tat-ca]'))) { dy.nhan = 'tat-ca'; dy.nganh = 'tat-ca'; dy.dau = false; dy.tim = ''; doiLocDy(); return; }
    if ((n = t.closest('[data-nhom-dy]'))) { dy[n.getAttribute('data-nhom-dy')] = n.getAttribute('data-gt'); doiLocDy(); return; }
    if ((n = t.closest('[data-bat-dy]'))) { var kd = n.getAttribute('data-bat-dy'); dy[kd] = !dy[kd]; doiLocDy(); return; }
    if (t.closest('#xoa-loc-dy')) { dy.nhan = 'tat-ca'; dy.nganh = 'tat-ca'; dy.dau = false; dy.tim = ''; doiLocDy(); return; }
    if ((n = t.closest('[data-nhom-sp]'))) { sp[n.getAttribute('data-nhom-sp')] = n.getAttribute('data-gt'); doiLocSp(); return; }
    if ((n = t.closest('[data-bat-sp]'))) { var ks = n.getAttribute('data-bat-sp'); sp[ks] = !sp[ks]; doiLocSp(); return; }
    if (t.closest('#xoa-loc-sp')) { sp.nganh = 'tat-ca'; sp.gia = 'tat-ca'; sp.dau = false; sp.tim = ''; doiLocSp(); return; }
    if (t.closest('[data-nhom][data-tat-ca]')) {
      tt.nhan = 'tat-ca'; tt.nganh = 'tat-ca'; tt.nuoc = 'tat-ca'; tt.dau = false; tt.tim = ''; tt.pageId = ''; tt.tuKhoa = ''; tt.khoang = -1;
      veNgay(); vePage(); veTuKhoa(); doiLoc();
      return;
    }
    if ((n = t.closest('[data-nhom]'))) { tt[n.getAttribute('data-nhom')] = n.getAttribute('data-gt'); doiLoc(); return; }
    if ((n = t.closest('[data-bat]'))) { var k = n.getAttribute('data-bat'); tt[k] = !tt[k]; doiLoc(); return; }
    if ((n = t.closest('[data-bo]'))) {
      var bo = n.getAttribute('data-bo');
      tt[bo] = bo === 'khoang' ? -1 : '';
      doiLoc();
      if (bo === 'pageId') vePage(); else if (bo === 'tuKhoa') veTuKhoa(); else veNgay();
      return;
    }
    if (t.closest('#xoa-loc') || t.closest('#xoa-loc-2')) {
      tt.nhan = 'tat-ca'; tt.nganh = 'tat-ca'; tt.nuoc = 'tat-ca'; tt.dau = false; tt.tim = ''; tt.pageId = ''; tt.tuKhoa = ''; tt.khoang = -1;
      veNgay(); vePage(); veTuKhoa(); doiLoc();
      return;
    }
    if (t.closest('#hien-them')) { soHien += MOI_LAN; veThanBai(); return; }
    if ((n = t.closest('th[data-xep]'))) {
      var c = n.getAttribute('data-xep');
      if (tt.xep === c) tt.giam = !tt.giam; else { tt.xep = c; tt.giam = true; }
      luuLoc(); veThanBai();
      return;
    }
    if ((n = t.closest('th[data-xep-page]'))) {
      var cp = n.getAttribute('data-xep-page');
      if (xepPage.k === cp) xepPage.giam = !xepPage.giam; else { xepPage.k = cp; xepPage.giam = true; }
      vePage();
      return;
    }
    if ((n = t.closest('[data-loc-page]'))) {
      var pid = n.getAttribute('data-loc-page');
      tt.pageId = tt.pageId === pid ? '' : pid;
      doiLoc(); vePage(); if (tt.pageId) cuonToiBang();
      return;
    }
    if ((n = t.closest('[data-tu-khoa]'))) {
      var tuK = n.getAttribute('data-tu-khoa');
      tt.tuKhoa = tt.tuKhoa === tuK ? '' : tuK;
      doiLoc(); veTuKhoa(); if (tt.tuKhoa) cuonToiBang();
      return;
    }
    if ((n = t.closest('[data-khoang]'))) {
      var kh = Number(n.getAttribute('data-khoang'));
      tt.khoang = tt.khoang === kh ? -1 : kh;
      doiLoc(); veNgay(); if (tt.khoang >= 0) cuonToiBang();
      return;
    }
    if ((n = t.closest('[data-dau]'))) { batTatDau(n.getAttribute('data-dau')); return; }
    if ((n = t.closest('[data-lam-video]'))) { moHopDuyet(n.getAttribute('data-lam-video')); return; }
    if ((n = t.closest('[data-tai-lai-tay]'))) { taiLaiTay(n.getAttribute('data-tai-lai-tay')); return; }
    if ((n = t.closest('[data-xoa-tay]'))) { xoaVideoTay(n.getAttribute('data-xoa-tay')); return; }
    if (t.closest('#dong-ngan') || t.closest('#man-che')) { dongNgan(); return; }
    if (t.closest('#gui-team')) { var b = timMuc(dangMo); if (b) guiTeam(b); return; }
    if (t.closest('#xem-them')) {
      var p = $('#noi-dung');
      var gon = p.classList.toggle('gon');
      t.closest('#xem-them').textContent = gon ? 'Xem toàn bộ' : 'Thu gọn';
      return;
    }
    if (t.closest('a')) return;
    if ((n = t.closest('.khung-bang tbody tr[data-id]'))) { moNgan(n.getAttribute('data-id')); }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'td-bat') {
      guiTuDong({ bat: t.checked }, t.checked ? 'Đã bật chạy liên tục. Các máy săn lần lượt chạy trong vài phút tới' : 'Đã tắt chạy liên tục. Máy đang chạy dở vẫn chạy hết phiên này');
      return;
    }
    if (t.hasAttribute && t.hasAttribute('data-td-may')) {
      var kM = t.getAttribute('data-td-may'), oM = {};
      oM[kM] = { bat: t.checked };
      guiTuDong({ may: oM }, t.checked ? 'Máy săn ' + TEN_MAY[kM] + ' sẽ tự chạy liên tục' : 'Máy săn ' + TEN_MAY[kM] + ' thôi tự chạy');
      return;
    }
    if (t.hasAttribute && t.hasAttribute('data-td-nghi')) {
      var kN = t.getAttribute('data-td-nghi');
      var oN = document.querySelectorAll('[data-td-nghi="' + kN + '"]');
      var a = Number(oN[0].value), b = Number(oN[1].value), toi = kN === '1688' ? 60 : 0;
      var toiDa = kN === 'fb' ? 0 : 5;
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < toi || b < toiDa || b > 1440 || a > b) {
        baoNhanh(TEN_MAY[kN] + ': nghỉ giữa 2 phiên từ ' + (toi || toiDa) + ' đến 1440 phút, số đầu không lớn hơn số sau' + (kN === '1688' ? '. 1688 nghỉ ít hơn 60 phút dễ bị bắt xác minh' : ''));
        veMayTt();
        return;
      }
      var oNg = {};
      oNg[kN] = { nghi_phut: [a, b] };
      guiTuDong({ may: oNg }, TEN_MAY[kN] + (b === 0 ? ': quét xong chạy lượt mới ngay, không nghỉ' : ': nghỉ ' + a + '–' + b + ' phút giữa 2 phiên'));
      return;
    }
    if (t.hasAttribute && t.hasAttribute('data-td-ngu')) {
      var g0 = Number($('#td-ngu-0').value), g1 = Number($('#td-ngu-1').value);
      if (![g0, g1].every(function (x) { return Number.isInteger(x) && x >= 0 && x <= 23; })) { baoNhanh('Giờ ngủ: nhập giờ từ 0 đến 23'); veMayTt(); return; }
      guiTuDong({ gio_ngu: [g0, g1] }, g0 === g1 ? 'Máy săn chạy cả đêm, không nghỉ ngủ' : 'Máy săn nghỉ từ ' + g0 + ' giờ đến ' + g1 + ' giờ');
      return;
    }
    if (t.hasAttribute && t.hasAttribute('data-ng-bat')) {
      ngSua.ngach[Number(t.getAttribute('data-ng-bat'))].bat = t.checked;
      suaNgach();
      return;
    }
    if (t.id === 'xep-video') { vd.xep = t.value; doiLocVd(); return; }
    if (t.id === 'loc-nuoc-vd') { vd.nuoc = t.value; doiLocVd(); return; }
    if (t.id === 'loc-nuoc') { tt.nuoc = t.value; doiLoc(); return; }
    if (t.name === 'kieu-quet') { quet.kieu = t.value; return; }
    if (t.closest && t.closest('#man-cai-dat')) {
      if (t.classList.contains('cong-tac')) {
        var hang = t.closest('.hang-cd');
        var so2 = hang.querySelectorAll('input[type="number"]');
        if (so2.length) {
          hang.classList.toggle('tat', !t.checked);
          for (var i = 0; i < so2.length; i++) so2[i].disabled = !t.checked;
        }
      }
      if (cdTrangThai.loi || cdTrangThai.luc) cdTrangThai = {};
      capNhatUocTinh(); capNhatThanhLuu();
      return;
    }
    if (t.id === 'nguong-nb') {
      tt.nguong = Number(t.value) || NB_GOC;
      apNguong();
      if (tt.pageId && !PAGE_L.some(function (p) { return p.id === tt.pageId; })) tt.pageId = '';
      soHien = MOI_LAN; luuLoc(); veTatCa();
      return;
    }
    if (t.id === 'nguong-like-tik') {
      tk.nguong = Number(t.value) || LIKE_GOC_TIK;
      soTikHien = TIK_MOI_LAN; luuLocTik(); apNguongTik(); veDau(); giuVideo('#man-tiktok', veManTiktok);
      return;
    }
    if (t.id === 'xep-tiktok') {
      tk.xep = t.value; soTikHien = TIK_MOI_LAN; luuLocTik();
      giuVideo('#khoi-tiktok', veTiktok);
      return;
    }
    if (t.id === 'nguong-like-dy') {
      dy.nguong = Number(t.value) || LIKE_GOC_DY;
      soDyHien = DY_MOI_LAN; luuLocDy(); apNguongDy(); veDau(); giuVideo('#man-douyin', veManDouyin);
      return;
    }
    if (t.id === 'xep-douyin') {
      dy.xep = t.value; soDyHien = DY_MOI_LAN; luuLocDy();
      giuVideo('#khoi-douyin', veDouyin);
      return;
    }
    if (t.id === 'nguong-ban-sp') {
      sp.nguong = Number(t.value) || BAN_GOC_SP;
      soSpHien = SP_MOI_LAN; luuLocSp(); apNguongSp(); veDau(); veMan1688();
      return;
    }
    if (t.id === 'xep-1688') {
      sp.xep = t.value; soSpHien = SP_MOI_LAN; luuLocSp();
      ve1688();
      return;
    }
  });

  var henTim = null;
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'ng-ten' && ngSua && ngSua.ngach[ngChon]) { ngSua.ngach[ngChon].ten = t.value; suaNgach(); return; }
    if (t.id === 'ng-tk' && ngSua && ngSua.ngach[ngChon]) {
      ngSua.ngach[ngChon].tuKhoa = tachDong(t.value);
      $('#ng-dem').textContent = so(ngSua.ngach[ngChon].tuKhoa.length);
      suaNgach();
      return;
    }
    if (t.id === 'ng-chung' && ngSua) {
      ngSua.tuKhoaChung = tachDong(t.value);
      $('#ng-dem-chung').textContent = so(ngSua.tuKhoaChung.length);
      suaNgach();
      return;
    }
    if (t.closest && t.closest('#man-cai-dat')) {
      if (t.getAttribute('data-loai') === 'ds') {
        var dem = $('[data-dem-ds="' + t.id + '"]');
        if (dem) dem.textContent = so(t.value.split('\n').filter(function (x) { return x.trim(); }).length);
      }
      if (cdTrangThai.loi || cdTrangThai.luc) cdTrangThai = {};
      capNhatUocTinh(); capNhatThanhLuu();
      return;
    }
    if (t.id === 'o-tim-tiktok') {
      tk.tim = t.value;
      clearTimeout(henTim);
      henTim = setTimeout(function () {
        soTikHien = TIK_MOI_LAN;
        giuVideo('#khoi-tiktok', veLuoiTiktok);
        var dNhan = demTik('nhan', function (b) { return b.nhan; });
        var dNganh = demTik('nganh', function (b) { return b.nganh; });
        var cacT = $('#khoi-tiktok').querySelectorAll('[data-dem-tik]');
        for (var i = 0; i < cacT.length; i++) {
          var p = cacT[i].getAttribute('data-dem-tik').split(':');
          cacT[i].textContent = so((p[0] === 'nhan' ? dNhan : dNganh)[p[1]] || 0);
        }
      }, 120);
      return;
    }
    if (t.id === 'o-tim-douyin') {
      dy.tim = t.value;
      clearTimeout(henTim);
      henTim = setTimeout(function () {
        soDyHien = DY_MOI_LAN;
        giuVideo('#khoi-douyin', veLuoiDouyin);
        var dNhan = demDy('nhan', function (b) { return b.nhan; });
        var dNganh = demDy('nganh', function (b) { return b.nganh; });
        var cacD = $('#khoi-douyin').querySelectorAll('[data-dem-dy]');
        for (var i = 0; i < cacD.length; i++) {
          var p = cacD[i].getAttribute('data-dem-dy').split(':');
          cacD[i].textContent = so((p[0] === 'nhan' ? dNhan : dNganh)[p[1]] || 0);
        }
      }, 120);
      return;
    }
    if (t.id === 'o-tim-1688') {
      sp.tim = t.value;
      clearTimeout(henTim);
      henTim = setTimeout(function () {
        soSpHien = SP_MOI_LAN;
        veLuoi1688();
        var dem = { nganh: demSp('nganh', function (b) { return b.nganh; }), gia: demSp('gia', mucGia) };
        var cacS = $('#khoi-1688').querySelectorAll('[data-dem-sp]');
        for (var i = 0; i < cacS.length; i++) {
          var p = cacS[i].getAttribute('data-dem-sp').split(':');
          cacS[i].textContent = so(dem[p[0]][p[1]] || 0);
        }
      }, 120);
      return;
    }
    if (t.id === 'o-tim-video') {
      vd.tim = t.value;
      clearTimeout(henTim);
      henTim = setTimeout(function () {
        soVideoHien = VIDEO_MOI_LAN;
        giuVideo('#man-video', veLuoiVideo);
        var dem = { nguon: demVd('nguon', nguonVd), nganh: demVd('nganh', function (b) { return b.nganh; }), nuoc: demVd('nuoc', nuocCua) };
        var cacV = $('#khoi-video').querySelectorAll('[data-dem-vd]');
        for (var i = 0; i < cacV.length; i++) {
          var p = cacV[i].getAttribute('data-dem-vd').split(':');
          cacV[i].textContent = so(dem[p[0]][p[1]] || 0);
        }
      }, 120);
      return;
    }
    if (t.id !== 'o-tim') return;
    var laVideo = false;
    tt.tim = t.value;
    clearTimeout(henTim);
    henTim = setTimeout(function () {
      soHien = MOI_LAN; soVideoHien = VIDEO_MOI_LAN;
      if (laVideo) giuVideo('#man-video', veLuoiVideo); else veThanBai();
      // cập nhật số đếm trên các nút lọc mà không vẽ lại ô tìm
      var dNhan = demTheo('nhan', function (b) { return b.nhanMa; }, laVideo);
      var dNganh = demTheo('nganh', function (b) { return b.nganh; }, laVideo);
      var dNuoc = demTheo('nuoc', function (b) { return b.nuoc; }, laVideo);
      var cac = $(laVideo ? '#man-video' : '#khoi-bai').querySelectorAll('[data-dem]');
      for (var i = 0; i < cac.length; i++) {
        var p = cac[i].getAttribute('data-dem').split(':');
        cac[i].textContent = so((p[0] === 'nhan' ? dNhan : p[0] === 'nuoc' ? dNuoc : dNganh)[p[1]] || 0);
      }
    }, 120);
  });

  document.addEventListener('keydown', function (e) {
    var hd = document.getElementById('hop-duyet');
    if (hd && hd.open) return; // hộp thoại Duyệt video tự lo phím (Esc đóng, ⌘Enter gửi)
    var trongO = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
    if (e.key === 'Escape') {
      if (quet.mo) { dongBangQuet(); return; }
      if (dangMo) { dongNgan(); return; }
      if (trongO) e.target.blur();
      return;
    }
    if (trongO || e.metaKey || e.ctrlKey || e.altKey) return;
    if ((man === 'cai-dat' || man === 'trung-tam') && !dangMo) return;
    if (e.target.closest && e.target.closest('video, #bang-quet')) return;
    if (e.key === '/') {
      e.preventDefault();
      var o = $(man === 'video' ? '#o-tim-video' : man === 'tiktok' ? '#o-tim-tiktok' : man === 'douyin' ? '#o-tim-douyin' : man === '1688' ? '#o-tim-1688' : '#o-tim');
      if (o) o.focus();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); diChuyen(1); return; }
    if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); diChuyen(-1); return; }
    if ((e.key === 'd' || e.key === 'D') && dangMo) { batTatDau(dangMo); return; }
    if (e.key === 'Enter' && dangMo && !e.target.closest('button, a')) {
      var b = timMuc(dangMo), link = b && linkXem(b);
      if (link) window.open(link, '_blank', 'noopener');
    }
  });

  if (laDienThoai.addEventListener) laDienThoai.addEventListener('change', function () {
    if (dangMo && laDienThoai.matches) document.documentElement.classList.add('khoa-cuon');
    else document.documentElement.classList.remove('khoa-cuon');
  });

  window.addEventListener('popstate', function () { chuyenMan(manTuDiaChi(), true); });
  window.addEventListener('resize', function () { if (quet.mo) datViTriBangQuet(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && QUA_HTTP) hoiQuet(); });
  window.addEventListener('beforeunload', function (e) {
    if ((caiDat && $('#man-cai-dat .luoi-cd') && cdGoc && trangThaiForm() !== cdGoc) || ngCoSua()) { e.preventDefault(); e.returnValue = ''; }
  });

  veTatCa();
  hienMan();
  taiDanhDau();
  hoiQuet();
  if (man !== 'kho') taiKho();
  if (man !== 'nhap-tay') taiTay();
})();

// Đọc video Douyin: lướt mục 推荐 (Đề xuất) như người thật, KHÔNG tìm từ khóa.
// Dùng hồ sơ Douyin đã đăng nhập trong trình duyệt của PAO, chạy ngầm, CHỈ ĐỌC:
// không bấm thích, không theo dõi, không bình luận, để giữ an toàn cho nick.
// Số liệu lấy thẳng từ dữ liệu Douyin trả cho trang (/aweme/v1/web/tab/feed/), không đọc giao diện.
import { giayXem, viecLatVat } from './nhu-nguoi.js';
import { moHoSo } from './dang-nhap.js';
import { ngu, ngauNhien } from './tien-ich.js';

export const linkVideoDouyin = (id) => `https://www.douyin.com/video/${id}`;
// Link phát không có chữ ký nên không hết hạn (Douyin tự chuyển sang máy chủ video)
export const linkPhatDouyin = (uri) => `https://www.douyin.com/aweme/v1/play/?video_id=${encodeURIComponent(uri)}&ratio=720p&line=0`;
export const linkTim1688 = (tu) => `https://s.1688.com/selloffer/offer_search.htm?keywords=${encodeURIComponent(tu)}&charset=utf8`;

const LA_API_DE_XUAT = /\/aweme\/v\d\/web\/tab\/feed\//;
const CHU_DANG_NHAP = /登录后即可搜索|扫码登录|登录后查看更多/;
const CHU_XAC_MINH = /请完成下列验证|拖动滑块|滑块验证|安全验证/; // không dùng "验证码": khung đăng nhập cũng có chữ đó (验证码登录)

export async function moTrinhDuyetDouyin({ an = true } = {}) {
  const context = await moHoSo('douyin', { an });
  const page = context.pages()[0] || (await context.newPage({ nghe: LA_API_DE_XUAT }));
  page.setDefaultTimeout(45000);
  return {
    context,
    page,
    dong: () => context.close().catch(() => {}),
  };
}

const soNguyen = (x) => {
  const n = Number(x);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
};

/** Một video trong dữ liệu Douyin -> bản ghi của máy săn */
export function chuanHoaDouyin(a) {
  const s = a.statistics || {};
  const v = a.video || {};
  const tags = (a.text_extra || []).map((t) => t.hashtag_name).filter(Boolean);
  return {
    id: String(a.aweme_id),
    mo_ta: String(a.desc || '').trim(),
    hashtag: [...new Set(tags)].join('|'),
    tac_gia: a.author?.nickname || '',
    tac_gia_id: a.author?.sec_uid || '',
    so_fan: a.author?.follower_count != null ? soNguyen(a.author.follower_count) : null,
    luot_thich: soNguyen(s.digg_count),
    binh_luan: soNguyen(s.comment_count),
    chia_se: soNguyen(s.share_count),
    luot_luu: soNguyen(s.collect_count),
    ngay_dang: soNguyen(a.create_time),
    anh_url: v.cover?.url_list?.[0] || v.origin_cover?.url_list?.[0] || '',
    video_uri: v.play_addr?.uri || '',
    thoi_luong: v.duration ? Math.round(v.duration / 100) / 10 : null,
    rong: v.width || v.play_addr?.width || null,
    cao: v.height || v.play_addr?.height || null,
    // Douyin tự xếp loại video, 3 tầng (居家|家具家电|猎奇好物, 美食|美食展示…): biết video bán đồ hay chỉ là món ăn, vlog
    danh_muc: (Array.isArray(a.video_tag) ? a.video_tag : []).map((t) => String(t?.tag_name || '').trim()).filter(Boolean).join('|'),
    quang_cao: a.is_ads ? 1 : 0,
  };
}

async function docChuTrang(page) {
  return page.evaluate(() => document.body?.innerText || '').catch(() => '');
}

// Trang Douyin luôn nhúng sẵn một khung xác minh ẩn (0x0, "rmc-nocaptcha"): chỉ tính khung thật sự hiện lên màn hình
async function coXacMinh(page) {
  const coKhung = await page
    .evaluate(() =>
      [...document.querySelectorAll('#captcha_container, .captcha_verify_container, iframe[src*="verify"], iframe[src*="captcha"]')].some((e) => {
        const r = e.getBoundingClientRect();
        const st = getComputedStyle(e);
        return r.width > 80 && r.height > 80 && st.display !== 'none' && st.visibility !== 'hidden' && Number(st.opacity) > 0;
      })
    )
    .catch(() => false);
  return coKhung || CHU_XAC_MINH.test(await docChuTrang(page));
}

async function moMucDeXuat(page) {
  // Vào trang 精选 rồi bấm 推荐 ở thanh bên như người dùng (mở thẳng ?recommend=1 thì Douyin hay chuyển về 精选)
  await page.goto('https://www.douyin.com/jingxuan', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await ngu(ngauNhien(2500, 4000));
  const nut = page.locator('.tab-recommend a, a[href*="recommend=1"]').first();
  if (await nut.click({ timeout: 8000 }).then(() => true, () => false)) return;
  if (await page.getByText('推荐', { exact: true }).first().click({ timeout: 5000 }).then(() => true, () => false)) return;
  await page.goto('https://www.douyin.com/?recommend=1&from_nav=1', { waitUntil: 'domcontentloaded', timeout: 45000 });
}

/**
 * Lướt mục 推荐 tới khi đọc đủ soVideo video (hoặc anh bấm dừng, hoặc trang không tải thêm).
 * Mỗi video xem ngẫu nhiên nghiGiay giây rồi bấm phím xuống. ghi(n, tong): báo tiến độ mỗi khi trang tải thêm video.
 * Trả { ds, daXem, loi, chan: 'dang-nhap' | 'xac-minh' | null }
 */
export async function luotDeXuatDouyin(page, { soVideo = 150, nghiGiay = [3, 7], ghi = () => {}, dung = () => false, cho = ngu, laDungNgach = () => false } = {}) {
  const ds = new Map();
  const thuTu = []; // id video theo thứ tự trong mục 推荐, để biết video đang mở là video nào
  let soXemLau = 0;
  let maLoi = null;
  let daXem = 0;
  const nghe = async (r) => {
    if (!LA_API_DE_XUAT.test(r.url())) return;
    let j;
    try {
      j = await r.json();
    } catch {
      return;
    }
    if (j.status_code && !(j.aweme_list || []).length) maLoi = j.status_code;
    for (const a of j.aweme_list || []) {
      if (!a?.aweme_id || !a.statistics || ds.has(String(a.aweme_id))) continue;
      if (a.images?.length && !a.video?.play_addr?.uri) continue; // bài ảnh, không phải video
      if (!a.video?.play_addr?.uri) continue; // ô phát trực tiếp, quảng cáo không có video
      ds.set(String(a.aweme_id), chuanHoaDouyin(a));
      thuTu.push(String(a.aweme_id));
    }
  };
  const ketQua = (them) => ({ ds: [...ds.values()], daXem, soXemLau, loi: null, chan: null, ...them });
  page.on('response', nghe);
  try {
    await page.chiNghe?.(LA_API_DE_XUAT);
    await moMucDeXuat(page);
    for (let t = Date.now(); !ds.size && Date.now() - t < 25000; ) await ngu(500);
    if (!ds.size) {
      const chu = await docChuTrang(page);
      if (CHU_DANG_NHAP.test(chu)) return ketQua({ loi: 'Douyin đòi đăng nhập', chan: 'dang-nhap' });
      if (await coXacMinh(page)) return ketQua({ loi: 'Douyin bắt xác minh', chan: 'xac-minh' });
      return ketQua({ loi: maLoi ? `Douyin trả mã lỗi ${maLoi}` : 'Douyin không trả video ở mục 推荐' });
    }
    daXem = 1;
    let truoc = ds.size;
    ghi(Math.min(truoc, soVideo), soVideo);
    await page.mouse.move(683, 430).catch(() => {});
    let khongMoi = 0;
    while (ds.size < soVideo && !dung()) {
      // Xem video đang mở: video đúng ngách xem lâu hơn như người thấy món hàng hay
      const dangXem = ds.get(thuTu[daXem - 1]);
      const lau = !!dangXem && laDungNgach(dangXem);
      if (lau) soXemLau++;
      await cho(giayXem(nghiGiay, lau) * 1000);
      if (dung()) break;
      await viecLatVat(page, { cho, xuong: () => page.keyboard.press('ArrowDown') });
      if (dung()) break;
      await page.keyboard.press('ArrowDown').catch(() => {});
      daXem++;
      if (daXem % 5 === 0 && (await coXacMinh(page))) return ketQua({ loi: 'Douyin bắt xác minh', chan: 'xac-minh' });
      if (ds.size > truoc) {
        truoc = ds.size;
        khongMoi = 0;
        ghi(Math.min(truoc, soVideo), soVideo);
      } else if (++khongMoi === 10) {
        // Phím xuống không ăn (trang mất tiêu điểm): bấm nút "video tiếp theo" của trình phát
        await page.locator('[data-e2e="video-switch-next-arrow"]').first().click({ timeout: 3000 }).catch(() => {});
      } else if (khongMoi >= 20) {
        if (CHU_DANG_NHAP.test(await docChuTrang(page))) return ketQua({ loi: 'Douyin đòi đăng nhập', chan: 'dang-nhap' });
        if (await coXacMinh(page)) return ketQua({ loi: 'Douyin bắt xác minh', chan: 'xac-minh' });
        return ketQua({ loi: 'mục 推荐 không tải thêm video' });
      }
    }
    return ketQua({});
  } finally {
    page.off('response', nghe);
  }
}

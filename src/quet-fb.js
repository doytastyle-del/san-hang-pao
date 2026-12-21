// Máy săn Facebook: tìm trong Thư viện quảng cáo (Ads Library) theo từ khóa, KHÔNG đăng nhập.
// Dữ liệu lấy trực tiếp từ phản hồi của Facebook (JSON), không đọc giao diện nên ít hỏng khi FB đổi giao diện.
import { ngu, ngauNhien, ngayVN, chuanHoaChu } from './tien-ich.js';
import { moNguCanh } from './trinh-duyet-pao.js';

// Thư viện quảng cáo không cần đăng nhập: hồ sơ riêng trong trình duyệt của PAO chỉ giữ cookie Facebook tự đặt
export async function moTrinhDuyet(cfg) {
  const context = await moNguCanh({ hoSo: 'thu-vien-fb', an: cfg.an_trinh_duyet !== false, tieuDe: 'Máy săn Facebook · PAO', cao: 900 });
  return {
    context,
    dong: () => context.close(),
  };
}

// Dữ liệu quảng cáo: các lần gọi graphql khi cuộn, và dữ liệu nhúng sẵn trong HTML trang Thư viện
const LA_DU_LIEU_ADS = /\/api\/graphql|\/ads\/library/;

const SAP_XEP = {
  'hien-thi': 'total_impressions', // Lượt hiển thị: cao đến thấp
  moi: 'relevancy_monthly_grouped', // Mới đây nhất
};

export function taoUrlTimKiem(tuKhoa, quocGia, sapXep = 'hien-thi') {
  const p = new URLSearchParams({
    active_status: 'active',
    ad_type: 'all',
    country: quocGia,
    is_targeted_country: 'false',
    media_type: 'all',
    q: tuKhoa,
    search_type: 'keyword_unordered',
    'sort_data[mode]': SAP_XEP[sapXep] || SAP_XEP['hien-thi'],
    'sort_data[direction]': 'desc',
  });
  return `https://www.facebook.com/ads/library/?${p}`;
}

/** Tất cả ads đang chạy của 1 page */
export function taoUrlPage(pageId, quocGia) {
  const p = new URLSearchParams({
    active_status: 'active',
    ad_type: 'all',
    country: quocGia,
    is_targeted_country: 'false',
    media_type: 'all',
    search_type: 'page',
    'sort_data[mode]': 'total_impressions',
    'sort_data[direction]': 'desc',
    view_all_page_id: pageId,
  });
  return `https://www.facebook.com/ads/library/?${p}`;
}

export const linkBaiAds = (adId) => `https://www.facebook.com/ads/library/?id=${adId}`;
export const linkTatCaAdsCuaPage = (pageId, quocGia = 'VN') =>
  `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${quocGia}&view_all_page_id=${pageId}`;

// ---------- Đọc dữ liệu thô ----------

function docJsonNhieuDong(text) {
  const kq = [];
  for (const dong of text.replace(/^for \(;;\);/, '').split('\n')) {
    const s = dong.trim();
    if (!s) continue;
    try {
      kq.push(JSON.parse(s));
    } catch {}
  }
  return kq;
}

function docJsonTrongHtml(html) {
  const kq = [];
  const re = /<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    if (!m[1].includes('collated_results')) continue;
    try {
      kq.push(JSON.parse(m[1]));
    } catch {}
  }
  return kq;
}

/** Đi qua cả cây JSON, gom mọi quảng cáo (collated_results) và trạng thái "còn trang sau không" */
function gomQuangCao(goc, ra, trangThai) {
  const stack = [goc];
  while (stack.length) {
    const o = stack.pop();
    if (!o || typeof o !== 'object') continue;
    if (Array.isArray(o)) {
      for (const x of o) stack.push(x);
      continue;
    }
    if (Array.isArray(o.collated_results)) {
      for (const r of o.collated_results) if (r?.ad_archive_id) ra.push(r);
    }
    const pi = o.search_results_connection?.page_info;
    if (pi && typeof pi.has_next_page === 'boolean') trangThai.conTrangSau = pi.has_next_page;
    for (const k in o) {
      if (k === 'collated_results') continue;
      const v = o[k];
      if (v && typeof v === 'object') stack.push(v);
    }
  }
}

export function chuanHoaQuangCao(r) {
  const s = r.snapshot || {};
  const the0 = (s.cards || [])[0] || {};
  const anh0 = (s.images || [])[0] || {};
  const vid0 = (s.videos || [])[0] || {};
  const noiDung = s.body?.text || the0.body || '';
  const tieuDe = s.title || the0.title || '';
  const anh =
    anh0.resized_image_url || anh0.original_image_url ||
    vid0.video_preview_image_url ||
    the0.resized_image_url || the0.original_image_url || the0.video_preview_image_url ||
    null;
  const video = vid0.video_hd_url || vid0.video_sd_url || the0.video_hd_url || the0.video_sd_url || null;
  const pageId = String(r.page_id || s.page_id || '');
  const chu = chuanHoaChu(noiDung || tieuDe);
  return {
    ad_id: String(r.ad_archive_id),
    page_id: pageId,
    page_name: r.page_name || s.page_name || '',
    page_url: s.page_profile_uri || (pageId ? `https://www.facebook.com/${pageId}` : ''),
    page_likes: Number.isFinite(s.page_like_count) ? s.page_like_count : null,
    page_category: (s.page_categories || []).join(', '),
    tieu_de: tieuDe,
    noi_dung: noiDung,
    cta: s.cta_text || '',
    link_dich: s.link_url || the0.link_url || (s.extra_links || [])[0] || '',
    ten_mien: s.caption || '',
    dinh_dang: s.display_format || '',
    anh_url: anh,
    video_url: video,
    nen_tang: (r.publisher_platform || []).join(', '),
    start_ts: r.start_date || null,
    end_ts: r.end_date || null,
    ngay_bat_dau: r.start_date ? ngayVN(r.start_date * 1000) : null,
    dang_chay: r.is_active ? 1 : 0,
    so_mau: r.collation_count || 1,
    collation_id: r.collation_id ? String(r.collation_id) : null,
    nhom_key: chu ? `${pageId}|${chu}` : `ad|${r.ad_archive_id}`,
  };
}

async function coDauHieuBiChan(page) {
  const url = page.url();
  if (/\/(login|checkpoint)/.test(url)) return true;
  const html = await page.content().catch(() => '');
  return /id="login_form"|tạm thời bị chặn|temporarily blocked|You can't use this feature right now|Bạn tạm thời không thể sử dụng/i.test(
    html
  );
}

// ---------- Quét 1 trang kết quả (theo từ khóa hoặc theo page) ----------

/** Trả về { ads, biChan, hetDanhSach } – hetDanhSach = true khi đã tải hết kết quả */
export async function quetUrl(context, url, soLanCuon) {
  const page = await context.newPage({ nghe: LA_DU_LIEU_ADS, taiLieu: true });
  const tho = [];
  const trangThai = { conTrangSau: true };

  page.on('response', async (r) => {
    try {
      const u = r.url();
      if (u.includes('/api/graphql')) {
        const post = r.request().postData() || '';
        if (!post.includes('AdLibrarySearchPaginationQuery')) return;
        for (const j of docJsonNhieuDong(await r.text())) gomQuangCao(j, tho, trangThai);
      } else if (r.request().resourceType() === 'document' && r.status() === 200 && u.includes('/ads/library')) {
        for (const j of docJsonTrongHtml(await r.text())) gomQuangCao(j, tho, trangThai);
      }
    } catch {}
  });

  let biChan = false;
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    // Facebook chạy 1 bước kiểm tra rồi tự tải lại trang -> chờ tới khi có kết quả (tối đa 30 giây)
    for (let giay = 0; giay < 30 && tho.length === 0; giay++) {
      await ngu(1000);
      if (giay === 12 || giay === 24) {
        const html = await page.content().catch(() => '');
        for (const j of docJsonTrongHtml(html)) gomQuangCao(j, tho, trangThai);
      }
    }

    if (tho.length === 0) {
      biChan = await coDauHieuBiChan(page);
    } else {
      // Cuộn để tải thêm kết quả, như người thật lướt
      let khongCoMoi = 0;
      for (let i = 0; i < soLanCuon && trangThai.conTrangSau; i++) {
        const truoc = tho.length;
        await page.mouse.wheel(0, ngauNhien(2500, 4500));
        await ngu(ngauNhien(2200, 4200));
        if (tho.length === truoc) {
          if (++khongCoMoi >= 3) break;
        } else khongCoMoi = 0;
      }
      await ngu(1500);
    }
  } finally {
    await page.close().catch(() => {});
  }

  const theoId = new Map();
  for (const r of tho) theoId.set(String(r.ad_archive_id), r);
  return {
    ads: [...theoId.values()].map(chuanHoaQuangCao),
    biChan,
    hetDanhSach: tho.length > 0 && !trangThai.conTrangSau,
  };
}

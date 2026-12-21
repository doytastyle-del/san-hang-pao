// Ngách săn: anh tick bật ngách có sẵn hoặc tự thêm ngách, mỗi ngách một danh sách từ khóa.
//   - Facebook (Thư viện quảng cáo) tìm từng từ khóa của các ngách đang bật + "từ khóa chung".
//   - Douyin không tìm từ khóa: lướt bảng tin của nick rồi dùng từ khóa
//     (và bộ chữ nhận diện có sẵn của ngách) để biết video / sản phẩm thuộc ngách nào, chỉ giữ ngách đang bật.
// Lưu ở ngach.json (thư mục dự án). Lần đầu chưa có file thì chuyển từ tu-khoa.txt cũ sang.
// Không import tien-ich.js (tien-ich.js import file này để đọc ngách đang bật).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FILE_NGACH = path.join(GOC, 'ngach.json');
const FILE_TU_KHOA_CU = path.join(GOC, 'tu-khoa.txt');
export const FILE_NGACH_TRANG = path.join(GOC, 'ket-qua', 'ngach.js');
const FILE_CAU_HINH = path.join(GOC, 'cau-hinh.json');

export const MAU_NGACH = ['xanh', 'tim', 'hong', 'cam', 'ngoc', 'troi', 'la', 'nau'];

// ---------- Ngách có sẵn ----------
// tu: chữ nhận diện (khớp nguyên cụm, không phân biệt hoa thường) · tuManh: gặp là gần như chắc chắn
// trung: chữ Trung (Douyin) · the: hashtag viết liền không dấu (#giadung) · nganhPage: loại page Facebook
// tuKhoa: từ khóa mặc định cho Facebook tìm (anh sửa được)
export const NGACH_CO_SAN = [
  {
    ma: 'gia-dung',
    ten: 'Gia dụng nhà cửa',
    tenNgan: 'Gia dụng',
    mau: 'xanh',
    tu: [
      'gia dụng', 'đồ gia dụng', 'nhà bếp', 'nhà tắm', 'phòng tắm', 'nhà vệ sinh', 'nhà cửa', 'tiện ích',
      'nồi', 'chảo', 'xoong', 'nồi chiên', 'nồi cơm', 'nồi áp suất', 'nồi lẩu', 'máy xay', 'máy ép', 'ấm siêu tốc',
      'bếp từ', 'bếp ga', 'bếp hồng ngoại', 'lò nướng', 'lò vi sóng', 'vỉ nướng', 'máy rửa bát', 'máy lọc nước',
      'bộ dao', 'dao bếp', 'dao gọt', 'mài dao', 'thớt', 'bát', 'chén', 'đĩa', 'cốc', 'bình giữ nhiệt', 'bình nước', 'hộp đựng', 'hộp cơm',
      'túi zip', 'màng bọc', 'giá treo', 'kệ', 'móc dán', 'móc treo', 'giá phơi', 'sào phơi', 'móc quần áo',
      'tủ giày', 'kệ giày', 'tủ nhựa', 'giá sách', 'bàn gấp', 'ghế xếp',
      'máy hút bụi', 'robot hút bụi', 'cây lau nhà', 'chổi', 'giẻ lau', 'khăn lau', 'cây gạt', 'gạt nước', 'lăn bụi',
      'thảm lau chân', 'thảm chùi chân', 'thảm trải sàn', 'rèm', 'chăn ga', 'chăn lông', 'ga giường', 'gối ngủ',
      'gối nằm', 'vỏ gối', 'ruột gối', 'nệm', 'đệm',
      'quạt', 'máy lọc không khí', 'máy hút ẩm', 'máy tạo ẩm', 'máy sưởi', 'đèn', 'đèn led', 'bóng đèn', 'ổ cắm',
      'vòi sen', 'vòi nước', 'bồn cầu', 'thông tắc', 'khử mùi', 'diệt muỗi', 'đuổi muỗi', 'đuổi chuột', 'bẫy chuột',
      'diệt gián', 'diệt kiến', 'côn trùng', 'tẩy rửa', 'nước lau sàn', 'nước rửa chén', 'tẩy bồn cầu', 'viên tẩy',
      'túi rác', 'thùng rác', 'máy giặt', 'bàn ủi', 'bàn là', 'máy sấy', 'sắp xếp đồ',
      'miếng dán', 'giấy dán tường', 'dán bếp', 'chống thấm', 'băng keo', 'rổ', 'thau', 'xô', 'chậu',
      'khóa cửa', 'két sắt', 'camera an ninh', 'bộ dụng cụ', 'máy khoan',
    ],
    nganhPage: ['home & garden', 'nhà và vườn', 'household supplies', 'kitchen/cooking', 'home improvement',
      'home decor', 'furniture', 'appliances', 'home goods store', 'đồ gia dụng', 'nội thất'],
    trung: ['家居', '家用', '居家', '日用', '厨房', '厨具', '收纳', '清洁', '去污', '除垢', '除螨', '除湿', '加湿', '拖把', '扫地', '吸尘',
      '晾衣', '衣架', '置物架', '保鲜', '垃圾袋', '垃圾桶', '锅具', '炒锅', '平底锅', '不粘锅', '蒸锅', '电饭煲', '空气炸锅', '破壁机',
      '榨汁', '料理机', '烧水壶', '电水壶', '保温杯', '水杯', '碗筷', '砧板', '菜板', '刀具', '菜刀', '洗碗', '马桶', '浴室', '卫生间',
      '毛巾', '四件套', '枕头', '被子', '床垫', '窗帘', '地垫', '台灯', '插座', '驱蚊', '灭蚊', '蟑螂', '挂钩', '粘钩', '家务',
      '居家好物', '厨房好物', '家居好物'],
    the: ['giadung', 'nhabep', 'dodungnhabep', 'dodunggiadinh', 'nhacua', 'tienichgiadinh', 'meovatgiadinh', 'dodungthongminh',
      'dothongminh', 'donhacua', 'sapxepnhacua'],
    tuKhoa: ['đồ gia dụng thông minh', 'tiện ích nhà bếp', 'dụng cụ nhà bếp', 'đồ dùng nhà tắm', 'kệ để đồ', 'máy hút bụi',
      'cây lau nhà', 'nồi chiên không dầu', 'bình giữ nhiệt', 'hộp đựng thực phẩm', 'móc dán tường', 'đèn cảm ứng'],
  },
  {
    ma: 'tpcn',
    ten: 'Thực phẩm chức năng',
    tenNgan: 'TPCN',
    mau: 'tim',
    // Quảng cáo TPCN ở Việt Nam bắt buộc ghi câu này -> gần như chắc chắn là TPCN
    tuManh: ['không phải là thuốc', 'không có tác dụng thay thế thuốc', 'thực phẩm bảo vệ sức khỏe',
      'thực phẩm bảo vệ sức khoẻ', 'thực phẩm chức năng', 'tpbvsk', 'tpcn'],
    tu: [
      'viên uống', 'viên nang', 'viên sủi', 'collagen', 'vitamin', 'canxi', 'omega', 'dha', 'men vi sinh',
      'lợi khuẩn', 'probiotic', 'bổ gan', 'giải độc gan', 'mát gan', 'xương khớp', 'khớp gối', 'thoái hóa',
      'thoái hoá', 'gout', 'gút', 'tiểu đường', 'đường huyết', 'huyết áp', 'mỡ máu', 'tim mạch', 'tiền đình',
      'mất ngủ', 'giấc ngủ', 'bổ não', 'trí nhớ', 'hoạt huyết', 'dạ dày', 'đại tràng', 'tiêu hóa', 'tiêu hoá',
      'táo bón', 'bệnh trĩ', 'tuyến giáp', 'nội tiết', 'tiền mãn kinh', 'sinh lý', 'bổ thận', 'tăng cân',
      'giảm cân', 'tăng chiều cao', 'sữa non', 'đông trùng hạ thảo', 'linh chi', 'nhân sâm', 'hồng sâm',
      'tổ yến', 'yến sào', 'tảo xoắn', 'mầm đậu nành', 'curcumin', 'glucosamine', 'đề kháng', 'miễn dịch',
      'bổ phổi', 'viêm họng', 'viêm xoang', 'thảo dược', 'đông y', 'thải độc',
    ],
    nganhPage: ['vitamins/supplements', 'pharmaceuticals', 'medical & health', 'health food store',
      'nutritionist', 'dược phẩm', 'sức khỏe'],
    trung: ['保健', '益生菌', '维生素', '钙片', '补钙', '鱼油', '护肝', '氨糖', '软骨素', '胶原蛋白', '叶黄素', '褪黑素', '蛋白粉', '酵素',
      '膳食', '营养素', '养胃', '助眠', '改善睡眠', '控糖', '降糖', '免疫力'],
    the: ['tpcn', 'thucphamchucnang', 'thucphambaovesuckhoe', 'vienuong', 'collagen', 'vitamin', 'menvisinh', 'bogan',
      'xuongkhop', 'tieuduong', 'giamcan', 'tangcan'],
    tuKhoa: ['không phải là thuốc', 'thực phẩm bảo vệ sức khỏe', 'viên uống', 'xương khớp', 'bổ gan', 'men vi sinh',
      'tiểu đường', 'huyết áp', 'mất ngủ', 'tăng sức đề kháng'],
  },
  {
    ma: 'my-pham',
    ten: 'Mỹ phẩm, làm đẹp',
    tenNgan: 'Mỹ phẩm',
    mau: 'hong',
    tu: ['mỹ phẩm', 'skincare', 'makeup', 'trang điểm', 'kem dưỡng', 'kem chống nắng', 'chống nắng', 'serum', 'tinh chất', 'toner',
      'mặt nạ', 'sữa rửa mặt', 'tẩy trang', 'tẩy tế bào chết', 'son', 'son môi', 'son kem', 'phấn', 'kem nền', 'cushion', 'mascara',
      'kẻ mắt', 'nước hoa', 'dầu gội', 'dầu xả', 'dưỡng tóc', 'mọc tóc', 'rụng tóc', 'nhuộm tóc', 'sữa tắm', 'dưỡng thể', 'dưỡng da',
      'trắng da', 'trị mụn', 'mụn', 'nám', 'tàn nhang', 'thâm mụn', 'thâm nách', 'lão hóa', 'nếp nhăn', 'triệt lông', 'tẩy lông', 'khử mùi cơ thể'],
    nganhPage: ['health/beauty', 'beauty, cosmetic & personal care', 'cosmetics store', 'beauty store', 'mỹ phẩm'],
    trung: ['护肤', '面膜', '精华', '口红', '粉底', '洗面奶', '卸妆', '防晒', '香水', '洗发水', '美白', '祛痘', '彩妆', '护发', '身体乳'],
    the: ['mypham', 'skincare', 'duongda', 'lamdep', 'trimun', 'makeup', 'chamsocda', 'kemchongnang'],
    tuKhoa: ['kem chống nắng', 'serum trị mụn', 'kem trị nám', 'sữa rửa mặt', 'dầu gội thảo dược', 'mặt nạ ngủ', 'son kem lì'],
  },
  {
    ma: 'me-be',
    ten: 'Mẹ và bé',
    tenNgan: 'Mẹ & bé',
    mau: 'cam',
    tu: ['mẹ và bé', 'mẹ bầu', 'bà bầu', 'sau sinh', 'em bé', 'cho bé', 'bé yêu', 'trẻ sơ sinh', 'sơ sinh', 'trẻ em', 'trẻ nhỏ',
      'bỉm', 'tã', 'tã dán', 'tã quần', 'sữa bột', 'bình sữa', 'núm ti', 'ti giả', 'máy hút sữa', 'máy hâm sữa', 'ăn dặm', 'yếm',
      'xe đẩy', 'nôi', 'cũi', 'địu', 'ghế ăn dặm', 'đồ chơi', 'đồ chơi trẻ em', 'đồ chơi giáo dục', 'quần áo trẻ em', 'khăn sữa'],
    nganhPage: ['baby goods/kids goods', 'baby & children’s clothing store', 'mẹ và bé'],
    trung: ['母婴', '婴儿', '宝宝', '儿童', '奶瓶', '纸尿裤', '尿不湿', '辅食', '玩具', '孕妇'],
    the: ['mevabe', 'mebim', 'embe', 'chobe', 'andam', 'dochoitreem', 'treem', 'mebau'],
    tuKhoa: ['đồ dùng cho bé', 'đồ chơi trẻ em', 'bỉm cho bé', 'máy hút sữa', 'đồ ăn dặm', 'quần áo trẻ em'],
  },
  {
    ma: 'massage',
    ten: 'Massage, chăm sóc sức khỏe',
    tenNgan: 'Massage',
    mau: 'ngoc',
    tu: ['máy massage', 'massage', 'mát xa', 'súng massage', 'gối massage', 'đai massage', 'ghế massage', 'máy mát xa', 'cổ vai gáy',
      'đau lưng', 'đau cổ', 'thoát vị', 'cột sống', 'đai lưng', 'đai chống gù', 'chống gù', 'nẹp', 'máy xông', 'ngâm chân', 'bồn ngâm chân',
      'máy đo huyết áp', 'máy đo đường huyết', 'máy đo oxy', 'nhiệt kế', 'miếng dán giảm đau', 'cao dán', 'châm cứu', 'giác hơi', 'ngải cứu'],
    nganhPage: ['medical supply store', 'massage service'],
    trung: ['按摩', '筋膜枪', '颈椎', '腰椎', '护腰', '泡脚', '足浴', '理疗', '艾灸', '拔罐', '血压计'],
    the: ['massage', 'maymassage', 'covaigay', 'daulung', 'chamsocsuckhoe'],
    tuKhoa: ['máy massage cổ vai gáy', 'súng massage', 'gối massage', 'đai lưng cột sống', 'bồn ngâm chân', 'miếng dán giảm đau'],
  },
  {
    ma: 'cong-nghe',
    ten: 'Phụ kiện công nghệ',
    tenNgan: 'Công nghệ',
    mau: 'troi',
    tu: ['tai nghe', 'tai nghe bluetooth', 'sạc dự phòng', 'cáp sạc', 'củ sạc', 'sạc nhanh', 'ốp lưng', 'cường lực', 'loa bluetooth', 'loa',
      'đồng hồ thông minh', 'smartwatch', 'camera wifi', 'camera mini', 'chuột máy tính', 'chuột không dây', 'bàn phím', 'giá đỡ điện thoại', 'gậy chụp ảnh', 'gimbal',
      'micro', 'micro thu âm', 'đèn livestream', 'ổ cứng', 'thẻ nhớ', 'usb', 'bộ phát wifi', 'máy chiếu'],
    nganhPage: ['electronics', 'electronics store', 'mobile phone shop', 'computers & internet website'],
    trung: ['耳机', '充电宝', '数据线', '充电器', '手机壳', '蓝牙音箱', '智能手表', '鼠标', '键盘', '手机支架', '投影仪', '麦克风'],
    the: ['phukiendienthoai', 'congnghe', 'tainghe', 'phukiencongnghe', 'reviewcongnghe'],
    tuKhoa: ['tai nghe bluetooth', 'sạc dự phòng', 'camera wifi', 'loa bluetooth', 'đồng hồ thông minh', 'giá đỡ điện thoại'],
  },
  {
    ma: 'xe',
    ten: 'Phụ kiện ô tô, xe máy',
    tenNgan: 'Ô tô, xe máy',
    mau: 'nau',
    tu: ['ô tô', 'xe hơi', 'xe máy', 'camera hành trình', 'nước hoa ô tô', 'phụ kiện ô tô', 'phụ kiện xe máy', 'rửa xe', 'bơm lốp',
      'lốp xe', 'dán phim', 'phủ ceramic', 'thảm lót sàn', 'bọc vô lăng', 'gối tựa đầu', 'kích bình', 'đèn xe', 'đèn led xe máy',
      'mũ bảo hiểm', 'áo mưa', 'khóa chống trộm', 'định vị xe'],
    nganhPage: ['automotive', 'car dealership', 'automotive parts store', 'motorcycle dealership', 'ô tô'],
    trung: ['汽车', '车载', '车用', '摩托车', '洗车', '行车记录仪', '轮胎', '方向盘'],
    the: ['xehoi', 'xemay', 'phukienoto', 'phukienxemay', 'dochoixehoi', 'otoxe'],
    tuKhoa: ['phụ kiện ô tô', 'camera hành trình', 'nước hoa ô tô', 'bơm lốp mini', 'phụ kiện xe máy'],
  },
  {
    ma: 'thu-cung',
    ten: 'Thú cưng',
    tenNgan: 'Thú cưng',
    mau: 'la',
    tu: ['thú cưng', 'chó', 'mèo', 'cún', 'boss', 'hạt cho mèo', 'hạt cho chó', 'pate', 'cát vệ sinh', 'cát mèo', 'chuồng', 'nệm cho chó',
      'đồ chơi cho mèo', 'vòng cổ', 'sữa tắm cho chó', 'bát ăn tự động', 'máy cho ăn', 'cào móng'],
    nganhPage: ['pet supplies', 'pet store', 'pet service'],
    trung: ['宠物', '猫粮', '狗粮', '猫砂', '猫咪', '狗狗', '猫抓板'],
    the: ['thucung', 'chomeo', 'cutemeo', 'meocute', 'catsoftiktok', 'dogsoftiktok', 'sencungboss'],
    tuKhoa: ['đồ dùng cho mèo', 'hạt cho mèo', 'cát vệ sinh cho mèo', 'đồ chơi cho chó', 'máy cho ăn tự động'],
  },
];
const CO_SAN = Object.fromEntries(NGACH_CO_SAN.map((n) => [n.ma, n]));

// Bài có những chữ này mà không rõ ràng thuộc ngách nào -> bỏ (phần mềm, dịch vụ, khóa học...)
const TU_LOAI_TRU = [
  'phần mềm', 'ứng dụng', 'app', 'tải app', 'tải ngay', 'cài đặt', 'khóa học', 'khoá học', 'học online',
  'lớp học', 'đăng ký học', 'học viên', 'giáo trình', 'tuyển dụng', 'tuyển sinh', 'việc làm', 'vay', 'vay tiền',
  'khoản vay', 'tín dụng', 'ngân hàng', 'bảo hiểm', 'chứng khoán', 'đầu tư', 'crypto', 'bất động sản', 'căn hộ',
  'chung cư', 'đất nền', 'nhà phố', 'website', 'thiết kế web', 'crm', 'marketing', 'chạy quảng cáo', 'seo',
  'phòng khám', 'nha khoa', 'thẩm mỹ viện', 'spa', 'tour', 'du lịch', 'vé máy bay', 'khách sạn', 'homestay',
  'nhà hàng', 'game', 'phim', 'hội thảo', 'webinar', 'sim', 'gói cước', 'dịch vụ',
];

// ---------- Chữ ----------
const thuong = (s) => String(s || '').toLowerCase().normalize('NFC');
/** Bỏ hết dấu, viết liền: "Xương khớp" -> "xuongkhop" (để so với hashtag) */
export const lien = (s) => thuong(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
const thoat = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const laChuTrung = (s) => /[㐀-鿿]/.test(s);
// Khớp nguyên cụm (không khớp 'app' trong 'happy'); chữ Trung thì khớp thẳng
const mauCum = (t) => (laChuTrung(t) ? new RegExp(thoat(t)) : new RegExp(`(?<![\\p{L}\\p{N}])${thoat(thuong(t))}(?![\\p{L}\\p{N}])`, 'u'));
const MAU_LOAI_TRU = TU_LOAI_TRU.map(mauCum);

// ---------- Đọc, ghi ngach.json ----------
const taoMa = (ten, daCo) => {
  const goc = lien(ten).slice(0, 24) || 'ngach';
  let ma = goc;
  for (let i = 2; daCo.has(ma); i++) ma = `${goc}-${i}`;
  return ma;
};
const sachDs = (ds, toiDa = 300) => {
  const daCo = new Set();
  return (Array.isArray(ds) ? ds : String(ds || '').split('\n'))
    .map((x) => String(x).trim().replace(/\s+/g, ' ').slice(0, 80))
    .filter((x) => x && !x.startsWith('#') && !daCo.has(thuong(x)) && daCo.add(thuong(x)))
    .slice(0, toiDa);
};

// Lần đầu: tách tu-khoa.txt cũ theo đề mục "# --- Gia dụng ---", "# --- Thực phẩm chức năng ---", phần còn lại là từ khóa chung
function chuyenTuFileCu() {
  const theoNgach = { 'gia-dung': [], tpcn: [] };
  const chung = [];
  let dang = null;
  let coFile = false;
  try {
    const chu = fs.readFileSync(FILE_TU_KHOA_CU, 'utf8');
    coFile = true;
    for (const dongGoc of chu.split('\n')) {
      const dong = dongGoc.trim();
      if (!dong) continue;
      if (dong.startsWith('#')) {
        if (/^#\s*-{2,}/.test(dong)) {
          const t = dong.toLowerCase();
          dang = /câu chữ|cod|chung/.test(t) ? null : /thực phẩm|tpcn|sức khỏe|sức khoẻ/.test(t) ? 'tpcn' : /gia dụng|nhà cửa|nhà bếp/.test(t) ? 'gia-dung' : null;
        }
        continue;
      }
      (dang ? theoNgach[dang] : chung).push(dong);
    }
  } catch {}
  let bat = ['gia-dung', 'tpcn'];
  try {
    const cfg = JSON.parse(fs.readFileSync(FILE_CAU_HINH, 'utf8'));
    if (Array.isArray(cfg.nganh_quan_tam) && cfg.nganh_quan_tam.length) bat = cfg.nganh_quan_tam;
  } catch {}
  return {
    ngach: NGACH_CO_SAN.map((n) => ({
      ma: n.ma,
      ten: n.ten,
      bat: bat.includes(n.ma),
      coSan: true,
      tuKhoa: coFile && theoNgach[n.ma]?.length ? theoNgach[n.ma] : n.tuKhoa,
    })),
    tuKhoaChung: coFile ? chung : ['kiểm tra hàng trước khi thanh toán', 'freeship toàn quốc'],
  };
}

/** Kiểm và làm sạch dữ liệu ngách (từ file hoặc từ trang gửi lên). Sai thì ném lỗi tiếng Việt. */
export function lamSachNgach(d) {
  if (!d || !Array.isArray(d.ngach)) throw new Error('Thiếu danh sách ngách');
  if (d.ngach.length > 40) throw new Error('Tối đa 40 ngách');
  const daCo = new Set();
  const ngach = d.ngach.map((n, i) => {
    const ten = String(n?.ten || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!ten) throw new Error(`Ngách thứ ${i + 1} chưa có tên`);
    let ma = String(n.ma || '').trim();
    if (!/^[a-z0-9-]{1,30}$/.test(ma) || daCo.has(ma) || ma === 'khac' || ma === 'tat-ca') ma = taoMa(ten, daCo);
    daCo.add(ma);
    const coSan = !!CO_SAN[ma];
    return {
      ma,
      ten,
      bat: !!n.bat,
      coSan,
      mau: coSan ? CO_SAN[ma].mau : MAU_NGACH.includes(n.mau) ? n.mau : MAU_NGACH[(i + 2) % MAU_NGACH.length],
      tuKhoa: sachDs(n.tuKhoa),
    };
  });
  if (!ngach.some((n) => n.bat)) throw new Error('Bật ít nhất 1 ngách');
  for (const n of ngach) if (n.bat && !n.coSan && !n.tuKhoa.length) throw new Error(`Ngách “${n.ten}” cần ít nhất 1 từ khóa để máy nhận ra hàng của ngách`);
  return { ngach, tuKhoaChung: sachDs(d.tuKhoaChung, 100) };
}

let boNho = null; // { mtime, d, mau }

/** Đọc ngách (có lưu tạm theo thời điểm sửa file). Chưa có file thì chuyển từ tu-khoa.txt cũ và ghi ra. */
export function docNgach() {
  let mtime = 0;
  try {
    mtime = fs.statSync(FILE_NGACH).mtimeMs;
  } catch {
    const d = lamSachNgach(chuyenTuFileCu());
    ghiNgach(d);
    return d;
  }
  if (boNho && boNho.mtime === mtime) return boNho.d;
  let d;
  try {
    d = lamSachNgach(JSON.parse(fs.readFileSync(FILE_NGACH, 'utf8')));
  } catch {
    d = lamSachNgach(chuyenTuFileCu()); // file hỏng: dùng tạm bản chuyển từ file cũ, không ghi đè file của anh
  }
  boNho = { mtime, d, mau: null };
  return d;
}

export function ghiNgach(d) {
  const sach = lamSachNgach(d);
  const tam = FILE_NGACH + '.tam';
  fs.writeFileSync(tam, JSON.stringify(sach, null, 2) + '\n');
  fs.renameSync(tam, FILE_NGACH);
  boNho = null;
  xuatNgachChoTrang(sach);
  return sach;
}

/** ket-qua/ngach.js: trang đọc tên, màu ngách (mở file trực tiếp không cần máy chủ cũng đọc được) */
export function xuatNgachChoTrang(d = docNgach()) {
  const ds = d.ngach.map((n) => ({ ma: n.ma, ten: n.ten, tenNgan: CO_SAN[n.ma]?.tenNgan || n.ten, mau: n.mau, bat: n.bat }));
  fs.mkdirSync(path.dirname(FILE_NGACH_TRANG), { recursive: true });
  fs.writeFileSync(FILE_NGACH_TRANG, 'window.SAN_HANG_NGACH = ' + JSON.stringify({ ngach: ds }).replace(/</g, '\\u003c') + ';\n');
}

/** Mã các ngách đang bật */
export const ngachDangBat = () => docNgach().ngach.filter((n) => n.bat).map((n) => n.ma);
export const tenNgach = (ma) => docNgach().ngach.find((n) => n.ma === ma)?.ten || 'Khác';

/** Từ khóa máy săn Facebook tìm: từ khóa các ngách đang bật + từ khóa chung, bỏ trùng */
export function tuKhoaFacebook() {
  const d = docNgach();
  return sachDs([...d.ngach.filter((n) => n.bat).flatMap((n) => n.tuKhoa), ...d.tuKhoaChung], 2000);
}

// ---------- Phân loại ----------
function mauPhanLoai() {
  const d = docNgach();
  if (boNho?.d === d && boNho.mau) return boNho.mau;
  const ds = d.ngach.map((n) => {
    const cs = CO_SAN[n.ma] || {};
    return {
      ma: n.ma,
      coSan: !!cs.ma,
      // Từ khóa anh nhập: khớp cụm có dấu, và khớp hashtag viết liền không dấu (#xuongkhop)
      tuKhoa: n.tuKhoa.map((t) => ({ re: mauCum(t), lien: lien(t), dai: t.length })),
      tuManh: (cs.tuManh || []).map(mauCum),
      tu: (cs.tu || []).map(mauCum),
      trung: (cs.trung || []).map(mauCum),
      the: cs.the || [],
      nganhPage: cs.nganhPage || [],
    };
  });
  if (boNho?.d === d) boNho.mau = ds;
  return ds;
}

/**
 * Ngách của một bài / video / sản phẩm.
 *  chu: chữ tiếng Việt (nội dung, mô tả, bản dịch) · trung: chữ Trung gốc (Douyin, 1688)
 *  the: danh sách hashtag · nganhPage: loại page Facebook ("Home & Garden, ...")
 *  chiTu: chỉ xét các ngách này (bỏ trống là mọi ngách)
 * Thứ tự: từ khóa anh tự nhập (ngách tự tạo trước ngách có sẵn, cụm dài trước) -> bộ chữ có sẵn chấm điểm.
 * Trả mã ngách hoặc 'khac'. Xét cả ngách đang tắt để hàng của ngách tắt không bị nhận nhầm sang ngách đang bật.
 */
const dsThe = (the) => new Set((Array.isArray(the) ? the : String(the || '').split(/[|,\s]+/)).map(lien).filter(Boolean));

// Từ khóa anh nhập: ngách tự tạo trước ngách có sẵn, cụm dài trước cụm ngắn
function khopTuKhoa(ds, t, tq, theLien) {
  let tot = null;
  for (const n of ds) {
    for (const k of n.tuKhoa) {
      if (!(k.re.test(t) || k.re.test(tq) || (k.lien.length >= 4 && theLien.has(k.lien)))) continue;
      const hang = (n.coSan ? 0 : 1000) + k.dai;
      if (!tot || hang > tot.hang) tot = { ma: n.ma, hang };
    }
  }
  return tot ? tot.ma : null;
}

export function phanLoaiNgach({ chu = '', trung = '', the = [], nganhPage = '', chiTu = null } = {}) {
  const t = thuong(chu);
  const tq = String(trung || '');
  const theLien = dsThe(the);
  const ds = mauPhanLoai().filter((n) => !chiTu || chiTu.includes(n.ma));

  // 1. Từ khóa anh nhập
  const theoTu = khopTuKhoa(ds, t, tq, theLien);
  if (theoTu) return theoTu;

  // 2. Bộ chữ có sẵn của ngách
  const page = thuong(nganhPage).split(',').map((x) => x.trim()).filter(Boolean);
  let ma = 'khac';
  let diemTot = 0;
  for (const n of ds) {
    let diem = 0;
    for (const re of n.tuManh) if (re.test(t)) diem += 3;
    for (const re of n.tu) if (re.test(t)) diem += 1;
    for (const re of n.trung) if (re.test(tq)) diem += 2;
    if (n.the.length && [...theLien].some((x) => n.the.some((w) => x.includes(w)))) diem += 2; // #dogiadungthongminh có 'giadung'
    if (page.some((p) => n.nganhPage.includes(p))) diem += 2;
    if (diem > diemTot) {
      diemTot = diem;
      ma = n.ma;
    }
  }
  if (!diemTot) return 'khac';
  const loaiTru = MAU_LOAI_TRU.filter((re) => re.test(t)).length;
  if (loaiTru > 0 && diemTot < 2 + loaiTru) return 'khac';
  return ma;
}

/** Chỉ xét từ khóa anh nhập (dùng trước các luật riêng của từng máy săn, để ngách tự tạo như "Xương khớp" được ưu tiên) */
export const ngachTheoTuKhoa = ({ chu = '', trung = '', the = [] } = {}) => khopTuKhoa(mauPhanLoai(), thuong(chu), String(trung || ''), dsThe(the));

#!/bin/zsh
# Chỉ cần chạy một lần khi chép hệ thống sang máy Mac mới: kiểm tra Node.js, PAO rồi cài thư viện.
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

dung_lai() { echo ""; echo "$1"; echo ""; echo "Bấm phím bất kỳ để đóng."; read -k1; exit 1; }

echo "1/3 Kiểm tra Node.js..."
if ! command -v node >/dev/null; then
  open "https://nodejs.org/vi/download"
  dung_lai "Máy chưa có Node.js. Trang tải Node.js vừa mở: tải bản LTS (22 trở lên), cài xong bấm đúp lại file này."
fi
BAN=$(node -p "process.versions.node")
node -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit(a>22||(a===22&&b>=13)?0:1)" \
  || dung_lai "Node.js $BAN cũ quá, cần bản 22.13 trở lên. Tải bản LTS mới ở https://nodejs.org rồi bấm đúp lại file này."
echo "    Node.js $BAN: được."

echo "2/3 Kiểm tra PAO..."
[ -d "/Applications/PAO.app" ] || dung_lai "Chưa có PAO. Máy săn dùng trình duyệt có sẵn trong PAO để lướt. Cài PAO vào thư mục Ứng dụng rồi bấm đúp lại file này."
echo "    PAO: có (mở PAO trước khi quét)."

echo "3/3 Cài thư viện (cần mạng, khoảng 1 phút)..."
npm install --no-fund --no-audit || dung_lai "Cài thư viện bị lỗi. Chụp màn hình cửa sổ này gửi cho em."
mkdir -p du-lieu ket-qua
chmod +x "Mở Săn Hàng.command"
if [ ! -f ket-qua/danh-sach-bai-win.html ]; then
  echo "    Tạo trang trống (chưa có hàng nào)..."
  for f in chay.js chay-douyin.js; do node src/$f --chi-bao-cao >/dev/null 2>&1; done
fi

echo ""
echo "Cài xong. Từ giờ bấm đúp 'Mở Săn Hàng.command' để mở trang săn hàng."
echo "Máy mới chưa có phiên đăng nhập: vào Cài đặt › Tài khoản đăng nhập Douyin (và Facebook nếu cần tải video giới hạn tuổi)."
echo ""
echo "Bấm phím bất kỳ để đóng."
read -k1

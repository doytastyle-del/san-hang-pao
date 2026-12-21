#!/bin/zsh
# Bấm đúp file này: bật máy chủ săn hàng (nếu chưa bật) rồi mở trang điều khiển trong trình duyệt.
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
DIA_CHI="http://127.0.0.1:3200"

dung_lai() { echo ""; echo "$1"; echo ""; echo "Bấm phím bất kỳ để đóng."; read -k1; exit 1; }

command -v node >/dev/null || dung_lai "Máy chưa có Node.js. Bấm đúp file 'Cài đặt lần đầu.command' trước."
[ -d node_modules ] || dung_lai "Chưa cài thư viện. Bấm đúp file 'Cài đặt lần đầu.command' trước."

if [ ! -f ket-qua/danh-sach-bai-win.html ]; then
  echo "Đang tạo trang săn hàng lần đầu..."
  for f in chay.js chay-douyin.js; do node src/$f --chi-bao-cao >/dev/null 2>&1; done
fi

if curl -s -o /dev/null --max-time 2 "$DIA_CHI/api/quet"; then
  echo "Máy chủ săn hàng đang chạy sẵn."
else
  echo "Đang bật máy chủ săn hàng..."
  mkdir -p du-lieu
  nohup node src/may-chu.js >> du-lieu/may-chu.log 2>&1 &
  disown
  for i in {1..40}; do
    curl -s -o /dev/null --max-time 1 "$DIA_CHI/api/quet" && break
    sleep 0.5
  done
  curl -s -o /dev/null --max-time 2 "$DIA_CHI/api/quet" || dung_lai "Máy chủ không bật được. Xem lỗi ở du-lieu/may-chu.log rồi gửi cho em."
fi

open "$DIA_CHI/#trung-tam"
echo "Đã mở trang săn hàng. Đóng cửa sổ này được, máy chủ vẫn chạy nền."

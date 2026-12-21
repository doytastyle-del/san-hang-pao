# Săn hàng PAO

Công cụ chạy trên máy Mac, giúp người bán hàng online tìm sản phẩm đang bán tốt và làm lại video bán hàng nhanh. Có 4 phần:

- **Thư viện quảng cáo Facebook:** quét Thư viện quảng cáo theo từ khóa, ở Việt Nam và các nước khác (Mông Cổ, Kazakhstan, Kyrgyzstan, Uzbekistan, Tajikistan…). Phần này giữ lại những quảng cáo chạy lâu và được nhân bản nhiều mẫu, chấm điểm rồi xếp vào ngách. Quảng cáo nước ngoài được dịch sang tiếng Việt. Không cần đăng nhập Facebook.
- **Douyin:** lướt mục Đề xuất (推荐) bằng nick Douyin của bạn và giữ video bán hàng nhiều like. Mô tả video được dịch sang tiếng Việt.
- **Video nhập tay:** dán link video hoặc reel Facebook, máy tự đọc thông tin và tải video về.
- **Kho video:** chọn một video rồi gõ lệnh, Claude sẽ sửa video trong PAO (cắt, thêm chữ, phụ đề, lồng tiếng…), xuất file MP4 và viết bài đăng kèm hashtag. Có thể làm nhiều video cùng lúc. Bạn mở dự án trong PAO để sửa tiếp bằng tay, hoặc nhắn thêm để Claude sửa tiếp.

Mọi thứ chạy trên máy của bạn: không có máy chủ riêng, không thu thập dữ liệu.

## Cần có

1. **Máy Mac.**
2. **Node.js 22.13 trở lên:** tải ở https://nodejs.org (bản LTS).
3. **PAO**, trình dựng video: tải `PAO-macos-arm64.zip` ở https://github.com/doytastyle-del/PAO-app/releases/latest (máy Mac chip Apple M1 trở lên), giải nén rồi kéo PAO vào thư mục Ứng dụng (`/Applications/PAO.app`). Lần đầu mở: chuột phải vào PAO › Mở › Mở, vì bản này chưa được Apple chứng nhận. Mã nguồn: https://github.com/doytastyle-del/PAO-app. Máy săn dùng trình duyệt có sẵn trong PAO để lướt, còn Kho video dùng PAO để dựng và xuất video.
4. **Claude Code** đã đăng nhập bằng gói Claude của bạn (dùng cho Kho video, lọc video, viết bài đăng và từ khóa nước ngoài): https://claude.com/claude-code. Lệnh `claude` phải chạy được trong Terminal.
5. **yt-dlp** và **ffmpeg** để tải video nhập tay: `brew install yt-dlp ffmpeg`.

## Cài đặt

Tải về thư mục Tài liệu (Documents), giữ nguyên tên thư mục `san-hang-pao` để PAO tự tìm thấy:

```sh
cd ~/Documents
git clone https://github.com/doytastyle-del/san-hang-pao.git
cd san-hang-pao
```

Bấm đúp **Cài đặt lần đầu.command**. File này kiểm tra Node.js và PAO, cài thư viện, rồi tạo một trang trống. Nếu macOS chặn file, chuột phải vào file › Mở.

## Dùng hằng ngày

1. Mở PAO.
2. Bấm đúp **Mở Săn Hàng.command**. Trang điều khiển mở ở http://127.0.0.1:3200.
3. Vào **Cài đặt › Tài khoản**:
   - đăng nhập nick Douyin (quét mã QR trong cửa sổ PAO);
   - nếu cần tải video Facebook giới hạn độ tuổi thì đăng nhập thêm nick Facebook.

   Máy không lưu mật khẩu, chỉ lưu phiên đăng nhập trong trình duyệt của PAO.
4. Ở **Trung tâm săn**, bật các ngách bạn bán rồi bấm quét, hoặc bật **Chạy liên tục** để máy tự săn.

## Cài đặt hay dùng

- **Cài đặt › Thư viện QC › Nước quét:** chọn nước cần quét. Claude tự viết từ khóa bằng tiếng của từng nước; bạn sửa được ngay trong ô từ khóa.
- **Cài đặt › Dùng chung:**
  - Thư mục dự án PAO (mặc định `~/Desktop/PAO`).
  - Thư mục Kho video (mặc định `~/Desktop/PAO/Kho video`).
  - Số video Kho làm cùng lúc.
  - Ẩn sản phẩm nặng hơn bao nhiêu kg.
- **Mẫu bài đăng:** Claude viết bài theo các bài mẫu trong `du-lieu/mau-bai-dang.txt`, các bài cách nhau bằng một dòng `-----`. Chưa có file này thì Claude chỉ viết một bài ngắn (câu mở đầu, công dụng, lời mời để lại số điện thoại).

## Dữ liệu nằm ở đâu

| Thư mục | Chứa gì |
|---|---|
| `du-lieu/` | cơ sở dữ liệu, nhật ký, phiên đăng nhập |
| `ket-qua/` | trang danh sách, ảnh, video, file Excel |
| `cau-hinh.json`, `ngach.json` | cài đặt và ngách của bạn |

Các thư mục và file này không đưa lên git.

## Lưu ý

- Máy săn chỉ đọc: không thích, không bình luận, không nhắn tin, không đặt hàng. Douyin bắt xác minh thì máy tự nghỉ, không tự giải.
- Chỉ dùng video tải về để tham khảo hoặc khi đã có quyền dùng. Tôn trọng bản quyền của người đăng.

## Phông chữ

Hanken Grotesk, giấy phép SIL OFL (`giao-dien/phong-chu/LICENSE-HankenGrotesk.txt`).

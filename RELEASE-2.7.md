# Birthday Studio 2.7.0-beta.1

Bản phát triển trên nhánh `feat/27-studio-redesign`, xuất phát từ [2.6 RC1](https://github.com/b22dccn256/birthday-for-you/commit/7a63687929348ed1958df0dc3ef9b4999af3fcef). Chỉ dùng dữ liệu mẫu khi thử. Hai job trên [GitHub Actions](https://github.com/b22dccn256/birthday-for-you/actions/runs/52714193223) thuộc commit 2.6.

## Dùng thử

- Chạy `npm run studio:serve` rồi mở [trang quản lý](http://127.0.0.1:4173/). Để dùng ngoại tuyến, chạy `npm run studio:demo` và mở `dist/studio-demo/index.html`. Dùng cùng trình duyệt, hồ sơ và địa chỉ nếu muốn tiếp tục với bản nháp cũ.
- Chọn **Tạo thiệp** để nhập tên người nhận, ngày sinh, người gửi và chọn mẫu. **Xem thử** mở thiệp tương tác mà chưa tạo dự án. **Dùng mẫu** tạo dự án có nội dung mẫu. Thay nội dung mẫu trước khi chia sẻ.
- Trong **Thiệp của tôi**, chọn dấu ba chấm để đổi tên, nhân bản, sao lưu JSON, khôi phục phiên bản trước thành bản sao hoặc chuyển vào thùng rác. Có thể tìm theo tên thiệp hoặc người nhận, kể cả khi gõ không dấu.
- Trình chỉnh sửa hỗ trợ hoàn tác và làm lại trong phiên. Dùng nút mũi tên hoặc Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z khi ở ngoài ô nhập. Studio giữ tối đa 30 bước và gộp các lần gõ liên tiếp trong cùng ô.
- Trước khi chuyển máy hoặc đổi đường dẫn, sao lưu JSON và dùng **Mở từ máy** để nhập lại. JSON mang nội dung thiệp, không kèm tên quản lý, dấu yêu thích hay lịch sử chỉnh sửa. Chỉ gửi tệp HTML đã kiểm tra.

## Điểm mới trong Beta 1

- **Thư viện mẫu** cho phép kết hợp phong cách, màu và tính năng rồi sắp xếp theo tên hoặc thứ tự đề xuất. Bộ lọc danh mục tự xuất hiện khi có từ hai danh mục. Màu được nhóm theo bảng màu của mẫu. Bấm ảnh bìa để tương tác, đánh dấu yêu thích và xem thông số trước khi dùng mẫu.
- **Trình chỉnh sửa trên máy tính** có tám mục. Nhấn tên dự án trên thanh trên cùng để đổi tên hiển thị. Đổi tên dự án không làm đổi tên người nhận. Chọn **…** để tạo mới hoặc mở JSON.
- **Xem thử** mở rộng vùng xem trước trong cửa sổ Studio. Dùng Esc để trở lại. Đổi giữa điện thoại 390 × 844 và máy tính 1280 × 800 giữ nguyên chương đang mở. Thanh **Hành trình** cho phép mở từng chương. Nút phát lại chạy lại chương hiện tại. Chế độ nhẹ trong khung thử không đặt cấu hình hiển thị cho người nhận.
- **Hoàn tất → Tải HTML** xuất thiệp ngoại tuyến. Mã điều khiển vùng xem trước và tên quản lý dự án chỉ dùng trong Studio.

## Dữ liệu và giới hạn

- Đọc metadata cũ ngay trên kho dự án hiện có. Bổ sung trường còn thiếu khi đọc và ghi lại khi người dùng thay đổi dự án. Với dự án cũ thiếu ngày tạo, lấy mốc chỉnh sửa gần nhất làm giá trị ban đầu. Không ghi lại ảnh hoặc lời nhắn thoại khi đổi tên, đánh dấu yêu thích hay chuyển vào thùng rác.
- Hai phiên bản phục hồi gần nhất vẫn nằm trong IndexedDB. Lịch sử thao tác trong phiên dùng chung các chuỗi dữ liệu ảnh và được giải phóng khi về trang chủ. Thùng rác chưa có chức năng xóa vĩnh viễn.
- Danh sách dùng ảnh bìa của mẫu. Chưa tạo thumbnail riêng từ ảnh cá nhân. Phép thử 100 mẫu dùng lại tài nguyên chung để đo hành vi danh sách, chưa đo dung lượng của 100 bộ ảnh độc lập.
- Giữ engine thiệp 2.6, schema dữ liệu v1 và cách xuất một tệp HTML độc lập. Studio riêng dựng bằng `npm run studio` vẫn vào thẳng hồ sơ lúc dựng.

## Kiểm tra

Ngày 30/12/2026, `npm run check:27` và `npm run test:android -- --all` đều trả mã 0 trên máy phát triển Windows với dữ liệu mẫu.

- WebKit 27.2, Chrome 159 mô phỏng WebView và Firefox 162.0.1 đều qua bốn thiệp, xem thử mẫu, tạo bản nháp và quay về trang quản lý. Kiểm tra bố cục Dashboard ở chiều rộng 360, 390, 768, 1024 và 1366 px.
- Mở lại dự án từ Studio 2.5, 2.6 và 2.7 Alpha 1, giữ ảnh, lời thoại hoặc hai phiên bản phục hồi trong từng bộ thử. Kiểm tra tab cũ không ghi đè thiệp đã chuyển vào thùng rác. Đã thử tải JSON sau khi phát hiện xung đột.
- Danh sách 100 dự án giả lập không đọc kho phiên bản. Danh mục 100 mẫu giả lập tìm kiếm được mà không mở iframe. HTML của bốn mẫu khớp CLI khi tắt nén ảnh.
- Kiểm tra khung chỉnh sửa từ 360 đến 1600 px, thao tác trên thiệp đã thu nhỏ, lọc kết hợp, đổi chương, hủy đổi mẫu, hoàn tác và xuất HTML. Dữ liệu mẫu không trùng byte với 30 ảnh cũ trong phép kiểm tra cục bộ.
- Khi thử với dự án 2.5, 30 lần đổi mẫu có trung vị 948 ms, tối đa 1.425 ms. Đây là số đo khi máy ảo đang chạy song song.
- Chrome 134 trên máy ảo Android 16 đã đi qua sáu chương của cả bốn mẫu, bật chế độ nhẹ và quay lại đầu thiệp. Trong Studio, đã thử chạm để hủy, áp dụng, hoàn tác đổi mẫu và mở màn hình kiểm tra xuất HTML. QEMU thoát khi dùng SwiftShader. Lần chạy thành công dùng `-gpu host -feature -Vulkan` theo [hướng dẫn máy ảo](docs/kiem-thu-26.md). Chưa xác minh trên điện thoại thật hoặc trong ứng dụng nhắn tin với bản Beta 1.

Chạy `npm run check:27` để kiểm tra hồi quy, Dashboard và trình chỉnh sửa. Để kiểm tra riêng Beta 1, chạy `npm run studio:demo` rồi `npm run test:editor`. Nếu có bản Studio cũ dùng dữ liệu mẫu, chạy `node tests/studio/dashboard.cjs <đường-dẫn-HTML-cũ>` để dựng hai phiên bản bản nháp trong hồ sơ thử, thay tệp bằng bản mới tại cùng đường dẫn, đối chiếu JSON và mở bản trước. Các tệp kiểm thử nằm trong `test-results/`.

## Mốc tiếp theo

Beta 2 sẽ bổ sung bảng chỉnh sửa kéo lên từ cạnh dưới trên điện thoại, quy trình tạo nhanh năm bước và kiểm tra hoàn tác trong hai luồng này. Cần kiểm tra bàn phím ảo, trình đọc màn hình, thiết bị thật và trình duyệt trong ứng dụng trước khi chốt 2.7.

# Birthday Studio 2.7.0-alpha.1

Bản phát triển trên nhánh `feat/27-studio-redesign`, xuất phát từ [2.6 RC1](https://github.com/b22dccn256/birthday-for-you/commit/7a63687929348ed1958df0dc3ef9b4999af3fcef). Chỉ dùng dữ liệu mẫu khi thử. Hai job trên [GitHub Actions](https://github.com/b22dccn256/birthday-for-you/actions/runs/52714193223) thuộc commit 2.6.

## Dùng thử

- Chạy `npm run studio:serve` rồi mở [trang quản lý](http://127.0.0.1:4173/). Để dùng ngoại tuyến, chạy `npm run studio:demo` và mở `dist/studio-demo/index.html`. Dùng cùng trình duyệt, hồ sơ và địa chỉ nếu muốn tiếp tục với bản nháp cũ.
- Chọn **Tạo thiệp** để nhập tên người nhận, ngày sinh, người gửi và chọn mẫu. **Xem thử** mở thiệp tương tác mà chưa tạo dự án. **Dùng mẫu** tạo dự án có nội dung mẫu. Thay nội dung mẫu trước khi chia sẻ.
- Trong **Thiệp của tôi**, chọn dấu ba chấm để đổi tên, nhân bản, sao lưu JSON, khôi phục phiên bản trước thành bản sao hoặc chuyển vào thùng rác. Có thể tìm theo tên thiệp hoặc người nhận, kể cả khi gõ không dấu.
- Trình chỉnh sửa hỗ trợ hoàn tác và làm lại trong phiên. Dùng nút mũi tên hoặc Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z khi ở ngoài ô nhập. Studio giữ tối đa 30 bước và gộp các lần gõ liên tiếp trong cùng ô.
- Trước khi chuyển máy hoặc đổi đường dẫn, sao lưu JSON và dùng **Mở từ máy** để nhập lại. JSON mang nội dung thiệp, không kèm tên quản lý, dấu yêu thích hay lịch sử chỉnh sửa. Chỉ gửi tệp HTML đã kiểm tra.

## Dữ liệu và giới hạn

- Đọc metadata cũ ngay trên kho dự án hiện có. Bổ sung trường còn thiếu khi đọc và ghi lại khi người dùng thay đổi dự án. Với dự án cũ thiếu ngày tạo, lấy mốc chỉnh sửa gần nhất làm giá trị ban đầu. Không ghi lại ảnh hoặc lời nhắn thoại khi đổi tên, đánh dấu yêu thích hay chuyển vào thùng rác.
- Hai phiên bản phục hồi gần nhất vẫn nằm trong IndexedDB. Lịch sử thao tác trong phiên dùng chung các chuỗi dữ liệu ảnh và được giải phóng khi về trang chủ. Thùng rác chưa có chức năng xóa vĩnh viễn.
- Danh sách dùng ảnh bìa của mẫu. Chưa tạo thumbnail riêng từ ảnh cá nhân. Phép thử 100 mẫu dùng lại tài nguyên chung để đo hành vi danh sách, chưa đo dung lượng của 100 bộ ảnh độc lập.
- Giữ engine thiệp 2.6, schema dữ liệu v1 và cách xuất một tệp HTML độc lập. Studio riêng dựng bằng `npm run studio` vẫn vào thẳng hồ sơ lúc dựng.

## Kiểm tra

Ngày 30/12/2026, bộ hồi quy `npm run check:26` và bài thử mới `npm run test:dashboard` trên nhánh 2.7 đều trả mã 0. Kết quả đo trên máy phát triển Windows như sau.

- WebKit 27.2, Chrome 159 mô phỏng WebView và Firefox 162.0.1 đều qua bốn thiệp, xem thử mẫu, tạo bản nháp và quay về trang quản lý. Kiểm tra bố cục Dashboard ở chiều rộng 360, 390, 768, 1024 và 1366 px.
- Mở lại dự án từ Studio 2.5 và 2.6, giữ ảnh, lời thoại hoặc hai phiên bản phục hồi trong từng bộ thử. Kiểm tra tab cũ không ghi đè thiệp đã chuyển vào thùng rác. Đã thử tải JSON sau khi phát hiện xung đột.
- Danh sách 100 dự án giả lập không đọc kho phiên bản. Danh mục 100 mẫu giả lập tìm kiếm được mà không mở iframe. HTML của bốn mẫu khớp CLI khi tắt nén ảnh.
- Kiểm tra riêng 30 lần đổi mẫu với dự án cũ có trung vị 794 ms và tối đa 1.125 ms. Dữ liệu mẫu không trùng byte với 30 ảnh cũ trong phép kiểm tra cục bộ.
- Kết quả Android 16 của phiên bản 2.6 không được tính cho 2.7. Chưa chạy thử 2.7 trên máy ảo Android hay điện thoại thật.

Chạy `npm run check:27` để kiểm tra hồi quy và Dashboard. Nếu có bản Studio cũ dùng dữ liệu mẫu, chạy `node tests/studio/dashboard.cjs <đường-dẫn-HTML-cũ>` để dựng hai phiên bản bản nháp trong hồ sơ thử, thay tệp bằng bản mới tại cùng đường dẫn, đối chiếu JSON và mở bản trước. Các tệp kiểm thử nằm trong `test-results/`.

## Mốc tiếp theo

Hoàn thiện chế độ xem trước điện thoại và máy tính, bộ lọc mẫu, bố cục biên tập cho máy tính, bảng chỉnh sửa trên điện thoại và quy trình tạo nhanh năm bước. Cần kiểm tra bàn phím ảo, trình đọc màn hình, thiết bị thật và trình duyệt trong ứng dụng trước khi chốt 2.7.

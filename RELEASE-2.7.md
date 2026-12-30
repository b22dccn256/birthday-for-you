# Birthday Studio 2.7.0-beta.2

Bản phát triển trên nhánh `feat/27-studio-redesign`, xuất phát từ [2.6 RC1](https://github.com/b22dccn256/birthday-for-you/commit/7a63687929348ed1958df0dc3ef9b4999af3fcef). Chỉ dùng dữ liệu mẫu khi thử. Hai job trên [GitHub Actions](https://github.com/b22dccn256/birthday-for-you/actions/runs/52714193223) thuộc commit 2.6.

## Dùng thử

- Chạy `npm run studio:serve` rồi mở [trang quản lý](http://127.0.0.1:4173/). Để dùng ngoại tuyến, chạy `npm run studio:demo` và mở `dist/studio-demo/index.html`. Dùng cùng trình duyệt, hồ sơ và địa chỉ nếu muốn tiếp tục với bản nháp cũ.
- Chọn **Tạo thiệp** để nhập tên người nhận, ngày sinh, người gửi và chọn mẫu. **Xem thử** mở thiệp tương tác mà chưa tạo dự án. **Dùng mẫu** tạo dự án có nội dung mẫu. Thay nội dung mẫu trước khi chia sẻ.
- Trong **Thiệp của tôi**, chọn dấu ba chấm để đổi tên, nhân bản, sao lưu JSON, khôi phục phiên bản trước thành bản sao hoặc chuyển vào thùng rác. Có thể tìm theo tên thiệp hoặc người nhận, kể cả khi gõ không dấu.
- Trình chỉnh sửa hỗ trợ hoàn tác và làm lại trong phiên. Dùng nút mũi tên hoặc Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z khi ở ngoài ô nhập. Studio giữ tối đa 30 bước và gộp các lần gõ liên tiếp trong cùng ô.
- Trước khi chuyển máy hoặc đổi đường dẫn, sao lưu JSON và dùng **Mở từ máy** để nhập lại. JSON mang nội dung thiệp, không kèm tên quản lý, dấu yêu thích hay lịch sử chỉnh sửa. Chỉ gửi tệp HTML đã kiểm tra.

## Tạo nhanh trong Beta 2

1. Từ trang chủ, chọn **Tạo nhanh** để lọc, xem thử và chọn mẫu. Chưa có dự án nào được lưu ở bước này.
2. Nhập tên người nhận và ngày sinh. Có thể thêm người gửi và chọn mối quan hệ để nhận gợi ý lời chúc. **Quay lại** giữ thông tin khi đổi mẫu. Mối quan hệ chỉ dùng trong phiên và không đi vào JSON hay HTML.
3. Thêm ảnh hoặc bỏ chọn **Đưa album vào thiệp**. Lần tải ảnh đầu trong luồng nhanh sẽ thay bộ ảnh mẫu còn nguyên. Kéo ảnh thu nhỏ hoặc dùng hai nút mũi tên để đổi thứ tự. Chọn **Chỉnh kỷ niệm** để thêm chú thích. Hoàn tác sẽ khôi phục bộ ảnh trước đó.
4. Viết thư hoặc dùng một lời chúc gợi ý. Có thể thêm lời nhắn thoại kèm bản chữ nếu mẫu hỗ trợ và chọn có gửi phiếu quà hay không. Studio giữ dữ liệu của chương đã tắt trong bản nháp và JSON.
5. Xem lại từng chương, kiểm tra các phần còn giống nội dung mẫu và sao lưu JSON. Chọn **Kiểm tra & tải HTML** để kiểm tra ảnh, người nhận, nội dung và dung lượng, sau đó chọn **Tải HTML**. Cảnh báo nội dung mẫu là gợi ý so sánh với mẫu hiện tại. Người tạo cần đọc lại toàn bộ thiệp trước khi gửi.

Khi đã có dự án, **Studio nâng cao** dùng chung bản nháp, ảnh và lịch sử hoàn tác. Mở lại bản nháp sau khi rời phiên sẽ vào trình chỉnh sửa nâng cao. Trên điện thoại, dùng tay nắm hoặc hai mũi tên để chọn ba mức chiều cao của bảng chỉnh sửa. Các mục **Quà**, **Âm thanh**, **Chương** và **Thiết kế** nằm trong **Thêm**.

## Các chức năng từ Beta 1

- **Thư viện mẫu** cho phép kết hợp phong cách, màu và tính năng rồi sắp xếp theo tên hoặc thứ tự đề xuất. Bộ lọc danh mục tự xuất hiện khi có từ hai danh mục. Màu được nhóm theo bảng màu của mẫu. Bấm ảnh bìa để tương tác, đánh dấu yêu thích và xem thông số trước khi dùng mẫu.
- **Trình chỉnh sửa trên máy tính** có tám mục. Nhấn tên dự án trên thanh trên cùng để đổi tên hiển thị. Đổi tên dự án không làm đổi tên người nhận. Chọn **…** để tạo mới hoặc mở JSON.
- **Xem thử** mở rộng vùng xem trước trong cửa sổ Studio. Dùng Esc để trở lại. Đổi giữa điện thoại 390 × 844 và máy tính 1280 × 800 giữ nguyên chương đang mở. Thanh **Hành trình** cho phép mở từng chương. Nút phát lại chạy lại chương hiện tại. Chế độ nhẹ trong khung thử không đặt cấu hình hiển thị cho người nhận.
- **Hoàn tất → Tải HTML** xuất thiệp ngoại tuyến. Mã điều khiển vùng xem trước và tên quản lý dự án chỉ dùng trong Studio.

## Dữ liệu và giới hạn

- Đọc metadata cũ ngay trên kho dự án hiện có. Bổ sung trường còn thiếu khi đọc và ghi lại khi người dùng thay đổi dự án. Với dự án cũ thiếu ngày tạo, lấy mốc chỉnh sửa gần nhất làm giá trị ban đầu. Không ghi lại ảnh hoặc lời nhắn thoại khi đổi tên, đánh dấu yêu thích hay chuyển vào thùng rác.
- Hai phiên bản phục hồi gần nhất vẫn nằm trong IndexedDB. Lịch sử thao tác trong phiên dùng chung các chuỗi dữ liệu ảnh và được giải phóng khi về trang chủ. Thùng rác chưa có chức năng xóa vĩnh viễn.
- Danh sách dùng ảnh bìa của mẫu. Chưa tạo thumbnail riêng từ ảnh cá nhân. Phép thử 100 mẫu dùng lại tài nguyên chung để đo hành vi danh sách, chưa đo dung lượng của 100 bộ ảnh độc lập.
- Giữ engine thiệp 2.6, schema dữ liệu v1 và cách xuất một tệp HTML độc lập. Studio riêng dựng bằng `npm run studio` vẫn vào thẳng hồ sơ lúc dựng.

## Kiểm tra Beta 1

Ngày 30/12/2026, `npm run check:27` và `npm run test:android -- --all` đều trả mã 0 trên máy phát triển Windows với dữ liệu mẫu.

- WebKit 27.2, Chrome 159 mô phỏng WebView và Firefox 162.0.1 đều qua bốn thiệp, xem thử mẫu, tạo bản nháp và quay về trang quản lý. Kiểm tra bố cục Dashboard ở chiều rộng 360, 390, 768, 1024 và 1366 px.
- Mở lại dự án từ Studio 2.5, 2.6 và 2.7 Alpha 1, giữ ảnh, lời thoại hoặc hai phiên bản phục hồi trong từng bộ thử. Kiểm tra tab cũ không ghi đè thiệp đã chuyển vào thùng rác. Đã thử tải JSON sau khi phát hiện xung đột.
- Danh sách 100 dự án giả lập không đọc kho phiên bản. Danh mục 100 mẫu giả lập tìm kiếm được mà không mở iframe. HTML của bốn mẫu khớp CLI khi tắt nén ảnh.
- Kiểm tra khung chỉnh sửa từ 360 đến 1600 px, thao tác trên thiệp đã thu nhỏ, lọc kết hợp, đổi chương, hủy đổi mẫu, hoàn tác và xuất HTML. Dữ liệu mẫu không trùng byte với 30 ảnh cũ trong phép kiểm tra cục bộ.
- Khi thử với dự án 2.5, 30 lần đổi mẫu có trung vị 948 ms, tối đa 1.425 ms. Đây là số đo khi máy ảo đang chạy song song.
- Chrome 134 trên máy ảo Android 16 đã đi qua sáu chương của cả bốn mẫu, bật chế độ nhẹ và quay lại đầu thiệp. Trong Studio, đã thử chạm để hủy, áp dụng, hoàn tác đổi mẫu và mở màn hình kiểm tra xuất HTML. QEMU thoát khi dùng SwiftShader. Lần chạy thành công dùng `-gpu host -feature -Vulkan` theo [hướng dẫn máy ảo](docs/kiem-thu-26.md). Chưa xác minh trên điện thoại thật hoặc trong ứng dụng nhắn tin với bản Beta 1.

## Kiểm tra Beta 2

Ngày 30/12/2026, hai job trên [GitHub Actions của commit 2271cbb](https://github.com/b22dccn256/birthday-for-you/actions/runs/52778638977) đều thành công. Lượt chạy đó diễn ra trước khi thêm `test:mobile` vào CI.

Kết quả cục bộ trên Windows với dữ liệu mẫu

- Luồng tạo nhanh chạy ngoại tuyến từ chọn mẫu đến xuất HTML và sao lưu JSON. Đã thử quay lại đổi mẫu, đảo thứ tự ảnh, hoàn tác và làm lại, bỏ chương quà, mở Studio nâng cao và tải lại dự án. Các kích thước kiểm tra từ 320 đến 1366 px, gồm màn hình ngang 844 × 390.
- Mở dữ liệu thử Beta 1 tại cùng đường dẫn giữ nguyên JSON, tài nguyên và hai phiên bản khôi phục. Với dự án 2.5, 30 lần đổi mẫu có trung vị 763 ms và tối đa 991 ms. Khi tắt nén ảnh, HTML của cả bốn mẫu trùng từng byte với bản dựng bằng CLI.
- Chrome 134 trên máy ảo Android 16 đã đi qua sáu chương của bốn mẫu và kiểm tra đổi mẫu, hủy, áp dụng, hoàn tác và xem lại bản xuất. Khi bàn phím ảo mở, ô chữ ký và ô thư nằm trọn trong vùng hiển thị. Dữ liệu nhập còn nguyên khi chuyển tab và tự lưu.

Chạy `npm run check:27` để kiểm tra hồi quy, Dashboard, trình chỉnh sửa và luồng tạo nhanh. Để kiểm tra riêng luồng mới, chạy `npm run studio:demo` rồi `npm run test:mobile`. Nếu có bản Studio cũ dùng dữ liệu mẫu, chạy `node tests/studio/dashboard.cjs <đường-dẫn-HTML-cũ>` để tạo hai phiên bản bản nháp trong hồ sơ thử, thay tệp bằng bản mới tại cùng đường dẫn, đối chiếu JSON và mở bản trước. Các tệp kiểm thử nằm trong `test-results/`.

Trên [máy ảo Android dành riêng cho thử nghiệm](docs/kiem-thu-26.md), bật bàn phím ảo kể cả khi có bàn phím vật lý. Sau khi kết nối Chrome qua ADB, chạy `npm run test:android -- --all` và `npm run test:android -- --keyboard` lần lượt. Bài thử bàn phím dùng dữ liệu mẫu, lưu một bản nháp trên máy ảo và kiểm tra ô chữ ký, ô viết thư, chuyển tab và tự lưu.

## Mốc tiếp theo

RC1 tập trung vào kiểm thử và sửa lỗi. Cần kiểm tra trình đọc màn hình, thiết bị thật, vùng an toàn trên iPhone và trình duyệt trong ứng dụng trước khi chốt 2.7.

# Lumière d’hiver

**Thiệp sinh nhật 3D tương tác trên trình duyệt · 2.0 cục bộ**

[Website phiên bản trước](https://b22dccn256.github.io/birthday-for-you/) · [Cách sử dụng](#cách-sử-dụng) · [Công nghệ](#công-nghệ) · [Kiểm thử](#kiểm-thử)

Sáu cảnh nối tiếp nhau trên một mặt hồ mùa đông. Khi người xem thổi nến, ánh sáng trên bánh và bầu trời cùng chuyển từ ban ngày sang đêm. Toàn bộ trải nghiệm chạy trong trình duyệt và có thể mở ngoại tuyến từ một tệp HTML.

## Cách sử dụng

1. Mở website trên điện thoại hoặc máy tính và chọn **Mở thiệp**. Nhấn **Bật nhạc** nếu muốn nghe nhạc nền.
2. Vuốt qua album hoặc chọn biểu tượng lưới để tìm nhanh một ảnh. Chạm ảnh giữa hoặc tấm ảnh người tuyết cầm để xem toàn ảnh. Trên máy tính, chọn album rồi dùng phím **←** và **→**.
3. Chọn **Đến bàn tiệc**, kéo để xoay bánh rồi nhấn **Ước và thổi nến**. Hiệu ứng tự chạy mà không cần quyền truy cập micro.
4. Chạm con dấu để đọc thư, mở hộp quà rồi chọn **Ngắm cực quang**. Dùng các nút ở chân trang để quay lại một cảnh bất kỳ.

**Lưu bưu thiếp** — Từ album, chọn ảnh rồi chạm bông tuyết ở góc trên bên trái. Chạm quả cầu để đổi ảnh. Chọn **Lưu bưu thiếp** để lưu tệp PNG 1080 × 1350 px về máy.

**Xem ngoại tuyến** — Mở `dist/tran/index.html` (thiệp riêng) hoặc `dist/demo/index.html` (bản mẫu) bằng trình duyệt. Các liên kết đến trang bên ngoài cần kết nối Internet.

Trong album, nhấn nút đếm ảnh rồi chọn **Dòng thời gian** để xem chú thích theo thứ tự người gửi chọn. Nhấn lại để trở về lưới. Chọn một ảnh để đồng bộ với người tuyết và quả cầu. Dùng Tab, Enter và Escape khi thao tác bằng bàn phím.

## Dựng thiệp 2.0

Dùng Node.js 22 và chạy `npm ci` khi thiết lập máy mới. Sau khi cài phụ thuộc, chỉ cần gửi một tệp HTML đã dựng. Tệp ở gốc dự án vẫn là bản cũ.

| Mục đích | Lệnh | Hồ sơ nguồn | Tệp xuất |
| --- | --- | --- | --- |
| Thiệp chính trên máy | `npm run build` | `private/card.json` | `dist/tran/index.html` |
| Bản mẫu | `npm run build:demo` | `cards/demo/card.json` | `dist/demo/index.html` |

**Sao lưu thư mục private** ở nơi riêng tư. Git bỏ qua cả thư mục này và dist. Không ghi đè hồ sơ có sẵn. Để tạo thiệp thứ hai trên máy mới, sao chép thư mục cards/demo thành private rồi chỉnh card.json. Đặt ảnh riêng trong private/photos. Khi sửa hồ sơ, dựng lại trước khi mở hoặc kiểm thử.

- Giữ `schemaVersion` bằng 1. Đặt `id`, tên người nhận `recipient`, chữ ký `sender` (có thể để trống) và ngày `date` dạng YYYY-MM-DD. Mỗi phần tử trong `letter` là một đoạn văn, có thể chèn `{recipient}`. Mỗi phần tử trong `gifts` là cặp tiêu đề và nội dung. `links` tùy chọn chứa các cặp nhãn và URL HTTPS.
- Mỗi mục `memories` có ID duy nhất, `file` dạng photos/ten-anh.jpg (cũng nhận png và webp), mô tả `alt` và tùy chọn `caption`, `date`, `focus` (vị trí dọc 0–100%). Bốn ảnh nền dùng chung có đường dẫn như bản mẫu. Cần ít nhất một ảnh và một quà.
- `theme` nhận winter hoặc amber. Mảng `chapters` bắt đầu bằng intro, kết thúc bằng end, có letter và có thể thêm album, party, present theo thứ tự mong muốn. Ẩn chương không loại dữ liệu khỏi tệp HTML.
- Chỉ chia sẻ tệp xuất đã kiểm tra. Bản gốc tại index.html và assets/photos vẫn nằm trong Git. Không đưa thư mục dự án lên dịch vụ lưu trữ tĩnh.

## Công nghệ

| Thành phần | Vai trò |
| --- | --- |
| Three.js và WebGL 2 | Dựng tinh thể băng, bánh và hộp quà. Điều khiển góc nhìn, vật liệu và nguồn sáng theo tương tác. |
| Canvas 2D | Vẽ tuyết, cực quang, pháo hoa và chữ từ các hạt sáng. Kết xuất bưu thiếp ngay trên thiết bị. |
| CSS, Web Animations API và Motion | Tạo chiều sâu cho album, điều phối chuyển cảnh và hiệu ứng mở quà. |
| Web Audio API | Tổng hợp giai điệu sau thao tác bật nhạc của người xem. |
| esbuild và Node.js | Đóng gói JavaScript, CSS, ảnh và phông chữ vào một tệp HTML độc lập. |
| Playwright và Chrome | Kiểm tra điều hướng, hiển thị và tương tác trong điều kiện ngoại tuyến. |

Khi WebGL 2 không khả dụng, trình duyệt dùng ảnh kết xuất sẵn cho các vật thể 3D. Người xem vẫn có thể thổi nến, đọc thư và mở quà. Trang cũng tôn trọng tùy chọn giảm chuyển động của hệ điều hành.

## Nghiệm thu 2.0 trên máy

Chạy `npm run release:local` để dựng cả hai tệp, kiểm tra dữ liệu riêng của thiệp chính có mặt đúng nơi và chạy kiểm thử trên từng bản. Lệnh này cần hồ sơ cá nhân và không dùng trên CI. Bản demo chỉ được phục vụ tạm thời tại 127.0.0.1 trong bài kiểm tra phát hành. Không có bước tải tệp lên mạng.

- Khi dựng, chương trình báo tổng dung lượng ảnh trước mã hóa và cảnh báo nếu HTML lớn hơn 110% mốc dung lượng của bản tương ứng.
- `npm run test:release` thử bản riêng không có WebGL, sau đó ngắt cả Canvas và âm thanh. Bài kiểm tra chuyển chương liên tiếp 10 vòng rồi đếm các bộ hẹn giờ, yêu cầu vẽ khung hình và phiên âm thanh. Xem số đo trong `test-results/release.json`. Thời gian click đầu tiên bao gồm cả thời gian trình duyệt tự động chờ nút ổn định.
- Trước khi gửi, dùng chính tệp HTML trong trình duyệt trên Android và iPhone. Kiểm tra ngay cả khi mất mạng, xoay ngang ở đoạn thư, chạm đổi ảnh và lưu bưu thiếp. Ghi lại tên trình duyệt, cách mở tệp và kết quả. Nếu trình xem tệp chỉ hiển thị ảnh tĩnh, chưa thể coi là đạt.

## Kiểm thử

Môi trường kiểm thử sử dụng Node.js 22, npm và Google Chrome. Với các phụ thuộc đã cài đặt, chạy `npm run build` để cập nhật bản HTML trước khi kiểm thử.

| Lệnh | Phạm vi |
| --- | --- |
| `npm run test:all` | Kiểm tra cấu hình, cách ly, ngoại tuyến và ba bộ bên dưới cho thiệp chính (30 ảnh, sáu chương). |
| `npm run test:demo` | Cùng quy trình cho mẫu chuẩn bốn ảnh, không cần private. |
| `npm test` | Tên và ngày trên thiệp, hành trình qua sáu cảnh, điều khiển nhạc, xuất PNG và chế độ thiếu WebGL. |
| `npm run test:arrival` | Cảnh mở đầu, vị trí nút chính và thời gian hiển thị trên nhiều kích thước màn hình. |
| `npm run test:chapters` | Bố cục các cảnh tiếp theo, chọn ảnh, đồng bộ album với quả cầu và nhịp vẽ WebGL. |

Các kiểm thử hồi quy dùng nội dung và thứ tự chương chuẩn của mỗi bản. Khi thiết kế thiệp mới, cập nhật kỳ vọng kiểm thử tương ứng. Playwright ghi ảnh chụp và số liệu vào `test-results/`. Hãy kiểm tra ảnh chụp trước khi đính kèm vào báo lỗi công khai.

## Quyền riêng tư và sử dụng lại

- Ảnh chọn qua **Chọn ảnh trên máy** chỉ thay đổi album trong phiên xem hiện tại. Trình duyệt xử lý ảnh tại chỗ. Tải lại trang để trở về album mặc định.
- Nội dung đi kèm bản phát hành có thể được xem công khai. Vui lòng tôn trọng quyền riêng tư của những người xuất hiện trong ảnh.
- Vui lòng xin phép chủ sở hữu trước khi sao chép, đăng lại hoặc sử dụng mã nguồn, thiết kế và nội dung của dự án cho mục đích khác. Thư viện và phông chữ tuân theo giấy phép riêng được đính kèm trong bản dựng.

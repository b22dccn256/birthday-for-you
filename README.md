# Lumière d’hiver

**Thiệp sinh nhật 3D tương tác trên trình duyệt**

[Mở website](https://b22dccn256.github.io/birthday-for-you/) · [Cách sử dụng](#cách-sử-dụng) · [Công nghệ](#công-nghệ) · [Kiểm thử](#kiểm-thử)

Sáu cảnh nối tiếp nhau trên một mặt hồ mùa đông. Khi người xem thổi nến, ánh sáng trên bánh và bầu trời cùng chuyển từ ban ngày sang đêm. Toàn bộ trải nghiệm chạy trong trình duyệt và có thể mở ngoại tuyến từ một tệp HTML.

## Cách sử dụng

1. Mở website trên điện thoại hoặc máy tính và chọn **Mở thiệp**. Nhấn **Bật nhạc** nếu muốn nghe nhạc nền.
2. Vuốt qua album hoặc chọn biểu tượng lưới để tìm nhanh một ảnh. Chạm ảnh giữa hoặc tấm ảnh người tuyết cầm để xem toàn ảnh. Trên máy tính, chọn album rồi dùng phím **←** và **→**.
3. Chọn **Đến bàn tiệc**, kéo để xoay bánh rồi nhấn **Ước và thổi nến**. Hiệu ứng tự chạy mà không cần quyền truy cập micro.
4. Chạm con dấu để đọc thư, mở hộp quà rồi chọn **Ngắm cực quang**. Dùng các nút ở chân trang để quay lại một cảnh bất kỳ.

**Lưu bưu thiếp** — Từ album, chọn ảnh rồi chạm bông tuyết ở góc trên bên trái. Chạm quả cầu để đổi ảnh. Chọn **Lưu bưu thiếp** để lưu tệp PNG 1080 × 1350 px về máy.

**Xem ngoại tuyến** — Nếu đã có bản phát hành, mở `index.html` bằng trình duyệt. Các liên kết đến trang bên ngoài cần kết nối Internet.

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

## Kiểm thử

Môi trường kiểm thử sử dụng Node.js 22, npm và Google Chrome. Với các phụ thuộc đã cài đặt, chạy `npm run build` để cập nhật bản HTML trước khi kiểm thử.

| Lệnh | Phạm vi |
| --- | --- |
| `npm test` | Hành trình qua sáu cảnh, điều khiển nhạc, xuất PNG và chế độ thiếu WebGL. |
| `npm run test:arrival` | Cảnh mở đầu, vị trí nút chính và thời gian hiển thị trên nhiều kích thước màn hình. |
| `npm run test:chapters` | Bố cục các cảnh tiếp theo, chọn ảnh, đồng bộ album với quả cầu và nhịp vẽ WebGL. |

Playwright ghi ảnh chụp và số liệu vào `test-results/`. Hãy kiểm tra ảnh chụp trước khi đính kèm vào báo lỗi công khai.

## Quyền riêng tư và sử dụng lại

- Ảnh chọn qua **Chọn ảnh trên máy** chỉ thay đổi album trong phiên xem hiện tại. Trình duyệt xử lý ảnh tại chỗ. Tải lại trang để trở về album mặc định.
- Nội dung đi kèm bản phát hành có thể được xem công khai. Vui lòng tôn trọng quyền riêng tư của những người xuất hiện trong ảnh.
- Vui lòng xin phép chủ sở hữu trước khi sao chép, đăng lại hoặc sử dụng mã nguồn, thiết kế và nội dung của dự án cho mục đích khác. Thư viện và phông chữ tuân theo giấy phép riêng được đính kèm trong bản dựng.

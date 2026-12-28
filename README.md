# Một mùa đông dành cho Trần

**Birthday For You · V3.1 · Lumière d’hiver**

Một tấm thiệp sinh nhật tương tác gồm sáu cảnh, từ mặt hồ băng buổi sớm đến đêm cực quang. Toàn bộ hình ảnh, phông chữ, âm nhạc và mã chạy trong một tệp HTML độc lập.

[Mở thiệp trên điện thoại](https://b22dccn256.github.io/birthday-for-you/) hoặc [tải thiệp ngoại tuyến](https://github.com/b22dccn256/birthday-for-you/raw/refs/heads/main/index.html) và mở tệp `index.html` trong trình duyệt hiện đại. Nếu trình duyệt hiển thị mã nguồn, hãy lưu tệp về máy trước khi mở.

> Chúc cậu một năm đủ bận để có chuyện hay kể, đủ rảnh để kể hết cho tớ nghe.

![Album mùa đông và người tuyết cầm ảnh](album.png)

## Sáu cảnh trên mặt hồ mùa đông

| Cảnh | Trải nghiệm |
| --- | --- |
| 01 · Lời mời | Tinh thể băng đổi ánh sáng theo con trỏ. Chọn **Mở thiệp** bất cứ lúc nào. |
| 02 · Miền ký ức | Vuốt, dùng phím mũi tên hoặc chọn ảnh hai bên. Người tuyết cầm đúng tấm ảnh đang xem. Nhấn ảnh giữa để phóng to. Chạm biểu tượng lưới cạnh số ảnh để chọn nhanh một trong 37 tấm. |
| 03 · Bàn tiệc | Kéo hoặc dùng phím mũi tên khi chọn bánh để xoay mô hình 3D. Sau khi thổi, ba ngọn nến tắt lần lượt. Bánh vẫn hiện dưới ánh trăng trước khi phong thư xuất hiện. |
| 04 · Lá thư | Chạm con dấu bạc để mở phong thư. Có thể đến thẳng lời chúc bằng nút **Đọc thư** ở album hoặc bàn tiệc. |
| 05 · Món quà | Chạm hộp quà để mở nắp, nhận một trong bốn phiếu và bốc lại nếu thích. |
| 06 · Cực quang | Những hạt sáng ghép thành lời chúc trên nền trời đêm. Chọn **Xem lại hành trình** để trở về hồ băng buổi sáng. |

Chạm bông tuyết cạnh ngày sinh để mở quả cầu kỷ niệm. Chạm quả cầu để đổi ảnh hoặc lưu bưu thiếp PNG 1080 × 1350. Từ album, sáu nút ở chân trang cho phép chuyển cảnh tự do. Nhạc chỉ phát khi người xem chọn **Bật nhạc**.

### Khả năng truy cập và quyền riêng tư

- Thiệp tôn trọng tùy chọn giảm chuyển động. Khi thiết bị thiếu WebGL 2, ảnh kết xuất sẵn thay thế tinh thể, bánh và hộp quà. Vẫn có thể thổi nến và nhận quà.
- 37 ảnh mặc định được nhúng sẵn trong bản phát hành công khai. Ảnh chọn thêm từ máy chỉ dùng trong phiên xem hiện tại. Thiệp không tải ảnh lên máy chủ.
- Các liên kết Instagram và Facebook ở cảnh cuối chỉ mở khi người xem chọn và cần Internet. Hành trình chính hoạt động ngoại tuyến.

## Phát triển

Dùng Node.js 22, npm và Google Chrome cho các bài kiểm thử. Three.js dựng mô hình, Canvas 2D vẽ tuyết và cực quang, Motion xử lý hiệu ứng phiếu quà. Phong cảnh ngang và dọc được tạo riêng cho thiệp bằng ImageGen. Bản dựng nhúng giấy phép thư viện và phông chữ Be Vietnam Pro, Cormorant Garamond.

```sh
npm ci
npm run build
npm test
npm run test:arrival
npm run test:chapters
```

Playwright mở trực tiếp tệp HTML trong Chrome ở chế độ ngoại tuyến. Kết quả cục bộ nằm trong `test-results/`.

- `npm test` kiểm tra hành trình ở bốn chiều rộng, gồm cả trường hợp thiếu WebGL, tải PNG và điều khiển nhạc.
- `npm run test:arrival` kiểm tra chín cấu hình của cảnh đầu và ghi số liệu vào `arrival/report.json`.
- `npm run test:chapters` kiểm tra bố cục cảnh 02–06 ở tám kích thước, đối chiếu 37 ảnh với người tuyết và quả cầu, thử chọn ảnh từ máy và ghi số liệu vào `chapters/report.json`. Nhịp gọi requestAnimationFrame và nhịp vẽ WebGL được đo riêng.

| Tệp hoặc thư mục | Nội dung |
| --- | --- |
| `src/page.html` | Lời chúc, lá thư và bố cục |
| `src/config.js` | Nội dung bốn phiếu quà |
| `src/main.js` | Chuyển cảnh, phong thư và xuất bưu thiếp |
| `src/scenes/` | Tinh thể, album, bánh, nhạc và hộp quà |
| `src/effects/` | Tuyết rơi, chữ hạt sáng, cực quang và pháo hoa |
| `src/styles/` | Kiểu chữ, màu sắc, chuyển động và bố cục thích ứng |
| `assets/` | Phong cảnh, mô hình kết xuất sẵn, người tuyết và album |
| `build.cjs` | Đóng gói toàn bộ tài nguyên vào `index.html` |

Để thay ảnh, giữ nguyên tên tệp trong `assets/photos/` và sửa chú thích trong `src/scenes/memories.js`. Sau khi chỉnh sửa mã nguồn, chạy lại `npm run build` và commit cả `index.html` để cập nhật bản phát hành.

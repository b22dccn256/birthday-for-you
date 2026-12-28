# Một mùa đông dành cho Trần

[Tải bản HTML ngoại tuyến](https://github.com/b22dccn256/birthday-for-you/raw/refs/heads/main/index.html)

> Chúc cậu một năm đủ bận để có chuyện hay kể, đủ rảnh để kể hết cho tớ nghe.

![Album mùa đông và người tuyết cầm ảnh](album.png)

## Sáu cảnh từ rừng tuyết đến cực quang

Mở thiệp để gặp người tuyết, vuốt qua những tấm ảnh rồi đến bàn tiệc. Kéo bánh để xoay, ước một điều và thổi nến. Khi trời tối, chạm con dấu để đọc thư, mở quà và ngắm cực quang.

- Chọn **Đọc thư** để đi thẳng tới lời chúc. Sáu nút ở chân trang cho phép chuyển cảnh tự do.
- Nhạc chỉ phát khi chọn **Bật nhạc**. Trang tôn trọng tùy chọn giảm chuyển động và có ảnh bánh dự phòng khi thiếu WebGL 2.
- Chạm bông tuyết cạnh ngày sinh để mở quả cầu kỷ niệm. Chạm vào quả cầu để đổi ảnh hoặc lưu bưu thiếp PNG.
- Album mặc định gồm bảy ảnh được nhúng trong thiệp. Ảnh chọn từ thiết bị chỉ tồn tại trong phiên xem hiện tại và không được tải lên máy chủ.

## Phát triển

Dùng Node.js 22 và npm. Các thư viện chính gồm Three.js, Motion và Lucide. Bản dựng nhúng phông Be Vietnam Pro, hình ảnh, CSS và JavaScript vào một tệp HTML.

```sh
npm ci
npm run build
npm test
```

Kiểm thử cần Google Chrome. Playwright chạy ngoại tuyến ở chiều rộng 360, 390, 430 và 1280 px, bao gồm chế độ giảm chuyển động và trường hợp không có WebGL. Ảnh kiểm thử nằm trong `test-results/`.

| Tệp hoặc thư mục | Nội dung |
| --- | --- |
| `src/page.html` | Lời chúc, lá thư và bố cục |
| `src/config.js` | Nội dung các phiếu quà |
| `src/main.js` | Chuyển cảnh, phong thư và xuất bưu thiếp |
| `src/scenes/` | Album, bánh 3D, nhạc và hộp quà |
| `src/effects/` | Rừng tuyết, tuyết rơi và pháo hoa |
| `src/styles/` | Giao diện và bố cục màn hình nhỏ |
| `assets/` | Người tuyết và ảnh bánh dự phòng |
| `index.html` | Bản phát hành dùng cho GitHub Pages và xem ngoại tuyến |

Để thay ảnh, giữ nguyên tên tệp trong `assets/photos/` và sửa chú thích trong `src/scenes/memories.js`. Sau khi chỉnh sửa mã nguồn, chạy lại `npm run build` và commit cả `index.html` để cập nhật bản phát hành.

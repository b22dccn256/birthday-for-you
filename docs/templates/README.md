# Viết mẫu cho Birthday For You 2.6

Mỗi thư mục `templates/<id>/v<số>/` là một phiên bản độc lập. Studio và công cụ dựng dùng chung danh mục, bộ kiểm tra hồ sơ, dữ liệu cảnh và hàm dựng HTML. Cần Node.js 22, npm và Chrome để chạy đủ bài thử cục bộ. Sau khi dựng, người nhận chỉ cần trình duyệt.

## Tạo mẫu bằng cấu hình

Chạy từ thư mục gốc, dùng ID chữ thường bắt đầu bằng chữ cái, dài tối đa 48 ký tự. Lệnh tạo từ chối ghi đè thư mục có sẵn.

```sh
npm ci
npm run template:create -- galaxy
npm run template:list
npm run template:validate -- galaxy
npm run template:preview -- galaxy
npm run template:test -- galaxy
npm run template:build -- galaxy
npm run template:benchmark -- galaxy
npm run studio:demo
```

Mở `dist/templates/galaxy/v1/index.html` và `dist/studio-demo/index.html`. Khi sửa JSON hay tài nguyên, dựng lại cả thiệp và Studio. Lệnh tạo sao chép cấu hình cơ bản của Winter, đặt trạng thái `draft` và dùng lại ảnh dùng chung. Mẫu thử trong thư mục này cũng xuất hiện khi dựng Studio. Giữ mẫu thử ngoài nhánh phát hành nếu chưa muốn phân phối.

Lệnh không có ID sẽ duyệt tất cả phiên bản. Dùng `galaxy@1` để chọn chính xác một phiên bản. Lệnh preview tạo `desktop.jpg`, `mobile.jpg` và `thumbnail.jpg` bên cạnh HTML. Chỉ thêm cấu hình cùng tài nguyên nguồn vào Git.

## Sửa những tệp nào

| Tệp | Nội dung |
| --- | --- |
| `manifest.json` | ID, phiên bản, family, tên, mô tả, thứ tự, tác giả, trạng thái, quyền truy cập, đối tượng, ngôn ngữ, chương, tính năng, tệp tài nguyên, nội dung mặc định và yêu cầu engine. |
| `tokens.json` | Màu, phông chữ, bộ lọc nền, bánh, hộp quà, hạt, bưu thiếp, chuyển động và cao độ âm thanh. |
| `scenes.json` | Chọn cách hiển thị từng cảnh từ danh mục trong `schemas/scenes.schema.json`. |
| `sample.json` | Thiệp ví dụ schema v1. Giữ ID ảnh nhất quán giữa các mẫu để thay đúng vị trí. Dùng dữ liệu giả lập. |
| `credits.json` | Tác giả, nguồn và trạng thái xác minh quyền. Giữ `pending` khi chưa có xác nhận. |

Amber có family `winter` nhưng được ghim bằng ID riêng. Family phân nhóm mẫu, không tự động kế thừa thay đổi. Các trường hợp lệ nằm trong [bộ schema](../../schemas/). Bộ kiểm tra trong `tools/profile.cjs` kiểm tra thêm ngày, ID ảnh, đường dẫn, URL, lời thoại và dữ liệu theo chương. Cảnh đầu và cuối lần lượt là `intro` và `end`. Mọi thiệp đều có `letter`.

## Quản lý ảnh

- `backgrounds` có bốn vị trí `dawn`, `portrait`, `dusk`, `evening` ứng với ngày ngang, ngày dọc, đêm ngang, đêm dọc. Có thể dùng chung tệp.
- `shared/lake.jpg` trỏ đến tệp ngay dưới `assets/` của dự án. Ảnh riêng của mẫu đặt ở `templates/galaxy/v1/assets/` và khai báo như `assets/orbit.jpg`. Tên tệp dùng chữ thường, số, dấu gạch dưới hoặc gạch ngang. Hỗ trợ JPG, PNG và WebP. Đường dẫn tuyệt đối, thư mục cha và liên kết tượng trưng bị từ chối.
- Khai báo ảnh mẫu bổ sung bằng mảng `stock` trong manifest. Trong `sample.json`, mỗi `memory.file` phải thuộc `backgrounds` hoặc `stock`. Khóa nội bộ có cả ID và phiên bản cho tài nguyên riêng, ví dụ `shared/galaxy/v1/assets/orbit.jpg`. Không đổi đường dẫn của bản đã phát hành.
- Dùng `photoPositions` để đặt điểm lấy khung theo tên ảnh, ví dụ `"assets/orbit.jpg": "30% 60%"`. Khi người dùng đã chọn `focus`, ưu tiên giá trị cá nhân.
- Ảnh dự án dùng `photos/`, bản ghi dùng `audio/`. Studio giữ bản gốc trong JSON và bản nháp. Khi bỏ album, HTML dùng ảnh nền của mẫu cho quả cầu. Bỏ chương quà sẽ loại dữ liệu phiếu quà. Lời nhắn ẩn vẫn nằm trong HTML nếu chưa xóa.

## Mở rộng và tương thích

`manifestVersion` quy định cấu trúc danh mục. `version` là phiên bản mẫu. `schemaVersion` là phiên bản thiệp. Khả năng của engine được kiểm tra trong `compatibility.cjs`. Studio lấy phiên bản phát hành từ package. Bản v1 thiếu `themeVersion` luôn chọn phiên bản 1. Khi phát hành v2, sao chép v1 sang thư mục mới và đổi cả `manifest.version` lẫn `sample.themeVersion`. Để ẩn bản cũ khỏi danh sách tạo mới mà vẫn mở được hồ sơ, dùng trạng thái `archived` và giữ nguyên tài nguyên.

Chỉ khai báo các renderer và token đã hỗ trợ. Với hiệu ứng thực sự mới, mở rộng schema, thêm trình hiển thị trong engine và kiểm thử nó độc lập với ID mẫu. Mẫu Stars dùng hiệu ứng sao và biểu tượng la bàn mới, còn Galaxy trong kiểm thử dùng nguyên các thành phần có sẵn.

Studio tạo bản sao để xem thử. Nút Hủy loại bỏ bản sao. Nút Áp dụng đổi mẫu và cho phép hoàn tác đến lần chỉnh sửa tiếp theo. Ảnh mặc định chỉ được thay khi ID, đường dẫn, mô tả và dữ liệu gốc đều khớp. Chú thích, ngày chụp và điểm lấy khung được giữ. Nếu thiếu chương, Studio yêu cầu xác nhận trước khi tắt. Mẫu thiếu hỗ trợ bản ghi sẽ bị chặn khi hồ sơ có lời thoại.

## Kiểm thử trước khi gửi thay đổi

```sh
npm run template:check-all
npm run studio:demo
npm run test:templates
node node_modules/playwright-core/cli.js install webkit firefox
npm run check:26
```

`template:check-all` dựng HTML, ảnh xem trước, số liệu và kiểm tra các cảnh ngoại tuyến trên chín khung nhìn. `test:templates` kiểm tra registry, đổi mẫu 30 lần và so khớp HTML khi tắt nén. `check:26` chạy thêm những bài hồi quy 2.5. Mốc dung lượng lưu trong `tests/templates/baseline.json`. Chỉ dùng `npm run test:privacy` trên máy có sẵn bộ ảnh cũ để đối chiếu, CI công khai không lấy bộ ảnh này.

Để đối chiếu IndexedDB thật, đặt bản dựng Studio mẫu từ commit `4a53746` ở `test-results/base25/dist/studio-demo/index.html` và JSON mẫu có ảnh, lời thoại do `tests/studio.cjs --demo` của bản đó sinh ra tại `test-results/base25/test-results/studio/restored.json`. Chạy `node tests/templates/switching.cjs --legacy`. Bài thử mở hai phiên bản tại cùng đường dẫn tạm trong hồ sơ trình duyệt riêng. Bản nháp chưa tự chuyển giữa hai đường dẫn khác nhau.

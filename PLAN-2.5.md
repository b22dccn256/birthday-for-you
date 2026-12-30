# Birthday For You 2.5 — Hệ thống mẫu và hiệu năng trên điện thoại

**Trạng thái 2.5.0-rc.1, chưa phát hành chính thức.** Mốc đối chiếu là `main@bf7c04f`. Mục tiêu là thêm được mẫu mới mà không phải sửa từng nơi trong Studio và bộ dựng thiệp, đồng thời giữ trải nghiệm sáu chương trên điện thoại yếu.

### Nghiệm thu bản RC

| Môi trường | Kết quả và giới hạn |
| --- | --- |
| Android Emulator 16, Chrome 134.0.6998.135 | Chạy sáu chương, chuyển chế độ nhẹ, đổi ảnh, thổi nến bằng nút, mở quà và quay về màn đầu. Thử cả bản bốn ảnh và mười JPEG tổng hợp qua HTTP cục bộ trên máy ảo. |
| Android System WebView 134, ứng dụng thử cục bộ | Mở HTML từ tài nguyên ứng dụng, xem hướng dẫn mở ngoài, chuyển sang Nhẹ và quay lại cảnh bánh sau khi ra màn hình chính. Phát hiện thanh trạng thái sát nút nhạc. Đã bổ sung khoảng đệm và kiểm tra lại bằng cấu hình WebView mô phỏng trên PC. |
| WebKit 27.2 trên Windows, khung nhìn 390 × 844 | Mở tệp ngoại tuyến, chạm đi hết sáu chương và mở hộp kiểm tra xuất HTML trong Studio. Chưa thử Safari trên iPhone. |
| Chrome 159 trên Windows | Đã thử giao diện có chuỗi nhận diện Zalo và WebView giả lập. Chưa có kết quả trong ứng dụng Zalo hoặc Messenger thật. |
| Firefox 144.0.2 trên Windows | Sáu chương và kiểm tra xuất HTML đạt với Playwright 1.57 trong môi trường thử riêng. Firefox 162 đi kèm Playwright 1.66.1 bị lỗi ngay lúc tạo tab trống trên máy này. Chưa xác nhận phiên bản đó và chưa chạy CI từ xa. |
| Bản nháp | Đã mô phỏng hủy giao dịch giữa lần ghi, nhập JSON lỗi và mẫu lạ. Lần lưu thành công trước vẫn mở được, chỉnh sửa chưa ghi được sao lưu bằng JSON. Chưa làm đầy ổ đĩa thật. |

Số liệu gói RC gồm 5.778.684 byte cho thiệp mẫu, 4.201.861 byte cho Studio và 7.309.667 byte cho bản mười ảnh. Chỉ đóng gói các bản dựng mẫu. Không đóng gói hồ sơ cá nhân hay cấu hình máy ảo.

Lần đo cuối trên Chrome 159 sau khi dừng các bộ kiểm thử khác cho trung vị mở trang sau làm nóng là 235,5 ms với bản gốc và 220 ms với bản RC, mỗi bản sáu lượt. Ở chế độ Nhẹ, bánh có 48 khoảng khung hình trong 2,5 giây và hộp quà có 74. Cả hai có thời gian khung hình trung vị 33,3 ms. Cảnh bánh vẫn có khoảng chậm, nên không coi kết quả là 30 FPS liên tục. Đã kiểm tra toàn bộ demo, Studio, ảnh, khôi phục, đồ họa nhẹ, cách ly ảnh cũ và đối chiếu nội dung bốn tệp sau khi giải nén.

Để chạy lại trên máy ảo Android riêng đã mở Chrome, kết nối ADB đúng máy ảo thử nghiệm. Dùng `adb -s SERIAL forward tcp:9255 localabstract:chrome_devtools_remote` rồi `adb -s SERIAL reverse tcp:8255 tcp:8255`. Chạy `node tests/browsers.cjs --android` và thêm `--ten` sau khi chạy `npm run test:media`. Bài kiểm tra chỉ phục vụ một tệp mẫu trên 127.0.0.1. Kết thúc bằng `adb -s SERIAL forward --remove tcp:9255` và `adb -s SERIAL reverse --remove tcp:8255`. Thay SERIAL bằng mã máy ảo. Xem [phiếu kiểm tra điện thoại thật](RELEASE-2.5.md).

## Kết quả triển khai cục bộ

| Đợt | Kết quả | Phạm vi còn lại |
| --- | --- | --- |
| 01 | Hồ sơ v1 thiếu phiên bản mẫu được mở, lưu và khôi phục từ IndexedDB với ảnh và WAV. Phiên bản mẫu lạ bị từ chối. | Theo dõi các mẫu cũ khi thêm phiên bản mới. |
| 02 | Studio mẫu giảm từ 9.997.884 xuống 4.200.466 byte nhờ dùng chung HTML, mã hiển thị và ảnh nền. Thiệp demo tăng từ 5.775.520 lên 5.777.395 byte. Đã thử đăng ký một mẫu thứ ba trong bản sao riêng, so khớp HTML giữa Studio và CLI. | Winter và Amber dùng chung cảnh. Gói RC giữ hai mẫu. |
| 03 | Chế độ nhẹ giới hạn 45 hạt tuyết, bánh 416 × 416, hộp quà 360 × 360 và giảm số lần vẽ cực quang. Đã kiểm tra chuyển chế độ giữa chương và tải PNG ngoại tuyến. | Đo trên Android phổ thông và iPhone thật. |
| 04 | Chrome ngoại tuyến với cấu hình CPU và bộ nhớ giả lập. Đã sửa tràn tên dài trên tấm ảnh nhỏ và lớp sao chắn nút trên màn hình ngang. | Chưa xác nhận Safari, Chrome Android, Zalo và Messenger trên máy thật. |
| 05 | Đã dựng riêng Sakura Memories v1 với bốn tranh nền, thiệp mẫu và Studio ba mẫu. Thử sáu chương ngoại tuyến trên Chrome, WebKit Windows và Chrome mô phỏng WebView. Đổi qua lại giữa Sakura và Amber giữ được ảnh tải lên và nội dung đã sửa. | Chờ kết quả dùng thử miễn phí và kiểm tra điện thoại thật. Chưa đầu tư A Thousand Stars. |

### Số đo Chrome 159.0.8154.113 trước khi đóng gói RC

Chạy `npm run benchmark:demo -- index.html` khi các bộ kiểm thử khác đã dừng. Khung nhìn 390 × 844, ngoại tuyến, cùng tab sau một vòng làm nóng, mỗi bản sáu lượt xen kẽ. Đo đến khung hình sau DOMContentLoaded có nút mở thiệp hiển thị và đã gắn thao tác. Trung vị bản gốc 198 ms, bản mới 194,5 ms. Các phép thử đầu tạo trang mới mỗi lần dao động lớn, có lần bản mới đạt 646 ms so với 359 ms. Chưa kết luận về tốc độ mở lần đầu trên thiết bị thật.

Ở chế độ Nhẹ, thời gian khung hình WebGL trung vị là 33,3 ms ở cả bánh và hộp quà, tương đương 30 FPS theo trung vị. Số khoảng khung hình đo trong 2,5 giây lần lượt là 55 và 73. Cảnh bánh vẫn có khung hình chậm. Không dùng số liệu này để cam kết tốc độ trên điện thoại.

Các lệnh kiểm thử demo, Studio demo, media, quyền riêng tư và chế độ đồ họa đã đạt trên máy phát triển. Khi kiểm thử trên máy thật, ghi lại mẫu máy, hệ điều hành, ứng dụng và phiên bản, cách mở (tệp hoặc link), số lần thử, thời gian mở, thời gian khung hình, lỗi thao tác và ảnh chụp đã loại nội dung riêng. Với Zalo và Messenger, kiểm tra riêng trường hợp không cho phép mở HTML và luồng chuyển sang trình duyệt hệ thống.

## Hiện trạng trước đợt triển khai

- Winter và Amber được khai báo riêng trong bộ kiểm tra hồ sơ, bộ dựng Studio và trình chọn mẫu. Studio lấy ảnh xem trước từ HTML của Winter. Amber kế thừa Winter và đổi màu, bộ lọc, âm sắc và lượng tuyết. Cả hai vẫn dùng cùng bối cảnh.
- Studio đóng gói sẵn HTML của từng mẫu. Thêm nhiều mẫu theo cách này có thể làm tăng dung lượng Studio dù chỉ xuất một thiệp.
- Cảnh mở đầu đã tự hạ độ phân giải, bánh có giới hạn mật độ điểm ảnh và tuyết đã xét số luồng CPU. Cần đo hiệu quả trước khi thay đổi các cơ chế này.

## Thứ tự triển khai

Ước lượng 7–10 ngày công cho bốn đợt đầu, chưa tính thời gian chờ thiết bị và thiết kế mẫu mới. Mỗi đợt là một thay đổi có thể kiểm tra và hoàn tác riêng.

| Đợt | Phạm vi | Điều kiện hoàn thành |
| --- | --- | --- |
| 01 · P0 · 1 ngày | Ghi số liệu gốc và bổ sung kiểm thử cho Winter, Amber, hồ sơ v1 đầy đủ và rút gọn, bản nháp có ảnh và lời thoại. Dùng dữ liệu mẫu. | Mở lại JSON, xem trước và xuất HTML ngoại tuyến đúng nội dung. Ghi dung lượng Studio, HTML và thời gian mở trên cùng máy. |
| 02 · P0 · 2–3 ngày | Tạo danh mục mẫu dùng chung trong `src/themes/`. Chuyển `tools/profile.cjs`, `build.cjs`, `studio/build.cjs` và `studio/editor.js` sang đọc danh mục. Bỏ việc trích ảnh xem trước từ HTML Winter. | Thêm một mẫu thử bằng một mục đăng ký và thư mục tài nguyên. Studio tự hiển thị, CLI xuất được, không sửa logic từng màn hình. Không đưa tài nguyên riêng của mẫu khác vào HTML. |
| 03 · P0 · 2–3 ngày | Thống nhất chế độ Tự động và Nhẹ cho cảnh mở đầu, tuyết, bánh, hộp quà và kết thúc. Giảm số hạt và độ phân giải trước. Giữ lựa chọn giảm chuyển động của hệ điều hành và phương án dự phòng khi thiếu WebGL. | Người nhận chuyển được sang chế độ Nhẹ mà không mất vị trí. Đi hết sáu chương, mở thư, thổi hoặc bấm tắt nến, tải PNG. Không còn vòng vẽ của cảnh đã đóng. |
| 04 · P0 · 2–3 ngày | Kiểm tra màn hình hẹp, chữ dài, xoay ngang, ảnh 10 tấm, quyền micro bị từ chối, mở lại sau khi chuyển ứng dụng. Ghi riêng kết quả giả lập và máy thật. | Không mất nội dung hay nút thao tác. Trường hợp trình duyệt tích hợp hạn chế có hướng dẫn mở ngoài. Chỉ chốt 2.5 sau khi xử lý lỗi chặn hành trình. |
| 05 · P1 · sau 2.5 | Dựng bản thử một mẫu có câu chuyện riêng. Đề xuất Sakura Memories với cảnh vườn hoa và thư kỷ niệm. Dùng A Thousand Stars làm phương án thứ hai để khảo sát. | Người dùng thử miễn phí chọn mẫu và hoàn thành thiệp. Đo thời gian tạo, tỷ lệ hoàn thành và lý do chọn trước khi đầu tư mẫu tiếp theo. |

## Quy tắc tương thích

1. Danh mục khai báo ID ổn định, phiên bản, tên tiếng Việt, ảnh xem trước, tài nguyên, chương hỗ trợ và cấu hình hiệu ứng. Chỉ nhận ID có trong danh mục. Không dùng đường dẫn do JSON cung cấp để nạp mã.
2. Giữ `schemaVersion: 1` và trường `theme`. Hồ sơ thiếu `themeVersion` ánh xạ về phiên bản gốc của Winter hoặc Amber. Khi lưu hồ sơ mới, ghi phiên bản đã chọn. Không tự thay mẫu khi gặp phiên bản lạ. Giữ bản gốc và báo cách mở lại.
3. Không sửa trực tiếp bản nháp cũ trong IndexedDB. Kiểm tra mở và lưu lại bản sao, bao gồm dữ liệu chương tắt. Chỉ bản gửi mới bỏ nội dung đã tắt. HTML đã xuất vẫn mở độc lập.
4. Tách tài nguyên dùng chung khỏi phần riêng của mẫu nếu số liệu cho thấy bị nhúng lặp. Giữ khả năng dùng Studio ngoại tuyến. Hoãn tải mẫu qua mạng, kho mẫu trả phí và chuyển đổi toàn bộ cấu trúc repo.

## Đo lường và quyết định phát hành

- So ba lần chạy cho mỗi cấu hình trên cùng thiết bị và cùng bộ ảnh. Ghi trung vị thời gian từ mở đến thao tác đầu tiên, thời gian khung hình ở cảnh bánh và hộp quà, dung lượng tệp và lỗi hiển thị. Mốc 16,33 MB xuống 7,31 MB trước đây chỉ áp dụng cho 10 ảnh tổng hợp trên Chrome.
- Mục tiêu thử nghiệm là thời gian mở không tăng quá 10% so với đợt 01 và chế độ Nhẹ đạt trung vị ít nhất 30 khung hình/giây khi hoạt cảnh đang chạy trên máy thử yếu. Loại trừ cảnh tĩnh và chế độ giảm chuyển động khỏi phép đo này. Nếu không đạt, giữ cơ chế cũ ở cảnh bị ảnh hưởng và đo lại.
- Chạy `npm run build:demo`, `npm run studio:demo`, `npm run test:demo`, `npm run test:studio -- --demo` và `npm run test:media`. Chạy thêm `npm run test:privacy` trên bản sao đầy đủ. Không gửi ảnh riêng lên CI.
- Thử Safari trên iPhone, Chrome trên Android phổ thông và trình duyệt trong Zalo, Messenger. Ghi thiết bị, phiên bản, cách mở và lỗi. Tách việc mở tệp HTML cục bộ khỏi thử link web. Không tính giả lập Chrome là kiểm thử máy thật.
- Chưa phát hành Cloud, mua tên miền hoặc thu tiền trong đợt này. Khi đạt tiêu chí 2.5, dùng số liệu dung lượng và lượt mở beta dự kiến để so sánh chi phí hạ tầng.

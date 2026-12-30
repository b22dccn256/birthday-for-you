# Birthday For You 2.6.0-rc.1 · Template Foundation

Bản thử miễn phí trên nhánh `feat/26-template-foundation`, đối chiếu với `4a53746`. Chưa phát hành chính thức, chưa chuyển sang 2.7.

## Thử trên máy

1. Giải nén và mở `Studio.html`. Dùng **Mở JSON** để tiếp tục dự án cũ hoặc chọn một trong bốn mẫu.
2. Chọn mẫu để xem trước. **Hủy** giữ nguyên dự án. **Áp dụng** thay ảnh mặc định còn nguyên và giữ các chỉnh sửa cá nhân. Có thể **Hoàn tác đổi mẫu** đến lần chỉnh sửa tiếp theo.
3. Chọn **Tạo thiệp mẫu** nếu muốn thử toàn bộ câu chuyện mẫu trong một dự án mới. Có thể mở từng tệp HTML đi kèm độc lập khi mất mạng.
4. Dùng **Lưu JSON** để giữ hồ sơ đầy đủ. Trước khi đổi tên hay chuyển thư mục Studio, sao lưu dự án bằng JSON ở Studio cũ rồi mở lại bằng Studio mới. Bản nháp gắn với đường dẫn hiện tại.
5. Chọn **Xuất HTML** và kiểm tra nội dung chia sẻ. Chỉ gửi tệp HTML đã xem lại. Lời nhắn ẩn vẫn đọc được trong mã trang. Giữ bản JSON riêng vì có cả nội dung chương đã tắt.

## Phạm vi kỹ thuật

- Danh mục tự phát hiện thư mục mẫu có phiên bản, kiểm tra cấu trúc, tài nguyên, quyền, chương và giới hạn của engine. Tệp ghi nhận quyền chỉ là thông tin kiểm kê. Chưa xác nhận đủ quyền thương mại.
- Studio và CLI dùng chung cách chọn mẫu, dựng tài nguyên và xuất nội dung schema v1. Thiệp không có `themeVersion` dùng v1. Mẫu lạ bị từ chối trước khi thay dự án đang mở. HTML đã gửi trước đây vẫn độc lập.
- Trình xem thử dùng một iframe. Chuyển cảnh quản lý vòng lặp bánh, quà và hiệu ứng kết. Ảnh dự phòng của chương bánh và quà cùng trang trí album được loại khi không dùng.
- [Hướng dẫn tạo mẫu](docs/templates/README.md) mô tả tám lệnh quản lý, cấu trúc, cách thêm phiên bản và kiểm thử. Bản Studio ngoại tuyến vẫn nhúng tài nguyên của cả danh mục. Cần đo lại dung lượng khi thêm nhiều bộ ảnh mới.

## Đối chiếu trên Windows

| Bản dựng | 2.5 tại 4a53746, byte | 2.6 RC1, byte | Mở bản 2.6, ms |
| --- | ---: | ---: | ---: |
| Hồ băng | 5.783.090 | 5.783.639 | 224 |
| Nắng ấm | 5.783.132 | 5.783.724 | 179 |
| Sakura Memories | 4.434.966 | 4.435.109 | 155 |
| A Thousand Stars | — | 5.177.637 | 157 |
| Studio mẫu | 5.548.132 | 5.563.107 | — |

Số liệu của lần dựng cục bộ, có thể thay đổi theo xuống dòng và công cụ đóng gói. Thời gian là trung vị năm lần tải khi thấy nút mở trên Chrome 159, ngoại tuyến, 390 × 844, giảm chuyển động. Mỗi ảnh thu nhỏ dưới 35 KB. Không bản cũ nào tăng quá 10%. Phép đo riêng `benchmark:demo` ghi nhận nút mở Nắng ấm sẵn sàng ở trung vị 177 ms, bánh và hộp quà ở khoảng 30 khung hình/giây trong chế độ nhẹ.

## Bằng chứng kiểm thử

| Phần | Kết quả |
| --- | --- |
| Cài sạch và mở rộng | Cài từ lockfile trong bản sao chỉ có dữ liệu mẫu. Tạo Galaxy bằng CLI, kiểm tra, tạo ảnh xem trước, dựng và thử. Studio tự nhận đủ năm mẫu và xuất HTML khớp CLI khi tắt nén. Galaxy chỉ dùng để kiểm thử. |
| Danh mục | Đã thử trùng phiên bản, thiếu manifest, thiếu ảnh, đường dẫn vượt phạm vi, token sai, renderer lạ, chương bắt buộc, phiên bản engine và hồ sơ không hỗ trợ. |
| Dữ liệu 2.5 | Nạp JSON vào Studio 2.5, lưu IndexedDB, thay bằng Studio 2.6 tại cùng đường dẫn, mở lại và đối chiếu dữ liệu gồm ảnh, lời thoại và bản chữ. Đã kiểm tra bản thiếu phiên bản, bản lỗi và phục hồi sau khi hủy giao dịch. |
| Đổi mẫu | Hủy và hoàn tác khôi phục đúng JSON. Thử 30 lần, giữ một khung xem trước. Lượt riêng với dự án 2.5 có trung vị 716 ms, tối đa 859 ms. Khi chạy đồng thời nhiều bộ thử có lần đạt 2.224 ms, vượt mục tiêu 1.500 ms. Chưa đo bộ nhớ GPU trên điện thoại. |
| Ngoại tuyến | Bốn mẫu, sáu chương, chín khung nhìn từ 360 × 800 đến 1920 × 1080, gồm 844 × 390. Kiểm tra tràn ngang, chuyển cảnh, mở thư và quà, tài nguyên ngoài mẫu và yêu cầu mạng. Các bài hồi quy gồm bưu thiếp PNG, ghép ảnh, ghi âm giả lập, đèn trời và đường thay thế khi thiếu WebGL. |
| Dữ liệu riêng | Không trùng byte với 30 ảnh cũ trong các tệp mẫu và Studio được kiểm tra. Chỉ dùng dữ liệu giả lập cho thử nghiệm. |
| Trình duyệt Windows | `npm run check:demo` và `npm run test:browsers` đều hoàn tất với mã 0. WebKit 27.2, Chrome 159 mô phỏng WebView và Firefox 162.0.1 đều qua bốn mẫu, sáu chương và màn hình xem lại trước khi xuất. |
| Firefox trên Windows | Lỗi khởi tạo tab trống xuất hiện ở cả 2.5 và 2.6 trong thư mục Playwright mặc định. Cài cùng Firefox 162.0.1 revision 1589 bằng `npm run setup:firefox` vào thư mục riêng đã khắc phục trên máy thử. Đã kiểm chứng cả hai mẫu và Studio của bản 2.5. Giữ nguyên Playwright 1.66.1. Chưa xác định nguyên nhân gốc. |
| Workflow cục bộ | Ngày 30/12/2026, `act` chạy thành công hai job `demo` và `browsers` của `.github/workflows/ci.yml` trên Docker Ubuntu 24.04. Cả hai dùng nguồn mẫu và `npm ci`. Trong 30 lần đổi mẫu khi máy bận, trung vị 1.363 ms, tối đa 3.490 ms. Chưa bảo đảm mọi lượt dưới 1.500 ms. |
| Chrome Android | Máy ảo Android 16, 1080 × 2400, 420 dpi, Chrome 134.0.6998.135. Sau khi QEMU thoát trong lượt SwiftShader, chạy lại toàn bộ bằng GPU máy tính. Bốn mẫu và thiệp 10 ảnh tổng hợp 7,31 MB đều qua sáu chương, chế độ nhẹ, đổi ảnh và quay lại. Studio qua hủy, áp dụng, hoàn tác đổi mẫu và xem lại trước khi xuất. Tải trang qua loopback. Chưa xác minh lưu tệp trên điện thoại. |
| Android System WebView 134 | Ứng dụng thử không có quyền Internet hoặc micro. Bốn tệp HTML đóng gói trong APK qua sáu chương, kiểm tra tràn ngang, gợi ý mở bằng trình duyệt, khoảng cách thanh điều khiển và quay lại. |
| Mở liên kết từ ứng dụng | Trên cùng máy ảo ở chế độ máy bay, Wi-Fi tắt, ứng dụng ntfy 1.26.0 đọc một tin mẫu cục bộ qua ADB. Chạm liên kết Sakura trong hộp tin mở Chrome và qua sáu chương. Không kiểm tra dịch vụ gửi tin bên ngoài, SMS, Zalo, Messenger hoặc tệp đính kèm. |

[Cách chạy lại trên Windows, Android và Docker](docs/kiem-thu-26.md). Kết quả workflow cục bộ dùng thư mục nguồn đã loại dữ liệu cá nhân. Chưa xác minh checkout và runner trên GitHub.

## Trước khi chốt 2.6

- Xác minh GitHub Actions từ xa trên nhánh tích hợp khi đẩy mã nguồn.
- Thử HTML và Studio trên điện thoại thật với Safari iPhone, Chrome Android và trình duyệt tích hợp Zalo, Messenger. Ghi nhận thời gian chuyển mẫu, tình trạng giữ bộ nhớ, micro, âm thanh và lưu tệp.
- Đánh giá phản hồi của người dùng thử trước khi quyết định chuyển sang 2.7.

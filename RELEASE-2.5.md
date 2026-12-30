# Birthday For You 2.5.0-rc.1

Bản dùng thử miễn phí, dùng dữ liệu mẫu. Hoạt động ngoại tuyến sau khi tải về. Chưa phát hành chính thức lên GitHub Pages.

## Dùng thử

1. Giải nén gói dùng thử. Mở **Studio.html** trong Chrome trên máy tính. Chọn Winter hoặc Amber, chỉnh tên, lời chúc và ảnh. Đợi dòng **Đã lưu trên máy** trước khi đóng tab.
2. Dùng **Bản nháp** để mở lại thiệp, nhân bản hoặc lấy bản trước. **Lưu JSON** để sao lưu đầy đủ trước khi chuyển máy hoặc đổi đường dẫn Studio. JSON chứa cả dữ liệu chương đã tắt.
3. Chọn **Xuất HTML** và kiểm tra tên, ảnh, quà, lời thoại, lời nhắn ẩn, liên kết và dung lượng. Chọn **Tải HTML**. Chỉ gửi tệp HTML vừa tải. Giữ Studio và JSON cho riêng mình.
4. Mở **Birthday.html** để trải nghiệm thiệp mẫu. Từ Album, chạm **Tự động** để chuyển sang **Nhẹ**. Chạm lần nữa để trở về tự động. Nếu không dùng được micro, chọn **Ước và thổi nến**.
5. Khi ứng dụng chat không hỗ trợ tệp HTML, hãy tải tệp về máy và mở bằng trình duyệt có hỗ trợ JavaScript. Nếu nhận được liên kết, dùng menu **Mở bằng trình duyệt** hoặc sao chép liên kết sang Safari hay Chrome. Trình xem tệp tĩnh có thể không chạy thiệp.

## Điểm mới

- Studio tự lưu hai lần chỉnh sửa hợp lệ gần nhất của mỗi dự án. Khi hai tab cùng sửa, bản cũ bị chặn ghi đè. Hãy lưu JSON ở tab gặp xung đột để giữ chỉnh sửa.
- Tắt Album sẽ loại ảnh riêng khỏi HTML và dùng cảnh hồ băng cho quả cầu. Tắt Mở quà sẽ loại phiếu quà. Lời nhắn ẩn trong quả cầu độc lập với Album. Để trống trường này nếu không muốn gửi.
- Studio giảm dung lượng JPEG lớn khi xuất nếu kết quả nhỏ hơn ảnh gốc. Bản nháp và JSON giữ nguyên ảnh gốc. Tệp trên 15 MB có cảnh báo.
- Winter và Amber dùng chung phần hiển thị. Hồ sơ cũ mặc định dùng phiên bản 1. Bản HTML đã tải là bản độc lập và không tự cập nhật.
- Có chế độ nhẹ và hướng dẫn mở ngoài ứng dụng. Nhạc, lời thoại và micro dừng khi rời trang. Bật lại âm thanh khi quay lại nếu cần.

## Phiếu kiểm tra trên điện thoại

Thử riêng **tệp HTML đã tải** và **liên kết web**. Chỉ dùng dữ liệu mẫu. Khi thử Zalo hoặc Messenger, ghi cả kết quả mở trong ứng dụng và chuyển sang trình duyệt ngoài.

| Môi trường | Máy, hệ điều hành, phiên bản ứng dụng | Tệp HTML | Liên kết | Lỗi hoặc cách mở khác |
| --- | --- | --- | --- | --- |
| Safari trên iPhone | | | | |
| Chrome trên Android phổ thông | | | | |
| Zalo | | | | |
| Messenger | | | | |

- [ ] Mở thiệp ba lần, ghi thời gian đến khi bấm được nút mở. Ghi riêng lần mở đầu.
- [ ] Đổi ảnh, mở quả cầu và lưu PNG. Thử lại với **Album-10.html** gồm 10 ảnh tổng hợp.
- [ ] Chuyển chế độ đồ họa giữa chương, xoay ngang và dọc, đưa ứng dụng xuống nền rồi quay lại.
- [ ] Thử từ chối micro rồi bấm thổi nến. Nếu cho phép micro, xác nhận micro đã tắt khi rời trang.
- [ ] Đọc thư, mở quà, xem chương cuối rồi quay lại đầu. Kiểm tra nhạc, nút bấm và nội dung dài.

Ghi lại bước gặp lỗi và chỉ đính kèm ảnh chụp đã loại dữ liệu riêng. Chưa dùng kết quả giả lập thay cho xác nhận trên thiết bị thật.

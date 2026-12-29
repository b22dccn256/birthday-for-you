# Birthday For You 2.0 — Hành trình kỷ niệm

Kế hoạch đề xuất dựa trên mã nguồn tại `02411e6`. Ưu tiên phát hành thiệp cá nhân. Giữ nguyên album 30 ảnh, lời thư, quà và sáu chương khi thay đổi cấu trúc. Dùng thiệp thứ hai với dữ liệu giả để kiểm tra khả năng tái sử dụng. Người nhận mở một tệp HTML khi mất mạng, không cần tài khoản hay máy chủ.

## Chốt dòng 2.x — v2.4.0

Đã hoàn thành phạm vi từ 2.0 đến 2.4 gồm hồ sơ thiệp, Studio, micro, lời nhắn thoại, đèn trời, ghép ảnh và bí mật quả cầu. Kho nguồn hiện công khai. Nhánh gh-pages chỉ phục vụ HTML demo. Tệp index.html trên main cũng dùng bản mẫu. Các tệp đã theo dõi trong assets/photos và lịch sử cũ vẫn có thể truy cập qua GitHub.

## Mốc 2.0 trước khi cập nhật

Theo quyết định của chủ dự án, giữ nguyên index.html gốc, assets/photos và lịch sử Git. Chỉ xuất bản mã nguồn 2.0, giữ bản dựng riêng trên máy. Mở [thiệp chính](dist/tran/index.html) hoặc [bản mẫu](dist/demo/index.html) trên máy đã dựng.

| Mục | Kết quả |
|---|---|
| 02 | Hồ sơ private/card.json, ngày ISO YYYY-MM-DD. Đã đối chiếu 30 ảnh, thứ tự, chú thích, bốn phiếu và thư với bản gốc. |
| 03 | Đầu ra dist/tran và dist/demo riêng. Đã kiểm tra chéo hai thiệp thử và quét demo tìm nội dung cá nhân. |
| 04 | Đã thêm workflow kiểm tra demo, không có bước đăng tải. Dựng lại trong thư mục không chứa hồ sơ riêng, album gốc hay HTML gốc với các phụ thuộc có sẵn cho kết quả giống từng byte. Chưa chạy trên GitHub. |
| 05 | Điều hướng theo ID. Thử thiệp có bánh trước album và không có chương quà, kiểm tra quay lại, bỏ qua và chuyển qua lại 10 lần. Đã kiểm tra 10 vòng ngắt thổi nến, mở thư và quà. Sau khi trở về album không còn bộ hẹn giờ chờ, số vòng vẽ và phiên âm thanh bằng mốc ban đầu. Đây là kiểm tra tài nguyên hoạt động, chưa đo bộ nhớ dài hạn. |
| 06 | Trong cửa sổ album, chuyển giữa lưới và dòng thời gian. Giữ chú thích cũ, đánh số khi thiếu ngày. Kiểm tra thiệp 1, 4 và 30 ảnh. |
| 07 | Winter cho cá nhân, Amber cho bản mẫu. Dùng chung ảnh nền và logic, thay sắc độ, mật độ tuyết và cao độ nhạc. |
| 08 | Đã đóng gói HTML và cập nhật README. Bản riêng 6.970.439 byte (+0,07% so với bản gốc), demo 5.754.389 byte. Còn kiểm tra bằng Android và iPhone thật trước khi gửi. Không triển khai công khai theo phạm vi đã chốt. |

**Kiểm thử sau nâng cấp** — Cả npm run test:all và npm run test:demo đều trả mã 0. Mỗi bản đạt 4 lượt hành trình, 9 lượt mở đầu, 8 lượt bố cục chương và kiểm thử cấu hình, ngoại tuyến. Kiểm tra bổ sung ở 844 × 390 đã bấm được nút cuối thư, qua quà và quay về lời mời trên cả hai bản.

### Kiểm tra phát hành bổ sung

- Đã thử demo tĩnh trên 127.0.0.1 với máy chủ chỉ trả về tệp demo. Bản chính mở trực tiếp từ tệp ngoại tuyến. Không đăng lên mạng.
- 44 mục riêng gồm tên, đoạn thư, liên kết, phiếu quà và ảnh đã được kiểm tra trên cả hai tệp HTML. Dữ liệu ảnh riêng chiếm 2.143.884 byte trước khi mã hóa.
- Đã thử thiếu Canvas, WebGL và AudioContext. Người xem vẫn đi đến đoạn kết và quay lại được. Khi không có Canvas, ẩn chức năng lưu PNG.
- Cổng kiểm tra cuối ngoài máy phát triển là mở tệp bằng trình duyệt trên iPhone và Android thật. Không có thiết bị kết nối khi kiểm tra.

## Mốc #01 trước khi nâng cấp

Ngày 29/12/2026, chạy `npm run test:all` trên `index.html` hiện có (6.965.827 byte), Chrome 159.0.8154.113, Node 22.14.0. Cả ba bộ đạt, mã thoát 0.

| Bộ | Kết quả |
|---|---|
| journey | 4/4 kích thước đi hết sáu chương, trở về đầu, mở thẳng thư và quay lại. Hai lượt không có WebGL và giảm chuyển động. Ở 1280 px đã xác nhận tên người nhận trên lời mời, bánh, thư và kết cảnh, cùng ngày trên lời mời, bánh và phiếu quà. |
| arrival | 9/9 lượt đạt. Mốc load trên máy thử ở 1280 × 800 là 534 ms và ở 390 × 844 là 338 ms. Đây là thời gian tải, chưa đo thời điểm tương tác đầu tiên. |
| chapters | 8/8 kích thước đạt. Ở 844 × 390, chiều cao nội dung thư là 503 px và kết cảnh là 413 px. Kiểm tra khả năng cuộn tới nút cuối trên điện thoại thật trước khi gửi. |

Các lượt trên dùng Chrome mô phỏng kích thước màn hình. Khi làm #02, dựng lại thiệp, chạy lại cả ba bộ và đối chiếu thư, quà, thứ tự 30 ảnh với bản này.

## Điểm xuất phát

- `build.cjs` đã dùng esbuild để nhúng mã, font và ảnh vào `index.html` (6.965.827 byte ở bản hiện tại). Giữ quy trình này và Three.js. Chỉ xem xét đổi công cụ khi có giới hạn đo được.
- `src/main.js` đã điều hướng sáu chương từ lời mời đến cực quang. Thứ tự DOM, tên chương, các điều kiện số trong `go()` và CSS phụ thuộc nhau. Chèn một chương có thể làm sai thời điểm bật cảnh đêm hoặc mở thư.
- `src/page.html` chứa tên, ngày và thư. `src/config.js` chứa phiếu quà. `src/scenes/memories.js` nhập trực tiếp 30 ảnh. Git đang theo dõi ảnh và HTML nhúng dữ liệu dù quy tắc bỏ qua đã có cho ảnh mới.
- Đã có mở thư bằng con dấu, khói nến, hộp quà và ba bộ kiểm thử Chrome. Giữ các tương tác này làm mốc kiểm tra hồi quy.

## Đợt 1 — P0, bảo toàn thiệp chính

Mỗi mục dưới đây có thể mở thành một issue. Các đường dẫn chưa tồn tại là tệp đề xuất.

| Thứ tự | Công việc và phạm vi | Điều kiện nghiệm thu |
|---|---|---|
| 01 | Ghi nhận hành vi hiện tại trong `tests/{journey,arrival,chapters}.cjs`, thêm lệnh chạy cả ba vào `package.json`. | Ghi kết quả từng bộ, lỗi tồn tại và kích thước tệp. Kiểm tra đi hết sáu chương, quay lại, mở trực tiếp thư, giảm chuyển động và thiếu WebGL 2. |
| 02 | Tách hồ sơ thiệp chính ra tệp cục bộ được Git bỏ qua. Dùng ngày ISO `YYYY-MM-DD` và định dạng ngày/tháng/năm khi hiển thị. Thêm kiểm tra trong `build.cjs`. Chuyển nội dung từ HTML, config và danh sách ảnh sang hồ sơ thiệp. | So sánh bản dựng với mốc 01, giữ ngày DD/MM trên phiếu quà và DD · MM · YYYY ở lời mời và bánh. Đổi tên, ngày, thư, ảnh, chú thích và quà mà không sửa JS/HTML. Sai phiên bản, thiếu ảnh hoặc ID trùng phải báo rõ trường lỗi trước khi ghi tệp. Văn bản có ký tự HTML hiển thị nguyên văn. |
| 03 | Tách đầu ra demo và cá nhân trong `build.cjs`, `.gitignore`, `README.md`. Thay kiểm tra toàn thư mục ảnh bằng kiểm tra theo danh sách tài nguyên của thiệp được chọn. | Lệnh build cục bộ ưu tiên hồ sơ cá nhân, báo lỗi rõ khi thiếu hồ sơ. Đầu ra riêng nằm trong thư mục bị Git bỏ qua. Lệnh build demo chỉ đọc dữ liệu giả và ghi vào thư mục độc lập. Dùng hai bộ dữ liệu giả có dấu nhận biết riêng để kiểm tra chéo cả văn bản và byte ảnh trong HTML. |
| 04 | Tách kiểm tra tên và ngày của cá nhân sang bộ test riêng chạy cục bộ. Thêm `.github/workflows/ci.yml` và `tests/offline.cjs` sau 03. | Từ bản checkout sạch, cài theo lockfile và chuẩn bị Chrome, build demo, chạy cả ba bộ cùng kiểm thử mở HTML qua file khi chặn mạng. Không cần dữ liệu riêng. Không đăng ảnh chụp hay HTML cá nhân lên CI. |

**Trước khi công khai**, rà soát ảnh đã được Git theo dõi, HTML ở thư mục gốc, lịch sử và nơi đang lưu bản triển khai. Sao lưu bản cá nhân ngoài vùng phát hành trước khi thay nội dung mẫu. Việc thêm quy tắc bỏ qua không xóa bản cũ. Xử lý lịch sử riêng với chủ dự án nếu cần. Tạm giữ bước xuất bản tự động cho tới khi hoàn tất rà soát.

## Đợt 2 — P1, hoàn thiện 2.0

| Issue | Phụ thuộc | Thay đổi | Điều kiện nghiệm thu |
|---|---|---|---|
| 05 | 04 | Tạo `src/core/chapters.js`, dùng ID hiện có của section cho thanh điều hướng, chuyển cảnh và CSS. Chuyển dần logic vào/ra từng cảnh khỏi `src/main.js`. | Thử ẩn chương quà và đổi thứ tự hai chương trong bản mẫu. Nút tiến, lùi, bỏ qua và tiêu điểm đúng. Vào ra 10 lần không nhân đôi âm thanh, bộ hẹn giờ hay vòng vẽ. |
| 06 | 02, 04 | Thêm Memory Timeline ngay trong album ở `src/scenes/memories.js` và `src/styles/album.css`. Mỗi kỷ niệm có ảnh, mô tả thay thế, ngày và chú thích tùy chọn. | Thiệp 1 ảnh và 30 ảnh đều xem được trên điện thoại và bằng bàn phím. Giữ thứ tự người gửi chọn, vuốt và phóng to. Thiếu ngày vẫn xem được ảnh. |
| 07 | 05 | Tách màu, nền, nhạc và hiệu ứng mùa đông vào `src/themes/winter.js` cùng biến CSS. Thử thêm một biến thể màu ấm. | Đổi theme bằng cấu hình, dùng chung sáu chương. Không nhúng nền của theme không dùng. Thiếu hiệu ứng tùy chọn vẫn đọc được thư. |
| 08 | 05–07 | Đóng gói bản phát hành, hướng dẫn tạo thiệp thứ hai trong `README.md` và thử triển khai demo tĩnh. | Hai thiệp vượt qua kiểm thử ngoại tuyến và cách ly dữ liệu. Kiểm tra thủ công trên Android và iPhone, ghi rõ cách mở đã thử. Chỉ triển khai demo đã duyệt. Lưu bản demo trước để khôi phục nếu có lỗi. |

**Hợp đồng dữ liệu tối thiểu** gồm `schemaVersion`, `id`, `recipient`, `sender`, `date`, `letter`, `memories[]`, `gifts[]`, `theme` và `chapters[]`. Giữ phiên bản dữ liệu độc lập với phiên bản ứng dụng. Mỗi lần thay đổi cấu trúc phải có kiểm thử đọc bản cũ hoặc hướng dẫn chuyển đổi. Chỉ cho phép tài nguyên nằm trong thư mục thiệp hoặc bộ tài nguyên dùng chung đã duyệt.

**Đo trước khi tối ưu.** So kích thước HTML và thời gian đến tương tác đầu tiên trên cùng máy, cùng dữ liệu mẫu. Đề xuất cảnh báo khi dung lượng tăng trên 10% so với demo chuẩn ở issue 04. Theo dõi riêng dung lượng ảnh người gửi. Nếu trễ tiến độ, lùi biến thể giao diện thứ hai và giữ kiểm thử cách ly, ngoại tuyến cùng khả năng truy cập.

## Sau 2.0

**2.4 cục bộ** — Trò ghép ảnh 3 × 3 dùng ảnh đang xem và gợi ý tìm lời nhắn trong quả cầu tuyết. Cả hai tính năng tùy chọn và có thể chỉnh độc lập trong Studio. Không lưu tiến trình hoặc yêu cầu hoàn thành trò chơi để đọc thư.

**2.3 cục bộ** — Đã tích hợp đèn trời vào cảnh cực quang và tùy chọn lời kết trong Studio. Lời ước được xóa khi thả hoặc hủy. Có chế độ giảm chuyển động, có thể tắt tính năng theo từng thiệp.

**2.2 cục bộ** — Studio độc lập dùng chung kiểm tra dữ liệu và mẫu HTML với bản dựng Node. Đã thử cả bản riêng và bản mẫu, kiểm tra JSON kèm tài nguyên, đối chiếu từng byte HTML và chạy kiểm thử ngoại tuyến trên tệp tải từ trình duyệt. Đã thêm chế độ tạo thiệp từ ảnh phong cảnh mẫu.

**2.1 cục bộ** — Đã triển khai micro tùy chọn, lời nhắn thoại nhúng kèm bản chữ, kiểm thử từ chối quyền, cấp quyền muộn, mức tiếng nền, dừng thu và phát âm thanh. Chưa có lời chúc thật trong hồ sơ riêng. Cần thử độ nhạy trên thiết bị thật.

1. **2.1 — Thổi nến bằng micro và lời chúc ghi âm.** Dùng chung hành động tắt nến với nút hiện tại. Chỉ xin quyền khi người nhận chọn, xử lý tại máy, dừng micro khi rời cảnh. Kiểm thử từ chối quyền, môi trường ồn và thiết bị không hỗ trợ. Lời chúc có bản chữ và nút tạm dừng nhạc nền.
2. **2.2 — Card Studio cục bộ.** Bắt đầu bằng nhập, sửa, xem trước và xuất cấu hình theo cùng schema. Kiểm tra nhập lại không mất dữ liệu. Thử nghiệm riêng việc đóng gói HTML trong trình duyệt vì bộ build hiện chạy bằng Node. Chỉ cam kết xuất HTML trực tiếp khi tệp xuất vượt bộ kiểm thử offline.
3. **Mở rộng theo nhu cầu.** Thử đèn trời ở đoạn kết hoặc một trò chơi ngắn có thể bỏ qua. Chỉ thêm thế giới 3D, AR và cử chỉ khi đã đo hiệu năng trên thiết bị đích. Tách chia sẻ bằng liên kết, QR trỏ đến thiệp được lưu trữ và lời chúc cộng tác thành dự án riêng khi có nhu cầu lưu trữ, phân quyền và xóa dữ liệu.

## Trình tự thực hiện

Với một lập trình viên làm toàn thời gian, dự trù sơ bộ 1–2 tuần cho P0 và 2–3 tuần cho P1, chưa gồm xử lý lịch sử Git hoặc xây Studio. Ước lượng lại sau 01–02. Thực hiện lần lượt 01 → 08. Chỉ chuyển mục sau khi đã ghi kết quả nghiệm thu mục trước. Mốc đầu tiên là mở thiệp chính ngoại tuyến, xác nhận tên, ngày và hành trình sáu chương.

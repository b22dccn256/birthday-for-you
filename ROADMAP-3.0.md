# Birthday For You 3.0 — Kế hoạch thương mại hóa

Kế hoạch ngày 29/12/2026, dựa trên 2.4.0 tại `4ee42a9`. Các mốc dự kiến sẽ được điều chỉnh theo kết quả kiểm thử.

## Quyết định đã thống nhất

| Hạng mục | Hướng triển khai |
| --- | --- |
| Thương hiệu | Giữ Birthday For You cho sản phẩm và Birthday Studio cho trình soạn thảo. |
| Ngôn ngữ | Ra mắt bằng tiếng Việt. Tách chuỗi giao diện khỏi logic khi phát triển tính năng mới để có thể bổ sung ngôn ngữ sau này. |
| Hạ tầng | Trước khi xây backend, so sánh Supabase với các phương án tương đương về chi phí, lưu trữ media, phân quyền, sao lưu và khả năng chuyển dữ liệu. |
| Tên miền | Chọn tên miền phù hợp với Birthday For You trước beta công khai. Chưa đăng ký tên miền. |
| Chi phí | Ưu tiên chi phí thấp trong beta. Ước tính chi phí theo lượt mở và dung lượng mỗi thiệp trước khi chọn gói dịch vụ. Chưa ấn định ngân sách. |
| Quyền thương mại | Hoàn thiện hồ sơ quyền sử dụng mã nguồn và tài nguyên trước khi mở bán. |

## Phạm vi beta

**Thử nghiệm miễn phí trước khi chốt giá và thời hạn.** Phát triển và kiểm thử bằng dữ liệu mẫu. Giữ xuất HTML ngoại tuyến. Beta cloud cho người gửi phát hành link riêng và QR miễn phí, người nhận mở trên điện thoại không cần tài khoản. Tách thanh toán thành giai đoạn sau beta.

Chủ dự án xác nhận ảnh cũ đã được cấp quyền sử dụng hiện tại. Giữ nguyên ảnh và lịch sử Git, lưu bản phát hành 2.0 tại nhánh `version-2.0` (9a444ae). Chưa đủ xác nhận quyền thương mại cho toàn bộ sản phẩm.

## Kết quả rà soát ban đầu ngày 29/12/2026

| Phạm vi | Kết quả tại 4ee42a9 | Việc còn lại |
| --- | --- | --- |
| Mã dự án, mô hình và âm thanh | Chưa có LICENSE ở gốc | Chủ dự án lưu xác nhận của các bên đóng góp và hồ sơ nguồn gốc trước khi mở bán |
| Ảnh và đồ họa | 30 tệp trong assets/photos được Git theo dõi, 10 tệp hình ảnh khác trong assets | Xác nhận quyền sử dụng từng nhóm, thay thế tài nguyên chưa rõ nguồn và rà soát phạm vi chia sẻ |
| Lịch sử công khai tiềm tàng | So khớp base64 nguyên tệp của 30 ảnh với 11 phiên bản index.html trong lịch sử Git cục bộ. Bốn bản chứa 30 ảnh, hai bản chứa 4 ảnh, bản hiện tại không trùng | Xác minh bản đã phát hành, bản sao và quyền truy cập trên máy chủ. Chủ dự án quyết định cách xử lý lịch sử sau khi sao lưu và phối hợp với người cùng phát triển |
| Thư viện trực tiếp | package-lock ghi MIT cho Three.js, Motion, esbuild và ISC cho Lucide | Đối chiếu LICENSE, thông báo tác giả, phụ thuộc gián tiếp và nội dung thực tế trong gói phân phối |
| Font | Hai gói Fontsource Be Vietnam Pro và Cormorant Garamond ghi OFL-1.1 | Kiểm tra tệp giấy phép đi kèm bản xuất |

Trên bản sao đầy đủ của repo, chạy `npm run build:demo`, `npm run studio:demo` rồi `npm run test:privacy` để so ảnh hiện được Git theo dõi với index.html gốc và hai bản demo mới dựng. Kiểm tra này không phát hiện ảnh đã biến đổi, thông tin dạng văn bản hoặc các bản sao ngoài repo. Không dùng kết quả để kết luận đã đủ quyền thương mại.

Đợt đầu giữ schema v1 và từ chối phiên bản chưa hỗ trợ. Studio đã có thư viện bản nháp cục bộ giữ hai phiên bản, tự lưu và sao lưu JSON. Bản xem trước và HTML dùng cùng quy tắc lọc chương với CLI.

Studio đã thêm tùy chọn giảm dung lượng JPEG khi xuất HTML, kiểm tra ảnh có thể giải mã, tên miền liên kết, nội dung riêng tư và dung lượng bản gửi. Cần đo tiếp với 10 ảnh trên điện thoại thật, kiểm tra chữ tràn và thử trình duyệt tích hợp trước khi chốt mốc 2.5.

### Kế hoạch tiếp theo cho 2.5

Đã dựng [2.5.0-rc.1](RELEASE-2.5.md) gồm danh mục Winter và Amber có phiên bản, chế độ đồ họa nhẹ và hỗ trợ trình duyệt tích hợp. Đã thử trên Android Emulator, WebKit, Firefox và Chrome. Xem [kế hoạch và kết quả kiểm tra 2.5](PLAN-2.5.md). Chưa chốt phát hành khi chưa có kết quả từ điện thoại thật.

### Mẫu thử song song với 2.5

Đã tích hợp [Sakura Memories v1](cards/sakura/huong-dan.txt) vào Studio trên máy. Thiệp và dự án dùng dữ liệu mẫu. Bốn tranh nền ngày, đêm, ngang và dọc trong `assets/sakura-*.jpg` được tạo bằng OpenAI ImageGen cho lần thử này. Biểu tượng hoa được vẽ bằng SVG trong mã nguồn. Vẫn cần rà soát quyền sử dụng toàn bộ tài nguyên trước khi mở bán.

Đợt thử miễn phí dùng phản hồi tự nguyện. Ghi số người bắt đầu, số người xuất được HTML, thời gian tạo và lý do chọn mẫu. Không thu bản nháp hay ảnh người thử. Ưu tiên tiếp theo là kiểm chứng luồng xuất bản riêng của 3.0 bằng dữ liệu giả.

## Thứ tự đầu tư

| Mốc | Việc cần làm | Điều kiện chuyển bước |
| --- | --- | --- |
| P0 · 2.5, tuần 1–2 | Kiểm kê quyền và dữ liệu, khóa hành vi v1 bằng test, tách bản nháp khỏi bản gửi | Thiệp cũ mở được, bản gửi chỉ có nội dung đã chọn, demo sạch |
| P0 · 2.5, tuần 3–4 | Lưu nhiều dự án, khôi phục, tối ưu ảnh, thử máy thật | Khôi phục đủ ảnh và âm thanh, hoàn thành hành trình trên mobile |
| P1 · 3.0 beta, tuần 5–6 | Tài khoản người gửi, xuất bản riêng, QR, thu hồi, hết hạn | Chạy trọn luồng với dữ liệu mẫu, kiểm tra cách ly hai khách hàng và diễn tập khôi phục |
| P1 · 3.0 thử miễn phí, tuần 7–8 | Trang giới thiệu, hướng dẫn, hỗ trợ và ghi nhận phản hồi | Tổng hợp trải nghiệm, nhu cầu lưu trữ và chi phí trước khi đề xuất giá |

Khung 8 tuần là ước lượng cho một nhóm nhỏ, chưa tính thời gian chờ đối tác và xác nhận quyền. Đánh giá lại sau tuần 2. Có thể dựng thử dịch vụ bằng dữ liệu giả trong lúc chờ. Nếu trễ, hoãn mẫu mới và hẹn giờ, giữ nguyên kiểm thử dữ liệu và đơn hàng.

## Đợt đầu tiên có thể giao ngay

| Thứ tự | Phụ trách | Thay đổi và tiêu chí nghiệm thu |
| --- | --- | --- |
| 01 · song song từ ngày đầu | Chủ dự án | Lập bảng nguồn, chủ sở hữu, bằng chứng cho phép dùng thương mại và phương án thay thế cho code, ảnh, font, âm thanh, mô hình và thư viện. Gốc repo chưa có LICENSE. Kiểm kê 30 tệp Git theo dõi trong `assets/photos`, lịch sử, HTML cũ và bản đã phát hành. Ghi nhận phạm vi lộ nếu có, thống nhất xử lý trước khi sửa lịch sử. |
| 02 · trước thay đổi schema | Kỹ thuật | Tạo bộ mẫu v1 hoàn toàn giả lập từ cấu trúc `cards/demo/card.json`, gồm thiệp đầy đủ, rút gọn, đổi thứ tự và dùng chung ảnh. Ghi nhận đầu ra Studio, CLI và hành trình offline. Bổ sung vào `tests/config.cjs`, `tests/studio.cjs` và `tests/offline.cjs`. |
| 03 · sau 02 | Kỹ thuật | `tools/profile.cjs` hiện chỉ nhận schema 1. Thêm bước đọc phiên bản → chuyển đổi trên bản sao → kiểm tra. Giữ v1 nếu chưa cần đổi cấu trúc. Từ chối phiên bản lạ kèm hướng dẫn, giữ nguyên file gốc. Đọc lại bản đã chuyển không làm đổi nội dung. |
| 04 · sau 03 | Kỹ thuật + QA | Dùng chung bước tạo bản gửi cho `studio/editor.js` và luồng build qua `tools/card.cjs`. Liệt kê trường và tài nguyên cần thiết theo chương đang bật, tính cả phụ thuộc giữa các cảnh. Xem trước bản gửi trước khi xuất. Gắn chuỗi và media thử riêng vào chương tắt, kiểm tra cả dữ liệu nhúng trong HTML, bản cloud và demo bằng `tests/isolation.cjs`. Ảnh còn dùng ở cảnh khác phải hiển thị đúng và được báo cho người gửi. |
| 05 · sau 03, song song 04 | Studio | Mỗi dự án có ID, thời điểm sửa, phiên bản và danh sách media riêng. Tự lưu vào IndexedDB, hiện trạng thái, mở lại, nhân bản, xóa và quay về bản gần nhất. Thử đóng tab sau khi báo đã lưu, hết dung lượng, hai tab cùng sửa và nhập JSON lỗi. Không ghi đè bản tốt. Giữ xuất/nhập JSON đầy đủ để sao lưu sang máy khác. |
| 06 · sau 04 và 05 | Studio + QA | Nén bản ảnh dùng để gửi, giữ bản gốc trong dự án. Báo ảnh thiếu, dung lượng, chữ tràn và nội dung sẽ chia sẻ. Đo thiệp mẫu 10 ảnh trên cùng máy và mạng trước/sau. Thử Safari iPhone, Chrome Android, Zalo, Messenger, Chrome, Firefox và Safari desktop. Ghi máy, phiên bản, thời gian mở, lỗi và đường thay thế khi micro hoặc WebGL không khả dụng. |

Chạy `npm run test:config`, `npm run test:studio` khi sửa luồng nhập/xuất và `npm run release:local` trước khi chốt mốc. Tách kiểm thử CI dùng dữ liệu giả khỏi kiểm thử cần hồ sơ riêng. Không đưa hồ sơ khách vào Git, log hay kết quả kiểm thử công khai.

## Kiến trúc để giữ thiệp lâu dài

Giữ Three.js, Studio và esbuild. Tách theo trách nhiệm ngay trong repo hiện tại. Chỉ chuyển thành package khi có nhiều nơi cần dùng chung. Một ứng dụng backend chia theo chức năng, cơ sở dữ liệu quan hệ và kho media riêng là đủ cho đợt thử bán. Chọn nhà cung cấp sau khi đo chi phí lưu trữ, băng thông, sao lưu và khả năng chuyển dữ liệu.

| Thành phần | Quyết định |
| --- | --- |
| Dự án | Bản nháp có thể sửa, chứa cả chương tắt. Mặc định ở máy người tạo. Chỉ tải bản gửi đã duyệt lên khi xuất bản. |
| Bản phát hành | Mỗi lần phát hành tạo ID mới, lưu nội dung, media, phiên bản schema, engine, template và gói hiển thị tương ứng. Sửa nháp hoặc nâng engine không đổi thiệp đã gửi. Duy trì bộ mẫu cũ để thử nâng cấp và phục hồi. |
| Template | Đăng ký ID, phiên bản, chương hỗ trợ, tài nguyên và bản xem trước. Dùng Winter và Amber để kiểm tra tương thích. Thử một mẫu có câu chuyện mới sau khi đo nhu cầu. |
| Phân phối | HTML tự chứa và trình xem cloud cùng đọc bản gửi. Link trỏ đến một bản phát hành. QR dùng chính link đó. Tách quyền xem, mã truy cập, thời điểm mở và hạn lưu khỏi nội dung để thay đổi độc lập. |
| Đơn hàng | Lưu giá, tiền tệ, thời hạn và quyền lợi tại lúc mua. Một đơn gắn với một bản gửi đã duyệt. Tách trạng thái thanh toán khỏi trạng thái phát hành để có thể thử lại khi lỗi. |

## Luồng cloud cần chứng minh trước khi bán

1. Người gửi đăng nhập, xem trước và xác nhận bản gửi. Máy chủ kiểm tra chủ sở hữu, hạn mức, dung lượng và định dạng. Tách môi trường demo, thử nghiệm và sản xuất. Giữ GitHub Pages cho demo mẫu.
2. Tạo đơn chờ thanh toán. Xác minh thông báo từ cổng thanh toán ở máy chủ, đối chiếu đơn và số tiền. Thông báo lặp chỉ cấp quyền một lần. Nếu đã thu tiền nhưng tạo link lỗi, cho vận hành thử lại trên cùng đơn hoặc hoàn tiền. Không yêu cầu khách thanh toán lại.
3. Phát link ngẫu nhiên và QR. Mặc định ai có link đều xem được khi link còn hiệu lực. Cho người gửi chọn mã truy cập do máy chủ kiểm tra. Áp dụng cùng điều kiện cho media và bản tải xuống. Không để ảnh hoặc lời nhắn xuất hiện trong bản xem trước của ứng dụng chat.
4. Người gửi xem đơn, tải HTML, thu hồi link hoặc yêu cầu xóa. Hiển thị ngày hết hạn trước khi mua, nhắc tải về trước khi ngừng phục vụ. Công bố riêng hạn xóa dữ liệu chính và bản sao lưu. Thu hồi link không thu hồi được bản đã tải.
5. Vận hành theo dõi lỗi mở thiệp, lỗi phát hành, dung lượng và chi phí mỗi đơn bằng ID kỹ thuật. Không ghi nội dung thiệp, mã truy cập hay link đầy đủ. Diễn tập khôi phục cả dữ liệu và media, bảo đảm link bị thu hồi không hoạt động lại.

## Điều kiện mở bán

- [ ] Chủ dự án xác nhận quyền thương mại và xử lý xong rủi ro dữ liệu cũ. Hoàn tất rà soát nghĩa vụ kinh doanh tại thị trường bán, điều khoản, quyền riêng tư, hoàn tiền, lưu giữ và xóa dữ liệu.
- [ ] QA xác nhận khách A không thể sửa, tải bản riêng hoặc thu hồi thiệp của B. Kiểm tra link hết hạn, mã sai, truy cập trực tiếp media, xóa và khôi phục.
- [ ] Thử đơn thành công, hủy, sai số tiền, thông báo trễ/lặp, mất kết nối, phát hành lỗi và hoàn tiền trong môi trường thử. Đối soát được từng đơn.
- [ ] Có người phụ trách hỗ trợ, cảnh báo lỗi, cách dừng bán và quay về bản ổn định mà vẫn mở được thiệp đã phát hành. Kiểm tra HTML khi ngắt mạng.

## Thử nghiệm 30 ngày kể từ khi có beta

Tuyển 15–30 người thử miễn phí với dữ liệu mẫu. Tuần đầu quan sát tạo thiệp và mở trên điện thoại. Tuần hai sửa bước bỏ cuộc nhiều nhất. Tuần ba và bốn thử lại, khảo sát nhu cầu lưu giữ và mức sẵn lòng trả. Chưa thu tiền hoặc cam kết thời hạn dịch vụ.

| Chỉ số đề xuất | Cách đo và quyết định |
| --- | --- |
| Trung vị tạo thiệp ≤ 5 phút | Từ tạo mới tới xem trước hợp lệ. Ghi riêng tỷ lệ bỏ cuộc. Nếu chậm, rút gọn nhập liệu trước khi thêm công cụ. |
| ≥ 95% lượt mở mobile thành công | Số lượt vào được chương đầu trên tổng lượt mở hợp lệ trong thử nghiệm, tách theo trình duyệt. Báo cả số đếm vì mẫu nhỏ. Nếu thấp, ưu tiên giảm tải và chế độ nhẹ. |
| ≥ 10 người tự hoàn thành | Đếm người tự tạo, gửi và xác nhận người nhận mở được thiệp mẫu. |
| Chi phí mỗi thiệp | Đo dung lượng, lượt mở, băng thông và thời gian hỗ trợ để so sánh các phương án lưu trữ. |

Chỉ mở rộng khi luồng bán ổn định và có bằng chứng nhu cầu. Ưu tiên 3.1 cho lời chúc nhóm nếu nhiều người muốn cùng đóng góp, hoặc thêm template nếu lựa chọn mẫu là lý do bỏ mua. Để gói doanh nghiệp, Memory Vault, AI, marketplace và AR ngoài phạm vi 3.0.

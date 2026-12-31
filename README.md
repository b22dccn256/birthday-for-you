# Lumière d’hiver

**Birthday For You · 2.7.0 · Birthday Studio**

## Cửa hàng và thư viện thiệp

Đọc [đánh giá và lộ trình](docs/lo-trinh-cua-hang.txt) cùng [hướng dẫn thanh toán SePay](docs/sepay.txt). Có ba bản dựng từ cùng mã nguồn trong `tools/pages/`. Cả ba dùng Studio mẫu, giữ nguyên đường dẫn cho bản nháp và chỉ nạp demo 3D khi có yêu cầu.

| Bản dựng | Lệnh | Phạm vi |
| --- | --- | --- |
| Cửa hàng SePay mô phỏng | `npm run payments:build` rồi `npm run payments:demo` | [Thử phát hành thiệp](http://127.0.0.1:4177/shop/). Mô phỏng trên máy, mất đơn khi khởi động lại. |
| Máy chủ Cổng thanh toán SePay | `npm run payments:build` rồi `npm run payments:serve` | Cần Node.js 22.14+, biến môi trường, HTTPS, IPN và lưu trữ bền vững. Bản dựng `dist/checkout/` cần máy chủ `payments/server.cjs`. Chạy `npm run test:payments` để thử ngoại tuyến. |
| Cửa hàng tĩnh nhận yêu cầu | `npm run storefront:serve` | Dựng và mở máy chủ tại [127.0.0.1:4174](http://127.0.0.1:4174/). Chỉ phục vụ `dist/storefront/`. |
| Cửa hàng để đưa lên hosting riêng | `npm run storefront:build` | Dựng lại mẫu, Studio và cửa hàng. Chỉ tải lên nội dung `dist/storefront/`. Không có thiệp cá nhân hay công cụ người bán trong đó. |
| Thư viện GitHub Pages | `npm run pages:build` | Chỉ triển khai `dist/pages/` theo quy trình bên dưới. Có tra cứu thiệp công khai, không nhận đơn. |

Chạy `npm ci` khi cài lần đầu. Sau khi có địa chỉ chính thức, đặt biến môi trường `STOREFRONT_URL` bằng địa chỉ HTTPS có dấu `/` cuối, rồi dựng lại cửa hàng để tạo canonical, sitemap, Open Graph và dữ liệu có cấu trúc. Nếu thiếu địa chỉ, các trang giao diện cửa hàng dùng `noindex`. Bản SePay chỉ tạo sitemap khi dựng với `SEPAY_ENV=production`. Trên GitHub, biến cùng tên của Actions chỉ đổi liên kết dịch vụ ở chân trang Pages. Mặc định vẫn dẫn tới trang dịch vụ cũ. Không đổi workflow triển khai sang thư mục cửa hàng. Xem [giới hạn GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

- `/collections/` lọc theo người nhận, tìm không dấu và hiển thị mục yêu thích. Mục yêu thích dùng chung với Studio trên cùng trình duyệt, tên miền và đường dẫn gốc.
- `/products/sakura-memories/`, `/products/a-thousand-stars/`, `/products/ho-bang/` và `/products/nang-am/` mở thông tin của từng mẫu miễn phí. Đường dẫn sang Studio chứa mã và phiên bản mẫu. Chạy `npm run pages:covers` sau khi dựng và thay đổi các mẫu để cập nhật ảnh WebP từ Chrome.
- `/shop/` và `/custom-order/?plan=ANH` chỉ có trong bản cửa hàng. Giá, quyền lợi và liên hệ lấy từ `shop/catalog.json`. Dịch vụ làm hộ dùng `price`. Khách xem trước và tự gửi bản soạn cho cửa hàng, bản soạn chưa phải đơn đã nhận hay đã thanh toán.
- Bản SePay gộp Hồ Băng và Nắng Ấm thành hai màu của một mẫu, giữ cả hai đường dẫn. Khách được soạn và xem trước miễn phí. Bảng giá `services` trong `shop/catalog.json` cấp link và QR cho từng thiệp đã chốt. Bánh và thư miễn phí 7 ngày. Thiệp 3D có giá 29.000 ₫ cho 30 ngày hoặc 49.000 ₫ cho 1 năm. Bộ 119.000 ₫ gồm ba lượt Trọn vẹn, sử dụng trong 12 tháng.
- Sau khi máy chủ xác nhận thanh toán, `/payment/` chuyển tới `/my-templates/` để sao chép link, tải QR và quản lý từng thiệp. Hãy lưu mã khôi phục hoặc xác minh email nếu đã bật SMTP. Khách có quyền cũ vẫn dùng được mẫu đã mua. Chạy `npm run payments:report` trên máy chủ để xem số liệu tổng hợp.
- Sau `npm run storefront:build`, chạy `npm run test:storefront`, `npm run test:pages` và `npm run test:shop` với Chrome. Các bài thử dùng dữ liệu mẫu và không gửi đơn.

## Cửa hàng độc lập

Bản nhận làm hộ dùng bánh và thư trong `shop/`. Cả bốn mẫu 3D đang ở trạng thái `commercialRights: pending`. Bản mô phỏng và SePay Sandbox cho phép thử đủ gói. Máy chủ Production chặn đơn 3D với từng mẫu chưa duyệt, khóa Bộ 3 cho đến khi toàn bộ mẫu đủ điều kiện. Giữ nguyên thư viện công khai và `/tran/` trên GitHub Pages. Không đưa cửa hàng, dữ liệu thanh toán hoặc nội dung khách hàng lên Pages.

- `npm run shop:build` dựng bản thử với các kênh liên hệ bị tắt.
- `npm run test:shop` kiểm tra giao diện, gói, nội dung soạn đơn và đường dẫn liên hệ trong Chrome ngoại tuyến. Nếu có bộ công cụ nội bộ, bài kiểm tra còn kiểm tra sổ đơn và tệp thiệp giao khách.
- `npm run shop:release` dựng bản nhận đơn theo `shop/catalog.json` và chỉ ghi ra đĩa. Chỉ triển khai `dist/shop/index.html` lên Sites. Mỗi lần sửa giá hoặc liên hệ cần dựng và xuất bản lại.

Hai tệp `shop/merchant.html` và `shop/merchant.js` thuộc bộ công cụ nội bộ, lưu ngoài Git. Khi có hai tệp này, lệnh dựng còn tạo `dist/merchant/index.html` cho người bán. Giữ riêng bản sao hai tệp nguồn và sao lưu sổ đơn trên trình duyệt.

## Đường dẫn trên GitHub Pages

Các đường dẫn dưới đây tính từ [trang chủ Birthday For You](https://b22dccn256.github.io/birthday-for-you/). Giữ dấu `/` cuối đường dẫn. Dùng chữ thường, số và dấu gạch nối cho mã thiệp, ví dụ `sinh-nhat-2027`.

| Mục đích | Đường dẫn | Cách dùng |
| --- | --- | --- |
| Tra cứu | `/#cards` | Nhập mã hoặc dán liên kết rồi chọn **Tìm thiệp**. |
| Gửi cho người nhận | `/cards/<mã-thiệp>/` | Chọn **Mở thiệp** hoặc sao chép liên kết trong kết quả. |
| Xem mẫu | `/templates/<id>/` | [Hồ băng](https://b22dccn256.github.io/birthday-for-you/templates/winter/), [Nắng ấm](https://b22dccn256.github.io/birthday-for-you/templates/amber/), [Sakura Memories](https://b22dccn256.github.io/birthday-for-you/templates/sakura/), [A Thousand Stars](https://b22dccn256.github.io/birthday-for-you/templates/stars/). |
| Quản lý dự án | `/studio/` | [Mở Studio](https://b22dccn256.github.io/birthday-for-you/studio/) hoặc [vào trình chỉnh sửa](https://b22dccn256.github.io/birthday-for-you/studio/#editor). |

**Thiệp đã xuất bản là công khai.** Trang chủ không liệt kê người nhận. Ai biết hoặc đoán được mã đều có thể mở thiệp. Bản nháp trong Studio chỉ nằm trên trình duyệt. Tạo hoặc sửa bản nháp không tự xuất bản.

**Quản lý liên kết** — Chạy `npm run pages:links` để xem địa chỉ chuẩn và đường dẫn cũ. Khai báo mã thiệp và bí danh trong [routes.cjs](tools/pages/routes.cjs). Mẫu mới lấy từ danh mục, ưu tiên phiên bản cao nhất đang hoạt động. Các link đã gửi vẫn mở được, gồm `/demo/`, `/sakura/` và các URL có phiên bản. [Studio cũ](https://b22dccn256.github.io/birthday-for-you/studio-demo/) vẫn mở riêng để truy cập bản nháp đã lưu ở địa chỉ đó.

**Triển khai** — [Workflow Pages](.github/workflows/deploy.yml) chạy khi đẩy lên `main`. Với mỗi thiệp, cung cấp tệp HTML đã duyệt tại `dist/<mã-thiệp>/index.html` trước bước `pages:build`. Khi thay bản thiệp đang dùng, cập nhật cả ID tệp trong GitHub Release và SHA-256 của tệp trong workflow. Không xóa bản nháp Release đang được sử dụng. Chỉ thư mục `dist/pages/` được triển khai.

**Kiểm tra** — Sau `npm ci`, chạy `npm run template:build`, `npm run studio:demo` rồi `npm run test:pages` với Chrome. Bài kiểm tra dùng thiệp giả lập. Để dựng đầy đủ tại máy, chuẩn bị các bản HTML cá nhân đã duyệt rồi chạy `npm run pages:build`.

## Mở trang quản lý từ terminal

Từ thư mục dự án, chạy `npm ci` khi cài lần đầu. Chọn một cách truy cập và dùng lại cách đó cho những lần sau.

| Môi trường | Lệnh |
| --- | --- |
| Máy chủ cục bộ | `npm run studio:serve` rồi mở [Birthday Studio](http://127.0.0.1:4173/). Nhấn Ctrl+C để dừng. |
| PowerShell, mở bản ngoại tuyến đã dựng | `Start-Process .\dist\studio-demo\index.html` |
| CMD, mở bản ngoại tuyến đã dựng | `start "" "dist\studio-demo\index.html"` |

Để dựng lại bản ngoại tuyến, chạy `npm run studio:demo`. Đường dẫn mặc định mở trang quản lý. Thêm `#editor` vào cuối địa chỉ để vào thẳng trình chỉnh sửa. Máy chủ cục bộ chỉ phục vụ Studio mẫu trên máy này.

**Bản nháp gắn với trình duyệt và địa chỉ mở.** Trước khi chuyển giữa tệp ngoại tuyến và máy chủ, đổi tên tệp hoặc đổi máy, hãy sao lưu JSON rồi chọn **Mở từ máy** ở nơi mới. Bản nháp không tự đồng bộ.

Để làm thiệp đầu tiên, chọn **Tạo nhanh** ở trang chủ. Chọn mẫu, nhập thông tin, thêm ảnh, viết lời chúc rồi xem lại thiệp. **Studio nâng cao** mở cùng dự án và giữ lịch sử hoàn tác trong phiên. **Tạo thiệp** trên thanh đầu trang vẫn mở biểu mẫu trực tiếp.

Trên điện thoại, kéo tay nắm hoặc dùng hai mũi tên để thu gọn và mở rộng bảng chỉnh sửa. Chọn **Thêm** để chỉnh quà, âm thanh, chương và thiết kế. **… → Lưu JSON** sao lưu dự án. **Xong → Tải HTML** tạo tệp gửi cho người nhận.

Trong trình chỉnh sửa, nhấn Ctrl+S hoặc Cmd+S để sao lưu JSON. Màn hình kiểm tra trước khi gửi cũng có nút **Sao lưu dự án JSON**. Tệp này giữ cả nội dung đã tắt nên chỉ lưu cho người tạo thiệp.

Trên Windows có Google Chrome, chạy `npm run package:studio` để dựng, đóng gói và kiểm tra bản ngoại tuyến trong `dist/Birthday-For-You-2.7.0.zip`. Giải nén rồi mở **Studio.html**. Gói đi kèm bốn thiệp mẫu và hướng dẫn tiếng Việt.

## Thử bốn mẫu thiệp

Chạy `npm ci`, `npm run template:build` và `npm run studio:demo`. Mở `dist/studio-demo/index.html` trong trình duyệt để thử bốn mẫu, gồm Hồ băng, Nắng ấm, Sakura Memories và A Thousand Stars. Thiệp mẫu nằm ở `dist/templates/<id>/v1/index.html`. Các tệp này tự chạy ngoại tuyến sau khi dựng.

Chọn một mẫu khác để xem thử. Chọn **Hủy** để giữ thiệp hiện tại hoặc **Áp dụng** để đổi mẫu. Dùng **Hoàn tác đổi mẫu** ngay sau khi áp dụng nếu muốn quay lại. **Tạo thiệp mẫu** bắt đầu một dự án mới. Dùng **Lưu JSON** trước khi đổi tên hoặc di chuyển Studio.

[Chơi thử trên GitHub Pages](https://b22dccn256.github.io/birthday-for-you/templates/amber/) · [Thiệp mẫu ngoại tuyến](index.html) · [Cách sử dụng](#cách-sử-dụng) · [Thêm mẫu](#thêm-mẫu) · [Công nghệ](#công-nghệ) · [Kiểm thử](#kiểm-thử)

Sáu cảnh nối tiếp nhau trên một mặt hồ mùa đông. Khi người xem thổi nến, ánh sáng trên bánh và bầu trời cùng chuyển từ ban ngày sang đêm. Toàn bộ trải nghiệm chạy trong trình duyệt và có thể mở ngoại tuyến từ một tệp HTML.

## Sakura Memories · Mẫu thử miễn phí

Mẫu thứ ba kể về một lần đi lạc đến cây cầu đỏ. Mở [thiệp Sakura ngoại tuyến](dist/sakura/index.html) sau khi dựng, hoặc chọn **Thiệp → Sakura Memories** trong [Studio mẫu](dist/studio-demo/index.html). Đổi mẫu giữ nguyên lời chúc, ảnh tải lên và chú thích. Chọn **Tạo thiệp mẫu Sakura Memories** để bắt đầu một dự án riêng với toàn bộ câu chuyện mẫu.

Chạy `npm run build:demo`, `npm run build:sakura`, `npm run studio:demo` rồi `npm run test:sakura`. Bài thử so sánh HTML từ Studio và CLI, đổi mẫu qua lại, kiểm tra ảnh tải lên, sáu cảnh, lời nhắn ẩn và bưu thiếp. Xem [hướng dẫn dùng thử](cards/sakura/huong-dan.txt). Bản này tách riêng khỏi gói 2.5.0-rc.1 đã đóng trước đó.

## Cách sử dụng

1. Mở website trên điện thoại hoặc máy tính và chọn **Mở thiệp**. Nhấn **Bật nhạc** nếu muốn nghe nhạc nền.
2. Vuốt qua album hoặc chọn biểu tượng lưới để tìm nhanh một ảnh. Chạm ảnh giữa hoặc tấm ảnh người tuyết cầm để xem toàn ảnh. Trên máy tính, chọn album rồi dùng phím **←** và **→**.
3. Chọn **Đến bàn tiệc**, kéo để xoay bánh rồi nhấn **Ước và thổi nến**. Hiệu ứng tự chạy mà không cần quyền truy cập micro.
4. Chạm con dấu để đọc thư, mở hộp quà rồi chọn **Ngắm cực quang**. Dùng các nút ở chân trang để quay lại một cảnh bất kỳ.

**Lưu bưu thiếp** — Từ album, chọn ảnh rồi chạm bông tuyết ở góc trên bên trái. Chạm quả cầu để đổi ảnh. Chọn **Lưu bưu thiếp** để lưu tệp PNG 1080 × 1350 px về máy.

**Xem ngoại tuyến** — Mở `dist/tran/index.html` (thiệp riêng) hoặc `dist/demo/index.html` (bản mẫu) bằng trình duyệt. Các liên kết đến trang bên ngoài cần kết nối Internet.

Trong album, nhấn nút đếm ảnh rồi chọn **Dòng thời gian** để xem chú thích theo thứ tự người gửi chọn. Nhấn lại để trở về lưới. Chọn một ảnh để đồng bộ với người tuyết và quả cầu. Dùng Tab, Enter và Escape khi thao tác bằng bàn phím.

## Ghép ảnh và lời nhắn ẩn 2.4

Trong **Miền ký ức**, chọn một ảnh rồi nhấn **Ghép ảnh**. Bàn 3 × 3 có ba mảnh đúng ở đầu ván. Chạm hai mảnh để đổi chỗ, chạm lại mảnh đầu để bỏ chọn. Dùng phím mũi tên để di chuyển, Enter hoặc Space để chọn. **Xem ảnh gốc** hiện hình vuông cần ghép. **Gợi ý** xếp đúng một mảnh. Không giới hạn thời gian. Nhấn × hoặc Escape để về album bất cứ lúc nào.

Sau khi ghép, thiệp hé lộ cách mở lời nhắn. Có thể khám phá trực tiếp bằng cách mở bông tuyết cạnh ngày sinh và chạm quả cầu ba lần trong cùng một lượt mở. Mỗi lần chạm vẫn đổi ảnh. Đóng quả cầu để đặt lại bộ đếm. Bưu thiếp PNG vẫn chỉ dùng ảnh và lời chúc sinh nhật.

Trong Studio, mở **Chương → Trò chơi và lời nhắn ẩn**. Bỏ chọn **Ghép ảnh trong album** để tắt trò chơi. Xóa nội dung lời nhắn để tắt riêng bất ngờ. Trong card.json, hai trường tùy chọn tương ứng là `puzzle` (true hoặc false) và `surprise` (tối đa 240 ký tự, có thể dùng `{recipient}`). Lời nhắn nằm trong HTML, không dùng để chứa thông tin cần bảo mật.

Kiểm tra bằng `npm run test:puzzle` sau khi dựng thiệp. Bài thử kiểm tra đổi mảnh, giải bằng gợi ý, chơi lại, thoát, quả cầu có một ảnh và tải PNG.

## Đèn trời 2.3

Tại **Cực quang**, chọn **Viết điều ước**, nhập tối đa 180 ký tự rồi chọn **Thả đèn trời**. Có thể chọn **Để sau** hoặc nhấn Escape. Nút **Xem lại hành trình** luôn cho phép bắt đầu lại mà không cần nhập điều ước.

Thiệp xóa nội dung ngay khi thả đèn hoặc đóng cửa sổ và không truyền hay lưu lời ước. Khi thiết bị yêu cầu giảm chuyển động, đèn và lời chúc hiện ở trạng thái tĩnh. Chọn **Trở về** để xem lại cảnh kết hoặc viết điều ước khác.

Trong Studio, mở **Chương** để chỉnh lời kết hoặc tắt đèn trời. Trong card.json, `closing` là lời kết tùy chọn, hỗ trợ xuống dòng. Đặt `lantern` thành false để ẩn nút viết điều ước. Các hồ sơ cũ vẫn dùng lời kết ban đầu và bật đèn trời mặc định.

Chạy `npm run test:lantern` sau khi dựng thiệp chính để thử nhập, hủy, thả đèn, quay lại và kiểm tra phiên bản không có đèn.

## Birthday Studio 2.2

Mở [Studio riêng](dist/studio/index.html) hoặc [Studio mẫu](dist/studio-demo/index.html) trên máy đã dựng. Nếu chưa có tệp, dùng Node.js 22, chạy `npm ci` rồi `npm run studio:demo`. Lệnh `npm run studio` tạo Studio riêng từ private/card.json. Sau khi dựng, trình soạn thảo chạy trong trình duyệt khi mất mạng.

1. Chỉnh thiệp hiện tại hoặc chọn **… → Tạo mới** để bắt đầu với ảnh phong cảnh mẫu. Ngày nhập theo DD/MM/YYYY. Chọn chủ đề, kiểm tra chữ ký và các liên kết cuối thiệp.
2. Trong **Album**, thêm ảnh JPG, PNG hoặc WebP. Dùng mũi tên để đổi thứ tự, mở **Chỉnh kỷ niệm** để sửa chú thích, ngày và vị trí ảnh. Trong **Lá thư**, tách đoạn bằng dòng trống. Thêm lời nhắn thoại và bản chữ ở **Âm thanh**. Chỉnh phiếu quà ở **Quà** và thứ tự chương ở **Chương**.
3. Chọn chương trên thanh **Hành trình**, chuyển giữa khung điện thoại và máy tính hoặc chọn **Xem thử** để mở rộng. Nhấn Esc để thu nhỏ. Thử micro trong HTML đã xuất vì khung xem trước bị giới hạn quyền.
4. **Lưu JSON** tải hồ sơ kèm ảnh và âm thanh về máy. Dùng **… → Mở JSON** để chỉnh tiếp. JSON thường không kèm tài nguyên chỉ mở được khi Studio có sẵn các tệp cùng đường dẫn. **Đặt lại** trở về hồ sơ lúc dựng Studio, giữ các bản nháp đã lưu và không ghi đè private/card.json.
5. Chọn **Hoàn tất** để kiểm tra người nhận, số chương, ảnh, phiếu quà, lời thoại, lời nhắn ẩn và tên miền liên kết. Studio kiểm tra định dạng đường dẫn tại máy, không truy cập trang đích. Nếu ảnh trong bản gửi không đọc được, hãy quay lại thay ảnh. Khi kiểm tra xong, chọn **Tải HTML** và chỉ gửi tệp HTML này. Studio riêng và JSON vẫn chứa dữ liệu riêng.

**Giảm dung lượng ảnh JPEG lớn** được bật mặc định khi xuất trong Studio. Ảnh JPEG riêng có cạnh dài trên 1.920 px hoặc khoảng 525 KB trở lên được thử mã hóa lại ở chất lượng 86%, giới hạn cạnh dài 1.920 px. Studio chỉ dùng kết quả nhỏ hơn bản gốc. PNG, WebP, ảnh phong cảnh dùng chung, JSON và bản nháp giữ nguyên. Bỏ chọn để xuất ảnh gốc như khi dựng bằng Node. Bản xem trước trong Studio dùng ảnh gốc. Hộp kiểm tra hiển thị dung lượng HTML cuối cùng và cảnh báo khi vượt 15 MB. Đây là ngưỡng gợi ý, không giới hạn tải xuống.

Để đo lại dung lượng, chạy `npm run studio:demo` rồi `npm run test:media`. Bài thử dùng 10 ảnh JPEG tổng hợp 2.400 × 1.600 px trong Chrome ngoại tuyến ở khung nhìn 360 × 740. Mức giảm phụ thuộc nội dung ảnh và trình duyệt.

**Bản nháp** lưu trong IndexedDB của trình duyệt, theo đường dẫn Studio. Khi tạo mới, nhập JSON hoặc chỉnh sửa, đợi trạng thái **Đã lưu trên máy** trước khi đóng tab. Nếu trường chưa hợp lệ, bản tốt gần nhất vẫn còn. Khi quay lại, mở **Thiệp của tôi** hoặc chọn **Bản nháp → Mở** trong trình chỉnh sửa. Mỗi thiệp giữ hai lần lưu thành công gần nhất, gồm cả ảnh và âm thanh. **Nhân bản** và **Mở bản trước** tạo thiệp riêng. Thiệp đã xóa vẫn chiếm dung lượng và có thể khôi phục từ **Thùng rác**.

Người dùng chung hồ sơ trình duyệt có thể mở bản nháp. Trước khi đổi máy, chuyển đường dẫn Studio hoặc xóa dữ liệu trình duyệt, hãy sao lưu JSON. Nếu hết dung lượng hay có xung đột với tab khác, lưu JSON rồi mở lại tệp thành dự án mới.

Kiểm tra bằng `npm run test:studio` sau khi dựng Studio riêng hoặc `npm run test:studio -- --demo` sau khi dựng Studio mẫu. Bộ kiểm tra dùng Chrome, so sánh HTML với bản Node, lưu và mở lại JSON, thêm ảnh, đổi thứ tự và mở thiệp ngoại tuyến.

## Âm thanh trong bản 2.1

Ở cảnh bánh, nhấn **Ước và thổi nến** để dùng nút như trước. Khi trình duyệt hỗ trợ, có thể chọn nút micro, cho phép truy cập rồi chờ dòng “Thổi nhẹ vào micro nhé!”. Giữ yên lặng trong lúc đo nền. Nút micro dừng nghe khi chạm lại, khi rời cảnh, khi chuyển tab hoặc sau 20 giây. Nếu micro bị chặn, tiếp tục bằng nút chính.

Âm thanh từ micro chỉ được phân tích tại chỗ, không lưu hay gửi đi. Bộ phát hiện đo mức âm lớn hơn nền trong ít nhất 250 ms. Tiếng nói hoặc tiếng nhạc lớn cũng có thể kích hoạt, nên tắt nhạc khi cần.

Để đính kèm lời chúc có sẵn, đặt tệp vào `private/audio/` và thêm trường sau ở cấp ngoài cùng của `private/card.json` rồi chạy `npm run build`.

```json
"voice": {
  "file": "audio/loi-chuc.mp3",
  "transcript": "Nội dung lời nhắn bằng chữ"
}
```

Dùng tên tệp không dấu, không khoảng trắng với đuôi mp3, m4a hoặc wav. Trình phát chỉ hiện trong thư khi có cấu hình. Khi phát lời nhắn, nhạc nền tạm dừng. Người nhận có thể đọc bản chữ nếu thiết bị không phát được tệp. Cả âm thanh lẫn bản chữ đều có thể được trích xuất từ HTML, chỉ chia sẻ với người dự định nhận.

Chạy `npm run test:audio` để thử bằng micro giả lập và WAV im lặng, không cần cấp quyền micro thật.

## Dựng thiệp 2.0

Dùng Node.js 22 và chạy `npm ci` khi thiết lập máy mới. Sau khi cài phụ thuộc, chỉ cần gửi một tệp HTML đã dựng. Tệp index.html ở gốc là bản chốt 2.4.0. Lệnh dựng không tự ghi đè tệp này.

| Mục đích | Lệnh | Hồ sơ nguồn | Tệp xuất |
| --- | --- | --- | --- |
| Thiệp chính trên máy | `npm run build` | `private/card.json` | `dist/tran/index.html` |
| Bản mẫu | `npm run build:demo` | `cards/demo/card.json` | `dist/demo/index.html` |

**Sao lưu thư mục private** ở nơi riêng tư. Git bỏ qua cả thư mục này và dist. Không ghi đè hồ sơ có sẵn. Để tạo thiệp thứ hai trên máy mới, sao chép thư mục cards/demo thành private rồi chỉnh card.json. Đặt ảnh riêng trong private/photos. Khi sửa hồ sơ, dựng lại trước khi mở hoặc kiểm thử.

- Giữ `schemaVersion` bằng 1. Đặt `id`, tên người nhận `recipient`, chữ ký `sender` (có thể để trống) và ngày `date` dạng YYYY-MM-DD. Mỗi phần tử trong `letter` là một đoạn văn, có thể chèn `{recipient}`. Mỗi phần tử trong `gifts` là cặp tiêu đề và nội dung. `links` tùy chọn chứa các cặp nhãn và URL HTTPS.
- Mỗi mục `memories` có ID duy nhất, `file` dạng photos/ten-anh.jpg (cũng nhận png và webp), mô tả `alt` và tùy chọn `caption`, `date`, `focus` (vị trí dọc 0–100%). Bốn ảnh nền dùng chung có đường dẫn như bản mẫu. Cần ít nhất một ảnh và một quà.
- `theme` nhận ID có trong danh mục, chẳng hạn winter, amber, sakura hoặc stars. Mảng `chapters` bắt đầu bằng intro, kết thúc bằng end, có letter và có thể thêm album, party, present theo thứ tự mong muốn. Khi dựng lại bằng mã mới, bỏ album sẽ loại ảnh và mô tả album khỏi HTML, dùng ảnh nền của mẫu cho quả cầu và PNG. Bỏ present sẽ loại phiếu quà. Lời nhắn quả cầu, liên kết và lời thoại vẫn được gửi nếu có. Đặt `surprise` thành chuỗi rỗng để tắt lời nhắn.
- Chỉ chia sẻ tệp xuất đã kiểm tra. Kho mã nguồn công khai còn có ảnh trong assets/photos và các phiên bản trước trong lịch sử Git. Không sao chép hoặc tái sử dụng dữ liệu cá nhân.

## Đồ họa và mẫu thiệp 2.5

Sau khi dựng lại, mở thiệp và chọn **Tự động** trên thanh đầu trang để chuyển sang **Nhẹ**. Bấm lại để trở về tự động. Chuyển chế độ giữ nguyên chương, ảnh và nội dung thiệp. Lựa chọn chỉ áp dụng trong lần mở hiện tại. Khi máy báo tối đa 4 luồng CPU hoặc tối đa 4 GB bộ nhớ, hoặc cảnh mở đầu có nhiều khung hình chậm, chế độ tự động giảm tải tuyết, bánh, hộp quà và cực quang. Tùy chọn giảm chuyển động của hệ điều hành vẫn được giữ.

Với tên dài hơn 18 ký tự, ảnh nhỏ người tuyết cầm chỉ ghi lời chúc chung để tránh tràn chữ. Tên người nhận trong hồ sơ và các chương khác được giữ nguyên.

Studio lưu thêm `themeVersion` trong bản nháp và JSON. Thiệp cũ thiếu trường này dùng phiên bản 1 của mẫu đã chọn. Nếu không tìm thấy phiên bản, Studio báo lỗi và giữ nguyên hồ sơ đang mở. Hãy dùng Studio có phiên bản mẫu tương ứng.

### Thêm mẫu

Chạy `npm run template:create -- galaxy` rồi sửa các tệp JSON trong `templates/galaxy/v1/`. Dùng `npm run template:validate -- galaxy`, `npm run template:preview -- galaxy` và `npm run template:test -- galaxy`. Chạy `npm run studio:demo` để nạp danh mục mới vào Studio.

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

Môi trường kiểm thử sử dụng Node.js 22, npm và Google Chrome. Chạy `npm ci` rồi `node node_modules/playwright-core/cli.js install webkit firefox` để chuẩn bị kiểm thử đa trình duyệt. Dùng `npm run check:demo` cho dữ liệu mẫu. Với bản riêng, chạy `npm run build` để cập nhật HTML trước khi kiểm thử.

| Lệnh | Phạm vi |
| --- | --- |
| `npm run test:all` | Kiểm tra cấu hình, cách ly, ngoại tuyến và ba bộ bên dưới cho thiệp chính (30 ảnh, sáu chương). |
| `npm run test:demo` | Cùng quy trình cho mẫu chuẩn bốn ảnh, không cần private. |
| `npm run test:browsers` | Sáu chương và hộp kiểm tra HTML trên WebKit, Chrome giả lập ứng dụng nhắn tin và Firefox. |
| `npm run test:recovery` | Nhập JSON lỗi, phiên bản không hỗ trợ, hủy giao dịch IndexedDB, sao lưu JSON và khôi phục bản tốt. |
| `npm run test:dashboard` | Kiểm tra dự án, sao lưu, xung đột, xem thử và hai danh sách giả lập 100 mục sau khi dựng Studio mẫu. |
| `npm run check:27` | Chạy bộ hồi quy mẫu, trình duyệt, Dashboard, trình chỉnh sửa, tạo nhanh, truy cập và hiệu năng. |
| `npm run test:mobile` | Tạo nhanh trên màn hình cảm ứng mô phỏng, thử thay đổi kích thước, kéo ảnh, hoàn tác, tải và mở lại dự án. |
| `npm run test:accessibility` | Kiểm tra bàn phím, cây trợ năng và các quy tắc WCAG A/AA tự động trên Studio và thiệp mẫu. |
| `npm run test:budget` | Đo kích thước ảnh thu nhỏ, thời gian xử lý nhập liệu và thời gian thay nội dung khung xem trước. |
| `npm run test:quality` | Chế độ Nhẹ, cấu hình máy yếu giả lập, tên dài, xoay màn hình và tải PNG. |
| `npm run test:media` | Xuất thiệp thử có 10 JPEG tổng hợp, so dung lượng và kiểm tra ngưỡng cảnh báo. |
| `npm test` | Tên và ngày trên thiệp, hành trình qua sáu cảnh, điều khiển nhạc, xuất PNG và chế độ thiếu WebGL. |
| `npm run test:arrival` | Cảnh mở đầu, vị trí nút chính và thời gian hiển thị trên nhiều kích thước màn hình. |
| `npm run test:chapters` | Bố cục các cảnh tiếp theo, chọn ảnh, đồng bộ album với quả cầu và nhịp vẽ WebGL. |

Các kiểm thử hồi quy dùng nội dung và thứ tự chương chuẩn của mỗi bản. Khi thiết kế thiệp mới, cập nhật kỳ vọng kiểm thử tương ứng. Playwright ghi ảnh chụp và số liệu vào `test-results/`. Hãy kiểm tra ảnh chụp trước khi đính kèm vào báo lỗi công khai.

## Quyền riêng tư và sử dụng lại

- Ảnh chọn qua **Chọn ảnh trên máy** chỉ thay đổi album trong phiên xem hiện tại. Trình duyệt xử lý ảnh tại chỗ. Tải lại trang để trở về album mặc định.
- Nội dung đi kèm bản phát hành có thể được xem công khai. Vui lòng tôn trọng quyền riêng tư của những người xuất hiện trong ảnh.
- Vui lòng xin phép chủ sở hữu trước khi sao chép, đăng lại hoặc sử dụng mã nguồn, thiết kế và nội dung của dự án cho mục đích khác. Thư viện và phông chữ tuân theo giấy phép riêng được đính kèm trong bản dựng.

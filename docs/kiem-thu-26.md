# Chạy lại kiểm thử 2.6 trên Windows

Chạy từ thư mục gốc bằng PowerShell. Dùng Node 22, Google Chrome, Git và dữ liệu mẫu. Các kết quả, tệp cài đặt thử và bản sao tạm nằm trong `test-results/` đã được Git bỏ qua.

## Firefox và trình duyệt máy tính

```powershell
npm ci
node node_modules/playwright-core/cli.js install webkit
npm run setup:firefox
npm run template:build
npm run build:demo
npm run build:sakura
npm run studio:demo
npm run test:firefox
npm run test:browsers
```

Khi không đặt `PLAYWRIGHT_BROWSERS_PATH`, lệnh chuẩn bị trên Windows cài đúng revision của Playwright vào `test-results/playwright-windows`. Chỉ Firefox được chọn từ đó. Nếu đã đặt biến môi trường hoặc chưa cài cục bộ, Playwright dùng cấu hình sẵn có. Sau khi đổi phiên bản Playwright hoặc xóa thư mục kết quả, chạy lại lệnh chuẩn bị. Không hạ phiên bản và không bỏ bài thử khi trình duyệt lỗi.

## Chạy hai job của GitHub Actions trên máy

Cài Docker Desktop ở chế độ Linux containers và [act](https://nektosact.com/usage/runners.html). Cần mạng để tải image, actions, trình duyệt và gói npm. Trong lần thử này dùng act 0.2.99, Ubuntu 24.04 và Node 22.5.1.

```powershell
docker build -t birthday-ci:ubuntu24 tests/ci-local
.\tests\ci-local\run.ps1 -List
.\tests\ci-local\run.ps1
```

Có thể chỉ định `-Act .\test-results\act26\act.exe` nếu chương trình chưa có trong PATH, hoặc chọn `-Job browsers` hay `-Job demo`. Khi Docker Desktop không được nhận diện, kiểm tra `docker context inspect desktop-linux` và đặt `DOCKER_HOST` theo endpoint thực tế trong phiên PowerShell.

Script tạo một thư mục mới trong `test-results` chỉ gồm nguồn phục vụ kiểm thử, loại ảnh cũ, tệp riêng và HTML gốc. Mỗi lần chạy giữ lại bản sao để đối chiếu. Hai job chạy lần lượt để tiết kiệm RAM. Act mô phỏng sự kiện push và sao chép thư mục cục bộ thay cho checkout từ GitHub. Thư mục này không có commit nên có thể thấy cảnh báo thiếu ref. Kết quả không xác minh quyền của GitHub, sparse checkout từ xa, cache hoặc cấu hình chính xác của runner do GitHub quản lý.

## Chrome trên Android

Dùng máy ảo thử nghiệm riêng, không đăng nhập, chạy bằng cổng 5576. Cần Android SDK, platform-tools, emulator và AVD đã tạo. Kiểm tra tên AVD trước khi cài APK. Các lệnh dưới đây giả định đã dựng đủ HTML ở phần đầu, Chrome đã qua màn hình khởi động và cổng 8255, 9255 đang trống.

Trên máy thử, QEMU bị thoát khi dùng SwiftShader. Lượt chạy lại dùng GPU của máy với tham số `-gpu host -feature -Vulkan`. Đặt kích thước màn hình trước khi bắt đầu vì đổi mật độ giữa chừng có thể làm Chrome đóng tab. Chỉ chạy sau khi máy ảo khởi động xong và Chrome có socket `chrome_devtools_remote`. Nếu RAM hạn chế, chờ Docker chạy xong trước khi mở AVD.

```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb -s emulator-5576 emu avd name
& $adb -s emulator-5576 shell am start -n com.android.chrome/com.google.android.apps.chrome.Main
& $adb -s emulator-5576 shell cat /proc/net/unix | Select-String chrome_devtools_remote
& $adb -s emulator-5576 reverse tcp:8255 tcp:8255
& $adb -s emulator-5576 forward tcp:9255 localabstract:chrome_devtools_remote
npm run test:android -- --all
npm run test:media
npm run test:android -- --ten
```

Chrome nhận HTML từ máy chủ tạm chỉ nghe trên loopback, thông qua ADB. Chế độ `--all` mở bốn mẫu và kiểm tra đổi mẫu trong Studio. Chế độ `--ten` mở HTML có mười ảnh tổng hợp. Kết quả chụp màn hình ở `test-results/browsers/`.

## Mở từ hộp tin ntfy trên Android

1. Dùng [ntfy Android 1.26.0](https://github.com/binwiederhier/ntfy-android/releases/tag/v1.26.0), bản F-Droid release trên AVD thử nghiệm. Có thể tắt Wi-Fi, bật chế độ máy bay và từ chối quyền thông báo. Giữ kết nối ADB và Chrome đã mở ở bước trên.
2. Chạy `npm run test:android -- --from-message`. Bài thử phục vụ một tin mẫu bằng [giao thức đọc JSON của ntfy](https://docs.ntfy.sh/subscribe/api/) trên loopback. Không có dịch vụ phát tin. Mỗi lần chạy tạo mã tin mới.
3. Mở ntfy, chạm dấu cộng, nhập chủ đề `birthdayqa`, chọn **Use another server** và nhập `http://127.0.0.1:8255`. Kiểm tra đúng địa chỉ nội bộ trước khi chọn **Subscribe**. Nếu đã có chủ đề, kéo để làm mới. Không cần nhập nội dung vào ô soạn tin.
4. Trong vòng bốn phút, chạm vào liên kết Sakura trong tin mẫu. Bài thử đợi Chrome mở trang, sau đó chụp ảnh và thử sáu chương. Mã thử không tự mở URL thiệp ở chế độ này. Lưu ảnh màn hình ứng dụng trước khi chạm để xác nhận nguồn của liên kết.

Đây là ứng dụng nhận thông báo với hộp tin mẫu. Liên kết chỉ dùng trong môi trường kiểm tra. Phép thử không kiểm tra dịch vụ đẩy bên ngoài, SMS, tệp đính kèm, Zalo hoặc Messenger.

## HTML ngoại tuyến trong Android System WebView

Cần JDK 21, Android SDK Platform 36 và Build Tools 36.1.0. Ứng dụng thử chỉ đóng gói HTML bốn mẫu từ `dist/templates`, không xin quyền Internet hoặc micro. Dựng và cài lại sau mỗi lần thay HTML. APK có bật gỡ lỗi, chỉ dùng trên máy ảo.

```powershell
.\tests\android-webview\build.ps1
& $adb -s emulator-5576 install -r test-results/android26/preview.apk
npm run test:android -- --webview --all
& $adb -s emulator-5576 forward --remove tcp:9255
& $adb -s emulator-5576 reverse --remove tcp:8255
```

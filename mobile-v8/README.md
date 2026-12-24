# Native V8 alpha — Android, iOS
Khác ứng dụng V7.5.1 chỉ mở web: toàn bộ HTML/CSS/JS, engine và biểu tượng nằm trong binary. Native WebView phục vụ asset nội bộ, không cấu hình server.url, không redirect ra website. Dữ liệu cá nhân có thể chỉnh cục bộ. Phiên tập trung gọi Local Notifications khi người dùng bắt đầu và cấp quyền; không khẳng định thông báo nền doanh nghiệp. Native API sử dụng CapacitorHttp tới đúng Vercel preview, không bỏ kiểm tra Origin/phiên ở server. OAuth bảng tính chưa hỗ trợ native; cần browser PKCE/redirect được đăng ký và nghiệm thu. Phiên HttpOnly native cần kiểm tra trên từng OS; không hạ cấp bảo mật để vượt kiểm thử.

## Build thử nghiệm (không phải bản phát hành)
1. Node 22, npm; Android Studio với SDK 35, JDK 21; macOS/Xcode tương thích Capacitor 7 cho iOS.
2. Từ gốc: `npm ci`, `npm test`. `cd mobile-v8 && npm ci`.
3. `NH_NATIVE_API=https://<preview>.vercel.app npm run prepare:web`. Nếu bỏ biến, app dùng ngoại tuyến và hiện lỗi rõ khi cần server.
4. `npx cap add android` / `npx cap add ios` (chạy lần đầu), sau đó `npx cap sync`, `node ../configure-mobile-v8.cjs` để áp dụng biểu tượng và version.
5. Android: `cd android && ./gradlew assembleDebug`. iOS: `npx cap open ios` trên macOS, chọn simulator hoặc signing team cấp phép. Không dùng debug APK để phát hành production.
6. Kiểm thử cài vật lý theo A13 trước khi tạo AAB ký phát hành / iOS archive TestFlight.

Native projects sinh tái lập bằng CLI pin version và package-lock. Không commit thư mục build, ký số hay bí mật. PC dùng web/PWA cùng engine. Nếu API/phiên không kết nối, không coi ca doanh nghiệp là đã xác minh.

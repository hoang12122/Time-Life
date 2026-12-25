# Nhịp Ngày · Mobile preview 7.5.1

## Ba cách dùng

1. PWA: mở https://nhip-ngay-pms-7427-mobile-v751.vercel.app/ trên Chrome (Android) hoặc Safari (iOS), chọn **Cài ứng dụng**. Đây là trải nghiệm web toàn diện.
2. Android: APK companion thử nghiệm cài trực tiếp, có đồng hồ tập trung native và thông báo cục bộ (cần quyền Android 13+). Nút Mở Nhịp Ngày mở đường dẫn HTTPS trong trình duyệt mặc định/Custom Tab. Không nhúng WebView, không sao chép cookie/token đăng nhập.
3. iOS: SwiftUI companion có hẹn giờ và nhắc kết thúc cục bộ; mở phần mềm đầy đủ trong trình duyệt hệ thống. Cần Xcode, ký và chọn thiết bị thật. Không phải bản IPA đã ký.

Cả hai companion dùng cùng origin preview riêng. Sau khi mở website, tài khoản, ca làm và bảng tính vẫn do backend của Nhịp Ngày và cơ chế đồng bộ đã cấu hình quản lý. Hẹn giờ native là dữ liệu cục bộ riêng, không phải bản ghi nhiệm vụ hay số liệu doanh nghiệp. PWA và APK có thể có vùng lưu trữ khác nhau; hãy đăng nhập và bật đồng bộ theo tài khoản nếu cần. Không tự đồng bộ khi đóng ứng dụng. Không có OAuth mới hay quyền truy cập bảng tính bổ sung. Phiên bản thử nghiệm có thể yêu cầu xác thực Vercel Preview. Không chứa thông tin đăng nhập.

## Android – cài thử và build lại

Yêu cầu JDK 17+, platform SDK 35 và Android build-tools 35.0.0. Trên máy Linux/macOS có Bash, zip, Java:

```sh
export ANDROID_JAR="$ANDROID_HOME/platforms/android-35/android.jar"
export BUILD_TOOLS="$ANDROID_HOME/build-tools/35.0.0"
bash mobile/android/build-debug.sh
```

APK tại `mobile/android/build/NhipNgay-7.5.1-test.apk`. Build chạy aapt2, javac, D8, zipalign, apksigner; khóa cài thử chỉ lưu ở ~/.android/nhip-ngay-test.keystore, không đưa lên GitHub. Bản test không được sử dụng để phát hành Google Play. Cần ký release bằng khóa chính thức và đáp ứng chính sách Play trước khi xuất AAB. Bản APK ký bằng khóa khác không thể nâng cấp trực tiếp; không gỡ một bản có dữ liệu chưa đồng bộ. Android tối thiểu 6.0 (API 23). Thông báo nhắc kết thúc dùng AlarmManager không chính xác tuyệt đối; có thể bị trì hoãn, mất sau khởi động lại hoặc cưỡng chế dừng app.

## iOS – build và cài thiết bị thật

1. Máy Mac có Xcode và XcodeGen (có thể cài XcodeGen với Homebrew), chạy `cd mobile/ios && xcodegen generate`.
2. Mở NhipNgay.xcodeproj, chọn Signing & Capabilities → Team của chủ tài khoản → Automatic Signing. Nếu cần, đổi bundle identifier sang mã đã đăng ký của bạn.
3. Kết nối iPhone/iPad, bật Developer Mode nếu được yêu cầu, chọn thiết bị trong Xcode, nhấn Run. Việc ký bằng Personal Team cho phép giới hạn thử nghiệm tại chỗ; TestFlight/App Store cần Apple Developer Program.
4. Muốn TestFlight: tạo app trong App Store Connect, Archive → Validate → Distribute App. Thực hiện với Apple ID/Team của bạn trực tiếp trong Xcode, không gửi mật khẩu/certificate/private key cho trợ lý. Bản app còn cần xử lý điều khoản riêng tư, chính sách App Review và kiểm thử thiết bị. Apple có thể đánh giá companion mở web chưa đủ tính năng native cho App Store; timer cục bộ là phần native thử nghiệm, không bảo đảm xét duyệt.

iOS tối thiểu 16.0; màn hình SwiftUI và thông báo thông qua UserNotifications. Build CI compile device target không ký; không tạo IPA cài được cho người khác.

## Kiểm tra trước khi phát hành

- Android: cài APK thử nghiệm, mở app, mở website trong trình duyệt, đăng nhập và kiểm tra ca, lịch, đồng bộ, thời gian nghỉ; bắt đầu/dừng hẹn giờ, cả khi cấp/từ chối quyền thông báo.
- iOS: thử trên thiết bị qua Xcode / TestFlight sau khi ký; kiểm tra cả PWA Safari, background, thông báo cục bộ và link HTTPS.
- Kiểm tra quyền truy cập preview trước khi phân phối. Không thay đổi main, không tự promote, không chuyển dữ liệu production.

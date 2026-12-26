# Tài khoản và domain doanh nghiệp — V8 alpha

Đây là chức năng thử nghiệm, chưa được nghiệm thu trên tenant hoặc thiết bị thật. Môi trường Preview phải dùng kho riêng. Bản nâng cấp dùng namespace `preview-v8-auth2/`, tách với `preview-v8/` của mã cũ để mã cũ không bỏ qua chính sách mới. Tài khoản và dữ liệu thử không tự di chuyển giữa hai vùng. Không sử dụng thông tin doanh nghiệp thật cho đến khi kiểm thử bảo mật và quyền truy cập hoàn tất.

## Tài khoản cá nhân

- Người dùng có thể tạo tài khoản bằng tên đăng nhập và mật khẩu, hoặc dùng Google/Microsoft khi nhà cung cấp đã được cấu hình. Các tài khoản khác nhà cung cấp không được tự ghép theo địa chỉ email.
- Sau năm lần sai mật khẩu liên tiếp trong cửa sổ 15 phút, tài khoản mật khẩu bị khóa đăng nhập trong năm phút. Đây không thay thế giới hạn theo IP, giám sát tấn công và quy trình khôi phục tài khoản.
- Có thể đổi mật khẩu ở Hồ sơ → Bảo mật tài khoản. Máy chủ yêu cầu mật khẩu hiện tại, yêu cầu thêm mã Authenticator hoặc mã dự phòng khi đã bật MFA, và đăng xuất các thiết bị khác. Sau năm lần nhập sai mật khẩu hoặc mã trong cửa sổ năm phút, bước xác thực nhạy cảm bị khóa năm phút. Các giới hạn này chưa thay thế bảo vệ theo IP hoặc kiểm thử tải đồng thời trên hạ tầng thật.
- MFA Authenticator của tài khoản mật khẩu cần biến môi trường máy chủ `NH_TOTP_KEY` là 32 byte ngẫu nhiên, mã hóa hex. Dùng khóa riêng cho Preview, giữ ổn định và sao lưu an toàn; đổi hoặc mất khóa có thể khiến người dùng không xác thực được. Không đưa khóa hoặc mã khôi phục vào mã nguồn, nhật ký hay chat.
- Tài khoản Microsoft/Google dùng chính sách xác thực và MFA của nhà cung cấp. Nhịp Ngày không tự khẳng định rằng chính sách MFA của doanh nghiệp đã được bật.

## Xác minh domain và tenant

1. Cấu hình đăng nhập Microsoft OIDC cho Preview, gồm client ID, client secret và redirect URI. Ứng dụng Entra phải cho phép loại tài khoản tổ chức phù hợp và cấp quyền `openid profile email`. ID token cần có `tid`, `oid`, `email` và optional claim `xms_edov=true`. Nếu claim không có hoặc không hợp lệ, quyền doanh nghiệp bị từ chối; không dùng tên đăng nhập tự khai làm phương án thay thế.
2. Quản trị viên tổ chức vào **Doanh nghiệp → Thành viên → Domain và Microsoft Entra**, nhập domain email và Directory (tenant) ID. Đây chỉ là yêu cầu chờ, chưa bật chính sách.
3. Thêm bản ghi TXT công khai tại `_nhipngay-challenge.<domain>` với giá trị được hiển thị. Nhấn kiểm tra: máy chủ kiểm tra giá trị TXT và thông tin khám phá OIDC từ Microsoft để domain phân giải về đúng tenant đã nhập. Yêu cầu hết hạn sau bảy ngày.
4. Trước khi bật, quản trị viên phải đăng nhập Microsoft đúng tenant và domain. Tất cả thành viên đang hoạt động cũng phải có danh tính Microsoft đã được xác minh phù hợp; nếu chưa đạt, thao tác bị từ chối để tránh khóa tài khoản. Việc bật được xác nhận riêng và ghi vào nhật ký.
5. Khi đã bật, quyền doanh nghiệp yêu cầu đồng thời: phiên Microsoft có `tid` và `oid` hợp lệ, `email` có domain khớp và `xms_edov=true`, cộng với tư cách thành viên hoặc lời mời hợp lệ. Đối chiếu domain chỉ là điều kiện bổ sung; định danh và phân quyền vẫn theo tài khoản bất biến và vai trò, không tự cấp quyền hoặc tự nối tài khoản theo email.

Microsoft mô tả `xms_edov` là xác minh chủ sở hữu domain của email; claim này không chứng minh riêng việc người dùng hiện kiểm soát hộp thư. Một số tài khoản liên kết SAML/WS-Fed có thể không có claim này và sẽ bị từ chối. Cần thiết kế phương án xác minh hộp thư riêng nếu nghiệp vụ yêu cầu bằng chứng đó.

Phiên doanh nghiệp cần được làm mới bằng đăng nhập Microsoft trong vòng 24 giờ; việc vô hiệu hóa tài khoản ở Entra không được phản ánh tức thời. Tài khoản mật khẩu cũ chưa có cơ chế liên kết Microsoft và không thể được chuyển tự động; cần xây dựng và nghiệm thu quy trình di chuyển trước khi áp dụng cho tổ chức cũ. Không xóa tài khoản cũ để lách kiểm tra.

## Giới hạn chưa nghiệm thu

- Chưa cấu hình OAuth, optional claim, Conditional Access/MFA và domain DNS thực tế; chưa kiểm thử với tenant thật.
- Bản cài Android/iOS không tự có OAuth native hoặc API chỉ vì đã đóng gói giao diện. Cần cấu hình backend, kiểm thử phiên đăng nhập và thử trên thiết bị thật.
- Không có cơ chế khôi phục mật khẩu qua email, xác minh sở hữu hộp thư riêng, liên kết tài khoản hoặc đồng bộ trạng thái vô hiệu hóa Entra tức thời.

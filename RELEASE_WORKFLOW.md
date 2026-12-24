# Quy trình quản lý phiên bản Time-Life

## Quy tắc nhánh

| Nhánh | Mục đích |
| --- | --- |
| `main` | Nhánh ổn định, chỉ nhận bản phát hành qua pull request sau khi chủ dự án duyệt. |
| `release/v6.0.0` | Bản phát hành V6.0 hiện tại. |
| `release/v6.0.1` | Ví dụ nhánh cho bản sửa lỗi tiếp theo. |
| `release/v6.1.0` | Ví dụ nhánh cho bản có chức năng mới tương thích ngược. |
| `feature/<ten>` | Phát triển chức năng độc lập. |
| `fix/<ten>` | Sửa một lỗi cụ thể. |

Không cập nhật trực tiếp `main`. Khi bắt đầu phiên bản mới, tạo nhánh từ nhánh phát hành ổn định gần nhất. Giữ lại nhánh phiên bản cũ để dễ so sánh, kiểm tra và quay lại khi cần. Các ví dụ trên không phải là phiên bản đã phát hành.

## Đánh số phiên bản

- MAJOR (6.0.0 → 7.0.0): thay đổi lớn, có thể không tương thích.
- MINOR (6.0.0 → 6.1.0): bổ sung chức năng tương thích ngược.
- PATCH (6.0.0 → 6.0.1): sửa lỗi hoặc cải thiện nhỏ.

## Mỗi lần cập nhật
1. Tạo nhánh phiên bản riêng.
2. Chia công việc thành commit có nội dung rõ ràng, ví dụ `feat: add weekly report`, `fix: exclude canceled tasks from report rate`, `test: cover period filters`, `docs: update release notes`.
3. Cập nhật số phiên bản trong package.json, giao diện và cache PWA khi phù hợp. Cập nhật CHANGELOG.md, gồm nội dung bổ sung, cải tiến, lỗi đã sửa, kiểm thử, hạn chế.
4. Chạy npm test và npm run build. Kiểm tra báo cáo, đồng bộ nếu có môi trường OAuth, phân quyền và giao diện mobile.
5. Triển khai bản preview trước khi phát hành production. Ghi lại link deployment và commit tương ứng.
6. Tạo pull request vào main khi muốn phát hành ổn định. Chỉ merge khi chủ dự án đã duyệt; không force push, không xóa lịch sử.
7. Có thể tạo Git tag tương ứng sau khi duyệt bản phát hành.

## An toàn
Giữ các token, khóa MFA, URL kết nối cơ sở dữ liệu và thông tin riêng tư trong biến môi trường. Không commit .env, dữ liệu Excel riêng tư, hoặc dữ liệu doanh nghiệp. Nếu đổi schema/kho dữ liệu, sao lưu và kiểm tra di chuyển trước.

Quy tắc này được ghi trong repository để duy trì quy trình. Chưa bật quy tắc bảo vệ nhánh ở cấp GitHub.

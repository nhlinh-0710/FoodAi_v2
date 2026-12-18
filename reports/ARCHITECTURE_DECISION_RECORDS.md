# Quyết định kiến trúc

Các lựa chọn dưới đây được thực hiện trong phạm vi bản đánh giá cục bộ.

| Mã | Bối cảnh và quyết định | Hệ quả, điều kiện xem lại |
|---|---|---|
| 01 | Giữ Java 21, Spring Boot và một backend quản lý giao dịch. Bảo toàn API v1 theo khả năng tương thích | Tái sử dụng được logic có kiểm thử. Một số module còn truy cập trực tiếp repository dùng chung. Chỉ tách dịch vụ khi có lý do về tải hay sở hữu dữ liệu |
| 02 | Viết lại giao diện bằng React, TypeScript strict, Vite, Router, TanStack Query và Zod | Tách màn hình theo tác vụ, tách gói bản đồ và quản trị. Cần tiếp tục kiểm tra parity với UI cũ và giới hạn kích thước bundle |
| 03 | FastAPI và PyTorch CPU ở mạng riêng. Đóng gói một model đã kiểm tra SHA-256, một tác vụ tại một thời điểm | Không cần GPU hay gửi ảnh ra API ngoài. 429 khi bận và có chi phí RAM. Cần đánh giá throughput trước nhân bản |
| 04 | Người dùng quyết định biến thể và gram. Backend xử lý preview và lưu theo cùng quy tắc | Tránh suy diễn khối lượng từ hộp ảnh. Thêm bước thao tác, nhưng có lối nhập tay khi AI bỏ sót |
| 05 | Khởi tạo MySQL riêng bằng Flyway, tài khoản runtime DML, snapshot và biên nhận trong giao dịch | Không dịch chuyển dữ liệu v1. Phải kiểm tra nâng cấp và bản sao trước khi đổi schema. Không bảo đảm rollback DDL nguyên khối |
| 06 | Giữ JWT ngắn hạn theo cấu hình hiện có, kiểm tra phiên bản trên server, lưu theo tab | Đăng xuất thu hồi phiên trên mọi thiết bị. sessionStorage còn rủi ro XSS. Đánh giá cookie HttpOnly, SameSite và CSRF đồng bộ nếu đổi cơ chế |
| 07 | If-Match và giao dịch cho Admin, hồ sơ, mục tiêu, nhật ký. Revision cho bếp, UUID cho hai luồng tạo bữa | Client phải giữ phiên bản lúc bắt đầu sửa và xử lý xung đột. POST dùng lại khóa chỉ khi thử lại cùng ý định |
| 08 | Dùng dữ liệu ứng dụng cho trợ lý, truy vấn bản đồ theo thao tác chủ động. Dữ liệu công thức và giá đóng gói theo phiên bản | Không cần LLM tính phí. Ý định hữu hạn. Sửa giá và công thức cần phát hành lại. Tìm quán có phụ thuộc bên ngoài |
| 09 | Compose riêng, chỉ Nginx lắng nghe loopback, CLI cấp Admin, không đưa .env vào bản phát hành | Mọi cài đặt cần bảo vệ khóa và volume riêng. Public demo và production chờ phê duyệt |

Xem [kiến trúc và 14 sơ đồ](../docs/ARCHITECTURE.md), [nhật ký quyết định theo phase](../DECISION_LOG.md) và [kiểm kê lớp Java](../docs/JAVA_INVENTORY.md).

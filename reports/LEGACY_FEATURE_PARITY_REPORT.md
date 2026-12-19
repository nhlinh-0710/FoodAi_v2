# Đối chiếu FoodAI v1.0.0 với v2

**G02 NOT_VERIFIED.** Đã kiểm kê 689 tệp của tag phát hành, đối chiếu thêm 54 tài liệu lịch sử ở main. Cây thực tế dùng frontend, backend, ai-service, database, infra, scripts, tools tại gốc. Không có thư mục application trong tag. Không có bộ hồ sơ Capstone hoàn chỉnh, máy Windows của dự án hay tập kiểm thử AI gốc. Đã đọc trọng điểm và kiểm kê tự động. Chưa kiểm toán thủ công từng dòng hoặc chạy song song với hệ thống nghiệm thu cũ.

| Nhóm chức năng | Xử lý | Bằng chứng và khoảng trống |
|---|---|---|
| Đăng ký, JWT, profile, mục tiêu | Giữ logic server và bổ sung điều kiện áp dụng, thu hồi phiên | AT-01, 02, 12, 28. Chưa có xác minh email thực |
| Ảnh, AI, HITL | Dùng lại checkpoint, bảo vệ tệp theo tài khoản, đổi giao diện vùng | AT-03 đến 06. Không xác nhận chất lượng lại trên test set |
| Biến thể, khẩu phần, nhật ký | Dùng lại phép tính và chụp giá trị, thêm ghi giao dịch | AT-07 đến 13, 24, 25. Đã đối chiếu 18 trường trên sáu API và số liệu trợ lý |
| Gợi ý và bản đồ | Dùng lại lọc và xếp hạng, tích hợp bản đồ Leaflet | AT-14, 15. Chưa kiểm GPS thật, dữ liệu Overture bên ngoài còn thiếu |
| Công thức, kho và mua sắm | Bổ sung kế hoạch bếp có revision | AT-16, 17. Giá và công thức có phạm vi giới hạn |
| Khám phá và quay món | Giữ nghiệp vụ backend, viết lại điều khiển | AT-18, 19. Chưa bảo đảm độ phủ dị ứng |
| Trợ lý | Chọn truy vấn dữ liệu nội bộ để hạn chế lộ thông tin và chi phí | AT-20. Câu hỏi ngoài nhóm ý định hỗ trợ có thể không được đáp ứng |
| Quản trị | Phân quyền, CRUD món, biến thể, khẩu phần có kiểm soát và bảo vệ dữ liệu gốc | AT-21 đến 30. Có [duyệt nguồn, giá, công thức](../docs/evidence/reviews-r3.txt). Còn thiếu khởi tạo công thức cùng định lượng và đối chiếu Admin với máy Capstone. Chưa xác nhận đủ tương đương 11 phân hệ v1 |
| Frontend cũ | Thay HTML và JS toàn cục bằng ứng dụng React | Bộ test DOM v1 có giá trị đường cơ sở, không thể dùng số lượng test để chứng minh tương đương |
| Hạ tầng, dữ liệu | Không sử dụng launcher và thông tin truy cập cũ. Tạo project, DB và mạng riêng | AT-35, 36. Chưa kiểm tra trọn vòng trên máy đích |

[Kiểm kê tệp](../docs/legacy-inventory.csv) • [Tình trạng thẻ nguồn](../docs/evidence/runtime.txt) • [Kiểm thử bản tham chiếu](../docs/evidence/v1-baseline.txt) • [Đối chiếu 36 ca](../docs/REQUIREMENT_TRACEABILITY_MATRIX.md)

Trên bản sao biệt lập của v1 đã chạy hai nhóm frontend 253 và 76, Java 259 và catalog 16 đạt. Hai lỗi import do môi trường Python v1 thiếu ultralytics. Không thay đổi môi trường gốc để xử lý lỗi đó. Bản v2 đã chạy unit và inference trong môi trường AI riêng. Để đóng gate cần danh sách nghiệm thu do chủ dự án xác nhận, so sánh từng luồng và xử lý chênh lệch còn lại.

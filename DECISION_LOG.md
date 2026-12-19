# FoodAI 2.0 • DECISION LOG

- **A** Giữ Java 21, YOLO, MySQL. Thay frontend.

- **B** Dùng /api/v1 để tương thích.

- **C** Dùng font cục bộ có dấu tiếng Việt.

- **D** Tách runtime DML và migrator.

- **E** JWT bearer 120 phút, thu hồi toàn bộ phiên.

- **F** Không huấn luyện lại khi thiếu split độc lập.

- **G** Khoảng hiệu lực đóng ở đầu, mở ở cuối.

- **H** Không suy diễn chay đồng nghĩa không dị ứng.

- **I** Không gửi nội dung nhật ký ra LLM.

- **J** Giá và công thức tĩnh chỉ đọc ở UI.

- **K** Chặn phản hồi của phiên cũ.

- **L** Cổng 8092 loopback, project foodai-v2 và khóa ngẫu nhiên cho từng lần cài mới.

- **M** Tách tình huống Overture không có fixture khỏi tập tái lập. Giữ nguyên lỗi và đối số.

- **N** Giữ riêng kiểm thử cài mới, gate production và kết quả đánh giá nguồn. Kiểm chứng Gacha toàn chu kỳ trước bàn giao.

- **R2** Giữ phiên bản khi mở biểu mẫu, so sánh trong giao dịch và dùng khóa UUID cho cả hai đường tạo bữa. Chỉ cho xóa bản tự tạo đủ điều kiện, dữ liệu tham chiếu theo phiên bản vẫn chỉ đọc.

- **R3** Lưu thay đổi có phê duyệt trong MySQL. Dùng bản Ultralytics headless cùng phiên bản, giữ checkpoint gốc.

- **R3.1** Giữ xác minh ở từng lớp. Dùng archive từ Git thay vì đóng gói thư mục chạy.

- **R3.2** Cập nhật gói trong image mới, giữ MySQL 8.0.46. Chỉ dùng mysql CLI, mysqldump và server.

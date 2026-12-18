# Phạm vi dùng hiện tại

Dùng để đánh giá kỹ thuật trong mạng cục bộ với dữ liệu thử. Chưa đủ bằng chứng cho phát hành khách hàng. Đọc [các gate](../reports/RELEASE_READINESS_CHECKLIST.md) và [điều kiện đóng tồn đọng](../reports/REMAINING_LIMITATIONS.md).

- AI giới hạn 20 nhãn. Ảnh thật có thể không ra kết quả, nhầm món hoặc chỉ thấy một phần. Không suy ra gram thật từ ảnh.
- Dữ liệu món, giá và công thức không bao phủ mọi dị ứng. 30 biến thể thiếu dinh dưỡng. Cần kiểm tra thành phần và tham khảo người có chuyên môn khi cần.
- Trợ lý dùng quy tắc cho các ý định hỗ trợ. Không có mô hình hội thoại bên ngoài trong luồng chat.
- Tìm địa điểm cần nhà cung cấp còn hoạt động. Không cam kết tồn tại, giờ mở cửa, giá hiện tại hoặc đúng vị trí của mọi kết quả.
- Quản trị chưa cho chỉnh sửa đầy đủ công thức, giá, nguồn và quy trình duyệt. Lịch sử không phải kho bất biến chống quản trị DB. Đồng bộ giữa máy cần tải lại.
- Chưa xác minh cài đặt trọn gói trên Windows, hành vi dựng lại toàn bộ image, CI từ xa, hỗ trợ đọc màn hình, vận hành Internet, nghĩa vụ phát hành lại mọi nguồn và quy trình xử lý dữ liệu thật.

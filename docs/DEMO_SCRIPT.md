# Demo cục bộ khoảng 12 phút

Chuẩn bị trên DB thử riêng, tạo một Admin bằng CLI và một User bằng biểu mẫu. Dùng hai hồ sơ trình duyệt hoặc hai tab với hai lần đăng nhập. Không chiếu khóa, dữ liệu cá nhân hay console chứa token.

1. **Hồ sơ, 1 phút.** Dùng dữ liệu minh họa nữ 28 tuổi, cao 165 cm, nặng 60 kg, hoạt động nhẹ. Xác nhận điều kiện áp dụng và lưu mục tiêu. Quan sát ngày đang chọn.
2. **AI, 3 phút.** Tải `tests/fixtures/pho.png`. Đối chiếu nhãn, biến thể, đơn vị và gram. Chưa xác nhận thì chưa có bữa mới. Dùng `apps/web/public/food/8.jpg` để xem nhiều vùng, bỏ vùng sai. Thử `mixed.png` để minh họa nhãn cá chiên bị nhầm với bánh xèo. Sửa từng món trước khi lưu. Với `blank.png` hãy thêm thủ công.
3. **Nhật ký, 2 phút.** Thêm một món sau lần quét, sửa 123,45 g, đối chiếu tổng ngày và hỏi “Hôm nay tôi đã ăn những gì?”. Đổi ngày rồi quay lại. Xóa bữa thử qua hộp xác nhận. Chọn biến thể chưa có dữ liệu để giải thích PARTIAL hoặc UNKNOWN.
4. **Gợi ý và bản đồ, 2 phút.** Tìm Phở, thử Gacha sau khi khai báo dị ứng. Xem lý do và giới hạn thành phần. Nhập Hải Châu, Đà Nẵng. Chọn một thẻ rồi chọn ghim bằng bàn phím. Dịch vụ trực tuyến có thể trả số lượng khác nhau. Chỉ mở chỉ đường khi người xem muốn.
5. **Bếp, 2 phút.** Vào `/nau-an?id=1`, chọn bốn người. Khi dòng đầu cần 600 đơn vị và đang có 300 cùng đơn vị, danh sách mua còn 300. Lưu, đánh dấu phần đã mua và tải lại.
6. **Quản trị, 2 phút.** Trong DB thử, ghi lại giá trị cũ, sửa một biến thể, xem diff, xác nhận, đối chiếu tab User và lịch sử. Kiểm tra bữa cũ giữ giá trị gốc. Hoàn nguyên thay đổi qua thao tác mới và kiểm tra audit. Đăng xuất.

Nếu không có mạng ngoài, bỏ phần tra cứu trực tuyến và trình bày rõ [ảnh minh chứng của lần chạy trước](evidence/location.jpg). Xem [kế hoạch kiểm thử](TEST_PLAN.md) để kiểm tra xung đột và phân quyền.

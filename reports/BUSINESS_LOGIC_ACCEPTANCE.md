# Nghiệm thu nghiệp vụ

[Quy tắc và công thức](../docs/BUSINESS_RULES.md) • [Đối chiếu từng tình huống](../docs/REQUIREMENT_TRACEABILITY_MATRIX.md) • [Nhật ký API](../docs/evidence/api-tests.txt)

## Dinh dưỡng và ngày hiệu lực

Với cơ sở 276 kcal/100 g, 123,45 g cho 340,722 kcal trước khi làm tròn, hiển thị 340,72. Mẫu 100 g trả 276 và biên 5000 g trả 13800. Đối chiếu cả 12 tổ hợp hai biến thể × ba cỡ × số phần 1 và 1,5. Bảy đầu vào bất hợp lệ đều bị chặn, gồm gram 0, âm, quá 5000, hai cách chọn đồng thời, số phần ngoài biên và biến thể không thuộc món. [Bằng chứng tính](../docs/evidence/nutrition.txt).

Thêm món thiếu số liệu dẫn đến UNKNOWN. Cộng món đủ số liệu thành PARTIAL với 276 kcal cho phần biết. Xem trước không làm thay đổi nhật ký. Mục tiêu được xác nhận hôm nay không tạo mục tiêu cho hôm qua. Kiểm tra ngày trước và trở về hôm nay trên trình duyệt. Chưa chạy mọi kết hợp múi giờ, thay đổi ngày và ca đặc biệt về sức khỏe.

## Đồng bộ và toàn vẹn

Gửi hai yêu cầu xác nhận cùng UUID song song trả cùng ID, chỉ ghi một lần. Khi giá trị catalog chuyển 276 thành 277, preview mới là 277, bữa cũ và tổng ngày vẫn là 276. Gửi lại PATCH cùng khóa giữ phiên bản. Hai yêu cầu sửa khác nhau từ một phiên bản có một phản hồi 200 và một 409. Giá trị thử được khôi phục. Tab User đổi tên món rồi nhận lại tên cũ theo tab Admin. Ca đồng thời trên hồ sơ, mục tiêu và gram đều có một 200 và một 409. Thiếu If-Match trả 428. Lần thử cập nhật gộp sai dữ liệu được hoàn tác. Gửi lại yêu cầu tạo bữa sau khi xóa không làm bữa xuất hiện lại.

## Gợi ý, trợ lý và bếp

- [Đồng bộ theo ngày](../docs/evidence/workspace.txt) so sánh 18 trường của tổng ngày với nhật ký ngày, lịch sử theo khoảng, ăn ngoài, bữa kế tiếp, danh mục nấu ăn và chi tiết món. Sáu lần đối chiếu bao gồm hai ngày, thay đổi từ 276 lên 552 kcal, thiếu một phần, không rõ, rồi trống. Kiểm tra 648 so sánh, kể cả thuộc tính tùy chọn rỗng. Trợ lý trả đúng tổng ở ba ca đủ dữ liệu và đúng tập gợi ý trong kiểm tra API.
- [Kiểm tra ăn ngoài](../docs/evidence/recommendations.txt) duyệt trọn 40 ứng viên cho mỗi loại bữa. Loại năm món đầu còn 30 ứng viên, loại cả 20 món còn 0. Hạn mức 1, 25.000, 35.000 và 120.000 đồng lần lượt cho 0, 2, 10 và 38 kết quả. Không trả món thiếu giá trong danh sách theo ngân sách. Dị ứng trứng còn 38 ứng viên và giáp xác còn 16. Đã kiểm tra cảnh báo, tên món chay và thứ tự sau khi bỏ lọc. Dữ liệu nhà hàng có thể thiếu nguyên liệu ẩn hoặc có nhiễm chéo. Lọc tên có thể loại dư món hoặc bỏ sót dị nguyên.
- Đổi một lên hai người, dòng nguyên liệu đầu tăng 150 lên 300. Khi đã có 150, phần cần mua còn 150 và cận dưới chi phí giảm. Bốn người cần 600, tồn kho 300 thì giao diện mua sắm hiện 300. Sai đơn vị bị chặn. Ghi bằng revision cũ bị từ chối.
- Đã kiểm tra tìm Phở và quay món. Sau khi sửa lỗi đối chiếu egg với eggplant, [kiểm tra trọn vòng quay](../docs/evidence/gacha.txt) đã đối chiếu cả 50 ứng viên ban đầu. Với dị ứng giáp xác, trứng và đậu nành riêng, mỗi vòng có 28 món khác nhau. Khai báo cả ba còn 24 món. Cả bốn lần bắt đầu chu kỳ mới đều không trùng món cuối. Kiểm thử dựa trên danh mục đóng gói, không xác nhận thành phần ẩn hoặc nguy cơ nhiễm chéo. Giá, nguyên liệu và mức đáp ứng chế độ ăn cần đối chiếu người bán.
- Bản đồ trực tuyến trả 15 ghim và 15 thẻ ở lần thử. Không kiểm chứng từng thực đơn, chi phí, đường đi thật hoặc GPS thiết bị.

Các con số nghiệp vụ là giá trị mẫu từ QA. Trước sử dụng có ảnh hưởng sức khỏe cần rà soát chuyên môn, độ phủ thành phần, cách tính và cảnh báo.

## Quản trị danh mục

[Tình huống AT-22–27](../tests/integration/workspace.py) xác nhận tạo và gửi lại, phiên bản con thay đổi sau khi sửa cha, công bố, đọc qua API User, lưu trữ, ngăn xóa phụ thuộc và giữ lịch sử. Đã thay bộ nhớ đệm danh sách cũ bằng truy vấn trạng thái hiện tại. [Nhật ký thử](../docs/evidence/workspace.txt) và [ảnh xác nhận](../docs/evidence/states/preview-360.jpg). Công thức và giá tham chiếu vẫn được phân phối theo phiên bản.

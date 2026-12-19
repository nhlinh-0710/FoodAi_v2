# Giao diện và khả năng truy cập

R3 bổ sung màn hình Xét duyệt thay đổi, biểu mẫu đề xuất và xác nhận hai bước. [kiểm thử R3](../docs/evidence/regression-r3.txt) ghi nhận 210 ảnh chính trên 7 kích thước, không có lỗi tràn trang, ảnh hỏng hoặc vi phạm axe trong nhóm WCAG 2.0/2.1 A và AA được chọn. Thêm 42 ảnh trạng thái, 12 lượt axe cho trạng thái và 3 lượt cho các hộp thoại trong [kiểm thử xét duyệt](../docs/evidence/reviews-r3.txt). Đã thử điều hướng 11 liên kết User và 15 liên kết Admin bằng bàn phím. Không công khai ảnh mới chứa định danh QA. Vẫn cần thử trình đọc màn hình trên thiết bị thật.

## Bằng chứng lịch sử R2

Cấu trúc mới có vùng thao tác hằng ngày, tiến trình dinh dưỡng, ảnh món, giao diện quét với từng vùng xác nhận và khu quản trị thiên về tra cứu. Tham khảo ba hình người dùng cung cấp cho cách tổ chức thông tin. Sử dụng giao diện tiếng Việt, màu xanh, nền sáng, ảnh có ghi nguồn, điều hướng và biểu mẫu theo vai trò.

## Phạm vi kiểm tra

29 màn hình gồm đăng nhập, 14 màn User và 14 màn Admin. Chromium chạy ở 1920×1080, 1440×900, 1366×768, 1024×768, 768×1024, 390×844 và 360×800. Đã lưu 203 ảnh. Các phép kiểm không ghi nhận tràn ngang toàn trang, ảnh không tải, khối báo lỗi bất ngờ hoặc mất điều hướng. axe với nhóm WCAG 2.0/2.1 A/AA tại 390 và 1440 có 58 lượt quét, 0 vi phạm được phát hiện. Kết quả tự động không chứng nhận tuân thủ WCAG đầy đủ.

Đã xem bảng ảnh của cả bảy kích thước và mẫu chi tiết. Kiểm tra bố cục, căn dòng số, khoảng cách, độ tương phản, vùng quét và điều hướng. Bảng Admin chuyển thành từng bản ghi dọc ở màn hẹp. Đã sửa CSS khiến biểu mẫu có thể vẫn hiển thị sau bước xem trước và khôi phục focus khi đóng hộp thoại. Màn xác nhận ở 360 px còn đủ chỗ cho cả hai nút. Màn xóa ở 390 px nêu tác động và cho phép hủy.

[Ca trạng thái](../apps/web/e2e/states.spec.ts) tạo 42 ảnh của sáu trạng thái qua bảy kích thước. Có thử [đang tải](../docs/evidence/states/loading-360.jpg), [lỗi mạng](../docs/evidence/states/error-390.jpg), [trống](../docs/evidence/states/empty-1024.jpg), [tạo mới](../docs/evidence/states/create-1440.jpg), [xem trước](../docs/evidence/states/preview-360.jpg) và [xác nhận xóa](../docs/evidence/states/delete-390.jpg). Ca tải và lỗi chặn kết nối thử. Ca trống và CRUD gọi cụm thật.

[Kiểm thử bàn phím](../apps/web/e2e/keyboard.spec.ts) với giảm chuyển động đã đi qua 175 lượt liên kết, gồm 11 mục User và 14 mục Admin tại mỗi độ rộng. Kiểm tra tên truy cập, viền focus, kích thước tối thiểu 24 px và hiển thị trong vùng nhìn. Trên màn hẹp, focus được giới hạn trong menu và trở lại nút mở khi đóng. Đã thử Enter, Space, Tab, Shift+Tab, Escape và [xem menu Admin](../docs/evidence/keyboard/admin-360.jpg). Thêm 12 lượt axe trên trạng thái phụ và 2 lượt trên menu, tổng cộng 72 lượt theo nhóm quy tắc đã chọn, không phát hiện vi phạm. Chưa thử thiết bị vật lý hoặc trình đọc màn hình chuyên dụng.

[Bản đồ](../apps/web/e2e/resilience.spec.ts) đã kiểm tra hai chiều thẻ và ghim, kết quả thật với khu vực nhập tay và vị trí trình duyệt giả lập. Từ chối quyền không phát sinh yêu cầu. Xóa vị trí dọn danh sách và bản đồ. [Mất tile](../docs/evidence/map-fallback.jpg) vẫn chọn được thẻ, tìm kiếm mất kết nối giữ nguyên khu vực. Chưa kiểm định tọa độ phần cứng, thực đơn hoặc lộ trình.

| Mục | Ảnh trực tiếp |
|---|---|
| Đăng nhập | [Desktop](../docs/evidence/ui/login-1440.jpg) · [Mobile](../docs/evidence/ui/login-390.jpg) |
| Tổng quan | [Desktop](../docs/evidence/ui/home-1440.jpg) · [Mobile](../docs/evidence/ui/home-360.jpg) |
| Xác nhận | [Ảnh ghép](../docs/evidence/hitl.jpg) · [Ảnh bàn ăn thật](../docs/evidence/table.jpg) |
| Tìm quán | [Kết quả trực tuyến](../docs/evidence/location.jpg) |
| Quản trị | [Biến thể](../docs/evidence/ui/admin_variants-1440.jpg) · [Màn hẹp](../docs/evidence/ui/admin_variants-390.jpg) · [Xem thay đổi](../docs/evidence/edit.jpg) |

Ảnh tổng hợp theo chiều rộng [1920](../docs/evidence/sheet1920.jpg), [1440](../docs/evidence/sheet1440.jpg), [1366](../docs/evidence/sheet1366.jpg), [1024](../docs/evidence/sheet1024.jpg), [768](../docs/evidence/sheet768.jpg), [390](../docs/evidence/sheet390.jpg), [360](../docs/evidence/sheet360.jpg). [Kết quả từng ảnh](../docs/evidence/visual.json) và [kịch bản](../apps/web/e2e/visual.spec.ts).

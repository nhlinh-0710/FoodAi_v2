# Dữ liệu và phạm vi sử dụng

| Tập | Nội dung có thể kiểm tra | Giới hạn |
|---|---|---|
| Huấn luyện | Checkpoint, 20 nhãn và tham số lịch sử | Không có đủ ảnh, polygon và manifest chia train/val/test trong nguồn công khai đã đọc |
| Hồi quy suy luận | 9 ảnh ở [fixtures](../tests/fixtures/README.md) gồm phở, bánh xèo, cơm tấm, bàn ăn, hai ảnh ghép và ba nền | Cỡ nhỏ, không đại diện phân phối người dùng |
| Kiểm tra bàn ăn | [Ảnh thật](../apps/web/public/food/8.jpg) dùng riêng với governance.spec.ts | Không có mask chuẩn cho từng món |
| Dinh dưỡng | 20 món, 178 biến thể, 444 khẩu phần, 11 VERIFIED, 137 ESTIMATED, 30 PENDING | VERIFIED là trạng thái nguồn của hệ thống. Không tương đương xác nhận y khoa |
| Công thức, giá, địa điểm | 30 công thức, 76 giá tham chiếu, 20 khoảng giá ăn ngoài tham chiếu. Tra cứu trực tuyến tách riêng | Đơn vị, vùng, thời điểm, độ phủ thành phần và điều khoản nhà cung cấp có thể khác |

Đọc [registry dữ liệu](DATA_SOURCE_REGISTRY.md), [manifest thử](../tests/fixtures/manifest.json), [ghi công](../apps/web/public/credits.txt) và [NOTICE](../NOTICE). Hai ảnh thử bổ sung được ghi riêng trong README của fixtures. Không đưa ảnh người dùng thật, dữ liệu nhật ký cũ hay dataset huấn luyện vào gói. Ảnh thử dùng nguồn minh họa có sẵn và tổ hợp phục vụ kiểm thử. Kết quả sửa nhãn của người dùng là phản hồi, chưa phải tập train.

## Trước khi công bố chất lượng

Đối chiếu quyền từng nguồn. Tạo manifest có SHA-256, tác giả, điều khoản sử dụng, lớp, thiết bị, món và nguồn thu. Đánh dấu cảnh ghép. Loại trùng byte và ảnh gần trùng, giữ ảnh cùng bữa, cùng chuỗi chụp và các biến thể của nó trong một phân vùng. Kiểm tra hình học polygon, ảnh hỏng, lớp sai, mất cân bằng, điều kiện ánh sáng, góc chụp, món giữa vùng miền. Khóa tập test trước điều chỉnh ngưỡng. Báo cáo P/R, AP theo lớp, confusion matrix, tỷ lệ bỏ sót từng vùng và lỗi dương trên ảnh ngoài miền. Chưa thực hiện được các bước này với tập gốc. Không ngoại suy từ fixture sang người dùng mới.

Chỉ dùng phản hồi có quyền xử lý, đã loại thông tin nhận dạng và có cơ chế rút lại. Cần chủ dữ liệu duyệt chính sách lưu, hủy và truy cập trước thu thập.

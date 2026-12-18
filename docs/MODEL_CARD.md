# FoodAI • nhận diện món Việt

Mã phiên bản `foodai-yolov8-v1`. Checkpoint YOLOv8 segmentation có 20 lớp từ tag FoodAI v1.0.0, commit `afbb7338fc6d2817730a5ec12d12007ea28ef205`. [Registry](../machine-learning/model-registry/production.json) là danh sách nhãn theo chỉ số, dùng cùng 20 ánh xạ MySQL. Tệp `apps/ai-service/models/foodai-yolov8-seg-v1.pt` có 23.871.988 byte, SHA-256 `4fe690e1116e20e9f3b29f83209c9c775f16dbacec1a9bf85733ea2ffa5ed46d`. Chỉ nạp checkpoint đã kiểm tra nguồn và hàm băm. Dữ liệu pickle không tin cậy có thể thực thi mã.

## Cách dùng

1. Gửi một ảnh tĩnh JPEG, PNG hoặc WebP qua backend, tối đa 10 MiB và 20 triệu điểm ảnh. Chuẩn hóa hướng EXIF, xử lý trên CPU. Ngưỡng mặc định 0,25. Giữ được nhiều vùng của cùng lớp. Đường phục vụ trả nhãn gốc, độ tin cậy và hộp theo kích thước ảnh. Không dùng diện tích mask để quy đổi gram.
2. Đối chiếu từng vùng với món, cho phép bỏ, sửa, thêm thủ công và chọn biến thể. Kiểm tra lại cả vùng có điểm cao. Người dùng xác nhận lượng ăn trước khi ghi. Không có nhận diện biến thể độc lập.
3. Mỗi tiến trình có một chỗ suy luận, phản hồi 429 khi bận, thời hạn chờ 25 giây. Tác vụ nền đang chạy giữ chỗ đến khi kết thúc. Nếu dịch vụ không sẵn sàng, ghi bằng luồng thủ công.

## Bằng chứng và giới hạn

| Nguồn checkpoint | Precision | Recall | mAP50 | mAP50–95 |
|---|---:|---:|---:|---:|
| Hộp | 0,63502 | 0,53088 | 0,57608 | 0,39781 |
| Mask | 0,51879 | 0,42464 | 0,45015 | 0,26776 |

Đây là metadata lưu trong checkpoint. Cấu hình huấn luyện ghi nhận 100 epoch, batch 4, patience 20, imgsz 640 và workers 0. Không suy ra số vòng thực chạy hay độ chính xác tại nơi triển khai. Chưa có tập giữ lại đủ nhãn để tái tính. Không huấn luyện lại. Trên ảnh thử có bỏ sót, nhận nhầm, giảm điểm khi che khuất và không tìm được món khi ảnh mờ. Xem [đánh giá thực nghiệm](../reports/AI_EVALUATION_REPORT.md) và [nguồn dữ liệu](DATASET_CARD.md). Không sử dụng để xác định dị ứng, chẩn đoán hoặc tự ghi bữa.

Khi thay model, lưu checkpoint mới theo phiên bản riêng, ghi thông tin giấy phép, kiểm tra thứ tự lớp và so sánh có đối chứng ở cùng độ phân giải, ngưỡng, môi trường và tập giữ lại. Cập nhật kiểm tra hash ở script, Dockerfile và Compose. Khôi phục đồng thời mã, ánh xạ và trọng số đã kiểm chứng nếu có suy giảm. Không ghi đè bản cũ.

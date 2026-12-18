# Kết quả đánh giá nhận diện

**Đã chạy mô hình thật. Chưa xác minh độ chính xác trên tập kiểm thử độc lập.** [Model card](../docs/MODEL_CARD.md) ghi thông số nguồn. [Dataset card](../docs/DATASET_CARD.md) trình bày giới hạn và quyền sử dụng.

FastAPI nạp checkpoint segmentation 20 lớp. Suy luận trên CPU, ngưỡng 0,25. Xử lý trùng chéo lớp dựa trên IoU 0,75. Giao diện vẽ hộp và cho người dùng xác nhận từng vùng. Đã kiểm tra bằng HTTP và Chromium với database thật trong cụm QA.

| Ảnh hoặc phép thử | Kết quả | Ý nghĩa |
|---|---|---|
| pho.png | pho_bo 0,6140 | Có vùng chỉnh sửa |
| banh-xeo.png | banh_xeo 0,4227 | Nhận ra lớp với điểm thấp |
| mixed.png, ghép | ca_chien 0,5758 và pho_bo 0,5417 | Nhầm bánh xèo thành cá chiên. Sửa trước khi ghi |
| same-class.png, ghép | pho_bo 0,5346 và 0,5243 | Giữ hai vùng cùng lớp |
| food/8.jpg, ảnh bàn ăn thật | nem_nuong 0,4294 và bun_cha 0,3155 | Hai vùng có thể chỉnh. Bỏ một vùng thì chưa phát sinh mục nhật ký. Chưa có chuẩn nhãn |
| com-tam.png và family-table.png | 0 vùng | Bỏ sót trên ảnh thực. Cần nhập tay |
| Nền đen, xám, trống và ảnh ngoài miền tổng hợp | 0 vùng | Chưa suy ra tỷ lệ dương giả chung |
| Làm mờ sigma 10, che nửa trái | Không có vùng khi mờ, pho_bo 0,4602 khi che | Nhạy với chất lượng ảnh |
| Không khóa, tệp cụt, burst 4 | 401, 400, một 200 và ba 429 | Xác nhận chặn truy cập và giới hạn đồng thời |

## Chi phí và độ trễ

Hai lượt cùng chín ảnh. Lượt đầu trung vị 314,0 ms, khoảng 229,5–2054,3. Lượt lặp 319,7 ms, khoảng 226,0–512,3. Đây là thời gian HTTP nội bộ theo từng ảnh. Đợt lặp kéo dài 3,342 giây, dùng trung bình 2,616 lõi CPU và đạt đỉnh RSS 608.124 KiB ở tiến trình phục vụ. Máy Cloud chạy Docker rootless thiếu cgroup riêng cho từng container. Không suy ra công suất production từ mẫu này.

Metadata checkpoint cho mask mAP50 0,45015 và mAP50–95 0,26776, box tương ứng 0,57608 và 0,39781. Không tái tính P/R, AP từng lớp, confusion matrix hoặc leakage khi không có ground truth và phân vùng. Không dùng confidence của một ảnh như tỷ lệ chính xác. Không có fine-tune hoặc bằng chứng cải thiện chất lượng so với v1.

[Đợt đầu](../docs/evidence/ai.jsonl) • [Đợt lặp](../docs/evidence/ai-benchmark.jsonl) • [CPU và RAM](../docs/evidence/ai-resources.json) • [Stress](../docs/evidence/ai-stress.jsonl) • [Ảnh thật](../docs/evidence/table.jpg) • [HITL](../docs/evidence/hitl.jpg)

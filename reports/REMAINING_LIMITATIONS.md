# Tồn đọng và điều kiện đóng

| Ưu tiên | Tồn đọng | Điều kiện đóng |
|---|---|---|
| Trước phát hành | Windows Docker Desktop | Kiểm tra bộ cài ZIP và các launcher PowerShell trên Windows sạch. Linux đã qua kiểm tra cài mới, stop/start và rebuild. |
| Trước phát hành | Dữ liệu người dùng và an toàn | Duyệt cách lưu ảnh, thông tin sức khỏe và vị trí. Kiểm tra lưu giữ, xóa, phục hồi, thông báo sự cố, TLS, proxy, CVE, quota và quyền vận hành |
| Trước phát hành | Quyền sở hữu và nguồn | Chủ dự án duyệt quyền phân phối trọng số, nội dung ảnh, NIN, dữ liệu công thức và tuân thủ AGPL. Cung cấp hồ sơ nghiệm thu Capstone và ba tệp pilot Overture còn thiếu |
| Trước phát hành | Quyền Admin | Đánh giá thay trọn bộ dinh dưỡng, quản lý nguyên liệu, định lượng, thêm công thức, cập nhật JSON gốc và đối chiếu với quy trình vận hành thực tế. |
| Trước phát hành | Phụ thuộc | Ở mốc 9cd3489, Trivy ghi nhận 357 kết quả HIGH và 3 CRITICAL trên bốn image. Đây là số cặp cảnh báo và gói theo image, có thể trùng mã CVE. Đối chiếu [chi tiết](../docs/evidence/images-r3.txt), ưu tiên nhóm có bản vá và quét lại sau cập nhật. |
| Trước công bố chất lượng | AI | Có quyền dùng tập kiểm tra tách biệt, nhãn polygon, rà soát rò rỉ dữ liệu, kiểm từng lớp và ảnh ngoài miền. Đánh giá tỷ lệ bỏ sót và nhầm trong cảnh bữa thật |
| Trước tư vấn sức khỏe | Dinh dưỡng và dị ứng | Cập nhật 30 biến thể còn thiếu, xác minh các ước tính, thành phần ẩn, quy tắc loại trừ và đối tượng áp dụng với chuyên gia. Không bảo đảm món an toàn cho người dị ứng |
| Trước mở rộng | Bản đồ và UX | Thử phần cứng GPS, hạn mức nhà cung cấp, trình đọc màn hình và thiết bị thật. Đã kiểm tra phím, màn hẹp, mạng lỗi, mất tile và sáu trạng thái phụ |
| Trước vận hành công khai | CI và hạ tầng | Duyệt môi trường, ngân sách, DNS, điều khoản dịch vụ, bảo mật, backup, kế hoạch quay lui. Chạy CI sạch, kiểm tải và giám sát ở hạ tầng đích |

**Duyệt của chủ dự án** cần trước việc công bố bản phát hành, truy cập hệ thống và dữ liệu chưa được cung cấp, thay đổi không thể hoàn tác, mở mạng công cộng hay dùng tài nguyên phát sinh chi phí. Không yêu cầu nhập mật khẩu hoặc khóa vào cuộc trò chuyện. Kết quả cục bộ chưa đủ để ký chấp thuận khách hàng.

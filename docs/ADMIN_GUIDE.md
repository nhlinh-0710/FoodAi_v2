# Quản trị FoodAI

## Tạo tài khoản

Chạy script tạo Admin sau khi mọi container đã khỏe. Dùng một email mới. Ký tự nhập mật khẩu được che, tối thiểu 12 byte, tối đa 72 byte, có chữ và số. CLI đăng ký qua backend trong mạng Docker. Chỉ ID vừa tạo được xét cấp quyền, dưới khóa giao dịch, và ghi LOCAL_ADMIN_BOOTSTRAP. Trùng email sẽ dừng. Nếu đăng ký thành công nhưng bước cấp quyền lỗi, tài khoản còn là User. Điều tra nhật ký và kiểm tra DB trước khi xử lý.

## Công việc hằng ngày

- Đăng nhập bằng Admin để vào /admin. Kiểm tra số lượng, chất lượng và trạng thái hệ thống. Vùng User có điều hướng riêng. Kiểm thử người dùng bằng tài khoản khác.
- Mở Người dùng để xem vai trò và trạng thái. Thay đổi vai trò hoặc khóa làm mất hiệu lực phiên cũ. Hành động khiến không còn Admin hoạt động bị từ chối.
- Mở Món ăn, Biến thể hoặc Khẩu phần, chọn nút chi tiết, sửa trường được phép, **Xem thay đổi** rồi **Xác nhận lưu**. Bản ghi có phiên bản. Khi gặp 409, đóng hộp thoại, tải lại, so sánh rồi mới áp dụng lại. Không tự động gửi lại nội dung cũ.
- Chỉnh số liệu thủ công làm hạ mức xác minh mặc định. Cần hồ sơ nguồn phù hợp để đánh dấu VERIFIED. Ảnh nhận diện dùng ánh xạ lớp cố định. Không lưu trữ hoặc xóa món đang được model tham chiếu. Nhật ký đã chốt không bị viết lại khi đổi danh mục.
- Dùng Chất lượng, Nguồn dinh dưỡng, Lịch sử, Phản hồi AI và Kiểm toán để rà soát. Sắp xếp trong trang đang xem. Dùng **Đề xuất** để gửi hiệu chỉnh công thức, giá và nguồn cho một Admin khác xét duyệt.

Trang Trạng thái là tín hiệu vận hành. Hãy đối chiếu API và bản ghi thật trước khi kết luận. Một số tên thành phần vẫn phản ánh khả năng tích hợp cũ. Trợ lý đang chạy nội bộ. Không gửi phản hồi người dùng đi huấn luyện khi chưa có cơ sở pháp lý và quy trình loại bỏ nhận dạng.

## Thêm và gỡ dữ liệu danh mục

1. Trong Món ăn, chọn **Thêm món**, nhập tên và vùng, xem trước rồi xác nhận. Món mới ở trạng thái bản nháp. Chỉ xuất bản sau khi kiểm tra dữ liệu liên quan.
2. Thêm biến thể cho món đang hoạt động hoặc bản nháp. Tạo khẩu phần cho đúng cặp món và biến thể. Ghi rõ gram, đơn vị, cơ sở đo. Dữ liệu còn thiếu giữ ở trạng thái chờ. Kích hoạt bản con khi đã duyệt, sau đó xuất bản món.
3. Khi ngừng phục vụ, lưu trữ món hoặc vô hiệu hóa bản con. **Xóa bản ghi** chỉ dành cho bản do workspace tạo, không còn công bố hay hoạt động và không bị ràng buộc. Kiểm tra hậu quả ở bước xác nhận. Dọn lần lượt khẩu phần, biến thể, rồi món. Backend giữ lịch sử và từ chối xóa dữ liệu gốc, lớp model hoặc đối tượng còn được tham chiếu.
4. Trên màn hình hẹp, mở điều hướng bằng Enter hoặc Space. Dùng Tab, Shift+Tab để di chuyển, Escape để đóng. Nếu AI mất kết nối, màn hình trạng thái chuyển sang suy giảm. Nguồn bản đồ có thể là NOT_PROBED cho tới khi kiểm tra riêng.


## Gửi và xét duyệt thay đổi

1. Cần hai tài khoản Admin hoạt động. Mở **Công thức**, **Giá tham khảo** hoặc **Nguồn dinh dưỡng**. Chọn **Đề xuất** cạnh bản ghi. Có thể đổi tên và mỗi dòng một bước nấu, hiệu chỉnh số tiền theo đúng đơn vị hoặc cập nhật trích dẫn nguồn của biến thể. Giá là số nguyên dương theo VND. Giá tham khảo phải nằm giữa hai cận.
2. Điền lý do kèm căn cứ có thể đối chiếu. Không nhập dữ liệu cá nhân hoặc khóa truy cập. Chọn **Xem trước thay đổi**, kiểm tra từng dòng rồi **Gửi đề xuất**. Nội dung này chỉ có hiệu lực sau khi được duyệt.
3. Trong **Xét duyệt thay đổi** (`/admin/reviews`), chọn một mục chờ duyệt. Người gửi có thể **Rút đề xuất**. Admin khác có thể **Phê duyệt** hoặc **Từ chối**. Kiểm tra dữ liệu cũ và mới, nhập ghi chú, đọc hậu quả và xác nhận. Nếu bản gốc đã đổi, từ chối hoặc rút đề xuất cũ, mở lại bản gốc rồi lập đề xuất mới.
4. Lọc theo trạng thái để xem quyết định, thời gian và mã Admin. Kiểm tra lại trong danh mục và tài khoản User. Việc duyệt không chứng minh công thức đã thử tại bếp, giá thị trường chính xác hay số liệu dinh dưỡng đã được chuyên gia xác minh.
5. Cần hoàn tác một thay đổi đã duyệt thì lập đề xuất mới với giá trị trước đó. Giữ nguyên lịch sử. Quy trình này chỉ áp dụng cho ba loại đề xuất trên. Từ **Biến thể**, có thể dùng **Đề xuất nguồn** để mở cùng quy trình. Nếu chưa có trích dẫn, cần duyệt nguồn trước khi chuyển sang trạng thái có dữ liệu. API thay toàn bộ số liệu và nguồn vẫn dành cho Admin theo [hợp đồng API](API_REFERENCE.md).

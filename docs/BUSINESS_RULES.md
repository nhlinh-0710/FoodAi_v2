# Quy tắc nghiệp vụ

## Khối lượng và năng lượng

Món phải được công bố, biến thể đang dùng và thuộc đúng món. Tên tự nhập chỉ hợp lệ với lựa chọn Khác, tối đa 120 ký tự. Chọn một trong hai cách xác định gram. Nếu dùng khẩu phần, nhân gram mẫu với số phần dương không quá 20 và làm tròn hai chữ số. Gram tiêu thụ phải dương và không quá 5000. Giá trị 0 của một chất vẫn là giá trị biết. Dữ liệu thiếu dùng null.

`CatalogSelectionResolver.scale` lấy giá trị theo 100 g nhân số gram rồi chia 100 với BigDecimal, scale 6, sau đó làm tròn HALF_UP đến hai chữ số. Năng lượng dùng kcal, protein, carbohydrate và lipid dùng g. Với mẫu QA 276 kcal/100 g, 100 g cho 276,00 kcal. 123,45 g cho 340,72 kcal. Không lấy khẩu phần gợi ý bằng ảnh làm khối lượng thật.

Snapshot phiên bản 2 lưu tên và định danh món, biến thể, lựa chọn khẩu phần, gram, cơ sở tính, chất lượng và nguồn khi có. Sửa gram trên cùng mục dùng lại cơ sở đóng băng. Khi chủ động đổi lựa chọn, kiểm tra lại danh mục hợp lệ. Không tự sửa món cũ khi Admin thay số liệu.

## Ngày dinh dưỡng

Ngày mặc định lấy từ múi giờ người dùng, mặc định Việt Nam. Lưu thời điểm UTC và ngày địa phương của bữa. Khoảng hiệu lực mục tiêu gồm ngày bắt đầu, không gồm ngày kết thúc. Thay mục tiêu cùng ngày cập nhật hàng của ngày đó. Phân biệt effectiveDate và todayDate. Hệ thống không cộng ngược mục tiêu mới vào ngày chưa có mục tiêu.

| Trạng thái | Nội dung |
|---|---|
| EMPTY | Chưa ghi món |
| COMPLETE | Tính được tất cả các mục. Dữ liệu vẫn có thể là ước tính |
| PARTIAL | Chỉ cộng phần có dữ liệu và cảnh báo số mục thiếu |
| UNKNOWN | Có món nhưng chưa tính được tổng đáng tin cậy |

Ngày PARTIAL không đủ để kết luận người dùng còn bao nhiêu năng lượng có thể ăn an toàn. Thiếu mục tiêu và vượt mục tiêu cần được đọc riêng.

## Mục tiêu tham khảo

Dùng Mifflin–St Jeor, `10 × kg + 6,25 × cm − 5 × tuổi + hằng số`. Hằng số nam 5, nữ −161. Nhân hệ số hoạt động 1,2 / 1,375 / 1,55 / 1,725 / 1,9 theo thứ tự tăng. Mức giảm 500 kcal/ngày với sàn 1200 cho LOSE, giữ nguyên hoặc tăng 300 là chính sách của phần mềm. Tỷ lệ năng lượng đạm, bột đường, béo lần lượt 30%, 45%, 25%, chia 4, 4, 9 để đổi sang gram. Các hệ số và sàn này không phải chỉ định cá nhân hay kết luận lâm sàng.

Không lưu mục tiêu tự động khi thiếu xác nhận, tuổi ngoài 18–59, thiếu dữ liệu cần thiết hoặc muốn giảm cân khi BMI dưới 18,5. Thai kỳ, cho con bú và tình trạng đặc biệt dựa vào tự khai. Chưa xác minh y khoa độc lập hoặc giám sát liên tục sau các thay đổi hồ sơ. Cần hỏi chuyên gia khi có bệnh nền hay nhu cầu riêng. Tham khảo [công trình Mifflin và cộng sự, 1990](https://pubmed.ncbi.nlm.nih.gov/2305711/) về ước tính tiêu hao lúc nghỉ và [NIDDK Body Weight Planner](https://www.niddk.nih.gov/bwp) về đối tượng áp dụng. Các nguồn trên không xác nhận toàn bộ chính sách sản phẩm.

## Gợi ý và bếp

Lọc ứng viên theo dữ liệu có sẵn, dị ứng, chế độ ăn và khả năng chọn khẩu phần trước xếp hạng. Điểm Eat-Out gồm năng lượng tối đa 52, macro 22, loại bữa 13, sở thích 6, chất lượng 7. Ngân sách và khoảng giá được xử lý riêng. Đây là quy tắc có thể giải thích. Thành phần thiếu có thể khiến rủi ro chưa được nhận biết. Discovery và Gacha loại ứng viên thiếu độ phủ thành phần khi khai báo dị ứng. Không đưa ra bảo đảm an toàn thực phẩm.

Trong bếp, nhân công thức với số người chia cho số suất gốc. Tồn kho so theo khóa và đúng đơn vị. Phần mua là lượng thiếu sau khi trừ phần dùng được, không âm. Phân biệt chi phí toàn bộ nguyên liệu dùng với chi phí phần còn phải mua. Khoảng VND tham khảo không phải hóa đơn tại cửa hàng. Giá chưa biết phải hiển thị cảnh báo. Thay đổi checklist của kế hoạch cũ bị từ chối khi revision sai.

# Vườn trước hiên

Tên tạm cho game web 3D trong PlayPlay. Các con số dưới đây là giả thuyết để chơi thử. Mốc hoa hồng nở sau 30 phút lấy từ ý tưởng ban đầu.

## Hướng đã chốt

- Cozy low-poly 3D, màu pastel, hình khối rõ, bóng nhẹ. Click hoặc chạm trực tiếp từng ô, không cần nhân vật di chuyển.
- 80% làm vườn, 20% chiến đấu. Mọi giống cây đều có đường mở khóa qua làm vườn hoặc giao thương. Không ép chơi PvP để tiến bộ.
- Vị trí trồng quyết định thế phòng thủ. Giữ sân đẹp và dễ thao tác kể cả khi chưa mở đấu.
- Chơi trực tiếp trên PlayPlay, ưu tiên tải nhanh, ít tốn bộ nhớ và hoạt động tốt trên web di động.

## Bối cảnh · Khu phố yên tĩnh

Chọn Neighborhood. Từ sân nhà có thể thấy dấu hiệu của vài hộ xung quanh. Giữ khoảng thoáng giữa các nhà và tránh cảm giác phố đông.

Gợi ý bố cục cho 0.1.1 khi nhìn chéo từ phía đường vào nhà:

- Phía trước là một đoạn đường nhỏ chạy ngang mép dưới khung hình. Cổng và lối đi dẫn mắt vào hai luống cây.
- Bên trái, sau hàng rào thấp, chỉ lộ một góc hiên và cửa sổ nhà bên. Xa hơn bên phải, một mái nhà thấp thoáng sau tán cây. Có thể bỏ mái nhà thứ hai trên màn hình hẹp.
- Dùng một chi tiết như chậu hoa bên cửa sổ để gợi cảm giác có người ở. Giảm độ tương phản của cảnh nền, dành màu nổi nhất cho cây người chơi trồng.
- Nhà bên là cảnh tĩnh, chỉ dựng phần nhìn thấy. Chưa cần NPC, xe chạy hay tải dữ liệu người chơi khác. Kiểm tra cả 18 ô đều nhìn rõ và dễ chạm ở chiều rộng 360 px.

## Trải nghiệm đầu tiên

Mở game thấy ngôi nhà, bậc thềm và hai luống đất, mỗi luống 3 × 3 ô ở một bên lối đi. Mỗi ô chỉ trồng một cây, dùng một hạt. Xem [concept 18 ô](quiet-neighborhood-v2.png). Chạm một ô để xem hạt đang có, thời gian lớn và sản phẩm. Gieo xong thấy mầm ngay. Một bảng nhỏ bên hiên báo lần thu tiếp theo. Chạm cây để xem giờ nở, giờ tàn và hành động khả dụng. Trên điện thoại, bảng chi tiết trượt từ dưới lên.

Người mới nhận 3 hạt cải, 2 hạt hồng và 1 hạt bạc hà. Trong lúc chờ hồng, người chơi học cách nhổ cải, bán và gieo lại. Sau này, khi cả sân đã kín, họ có thể thăm vườn bạn hoặc thử đội hình. Không bắt buộc tưới theo giờ.

| Cây | Lần thu đầu | Khoảng sống sau khi trưởng thành | Lựa chọn của người chơi |
|---|---:|---:|---|
| Cải củ | 60 giây | 24 giờ | Nhổ lấy củ, trả ô ngay |
| Hồng | 30 phút | 3 ngày | Giữ hoa trang trí hoặc cắt một bó, kết thúc vụ |
| Bạc hà | 10 phút | 48 giờ | Hái lá mỗi 4 giờ, giữ gốc |

### Vòng đời theo giống

Tách kết quả khi chết khỏi khả năng chăm sóc. Mỗi giống có một kết quả cuối đời và có thể cho phép chăm sóc. Các ví dụ dưới đây là đề xuất để thử.

| Quy tắc | Ví dụ | Khi áp dụng |
|---|---|---|
| C1 · Chết hoàn toàn | Cải củ | Quá hạn tự trả ô trống, mất cả củ |
| C2 · Héo | Hồng | Giữ cây khô trên ô, dọn một lần nhận cánh khô |
| C3 · Chăm sóc | Hồng, bạc hà | Tưới khi trưởng thành và còn sống, thử cộng 12 giờ mỗi lần, tối đa 2 lần mỗi vụ. Hết hạn vẫn áp dụng C1 hoặc C2 |
| C4 · Lâu năm | Thông cảnh | Không có hạn chết tự nhiên, người chơi chủ động bứng cây |

Hiển thị hạn sống và hậu quả ngay khi chọn hạt. Cây lâu năm có thời điểm tàn bằng null. Xử lý hết hạn trước khi tưới, thu hoặc lập đội. Tưới không đổi thời điểm thu tiếp. Không tích lũy nhiều lượt hái khi vắng mặt. Nếu hết cả tiền lẫn hạt và không còn gì để thu hay bán, tặng một hạt cải khóa giao dịch để bắt đầu lại.

## Thứ tự phát triển

| Bản | Phạm vi | Điều kiện để đi tiếp |
|---|---|---|
| 0.1 · Sân nhà | Camera 3D nhìn chéo cố định, 18 ô, cải và hồng, kho, nút bán củ, lưu cục bộ, model đơn giản | Người mới tự thu củ đầu trong 2 phút. Tải lại trang giữa vụ và sau 30 phút thấy đúng trạng thái. Chạm đúng ô trên màn hình hẹp |
| 0.2 · Kinh tế cá nhân | Bạc hà, thông cảnh, tiệm NPC, phân bón, chăm sóc và đủ bốn quy tắc vòng đời, thay model Blender | Chơi đủ 3 chu kỳ mua và bán, có cách phục hồi khi trắng tay. Kiểm tra cân bằng sau một đêm và 3 ngày vắng mặt |
| 0.3 · Vườn online | Tài khoản PlayPlay, máy chủ xử lý hành động, thăm vườn chỉ đọc | Hai thiết bị cùng thu một cây chỉ nhận một phần. Đổi giờ máy không làm cây lớn nhanh |
| 0.4 · Hội chợ | Đăng bán giá cố định, hủy, hết hạn, lịch sử. Đổi vật lấy vật triển khai sau | Hai người mua cùng lúc chỉ một người thành công. Hủy hoặc hết hạn hoàn vật đúng một lần |
| 0.5 · Đấu hàng xóm | Thử với đội máy trước, sau đó PvP tự nguyện khi chủ vườn offline | Xem lại được lý do thắng thua. Không thể nhận thưởng hai lần hoặc liên tục nhắm một nhà |

Sau 0.1 hỏi người chơi họ muốn giữ bông hồng đầu tiên hay cắt ngay. Nếu không ai muốn giữ, thử thêm điểm sắc đẹp hoặc album vườn trước khi tăng giá bán. 

## Kinh tế và hội chợ

- Dùng một loại xu. Thử giá hạt cải 2 xu, bán củ 3 xu. Theo dõi cả lời mỗi ô mỗi giờ và số lần phải quay lại. Cân nhắc giới hạn lượng NPC mua giá tốt nếu cải ngắn ngày lấn át cây lâu năm.
- Tách loài, giống và vật phẩm. Hồng có thể có giống phổ thông, hiếm và cực hiếm. Ưu tiên khác biệt màu, dáng và kỹ năng tình huống. Mỗi vật phẩm có mã ổn định, loại, độ hiếm và quyền giao dịch. Một lần bón mỗi vụ, thử giảm 20% thời gian còn lại đến lần trưởng thành đầu.
- Đăng bán chuyển hàng từ kho sang ký gửi. Mua kiểm tra trạng thái, số dư và quyền sở hữu trong cùng giao dịch với chuyển xu, giao hàng và đóng tin. Phí thử nghiệm 5% làm tròn xuống. Trao đổi trực tiếp sau này cần hai bên xác nhận lại mỗi khi đề nghị thay đổi.

## Đấu khi hàng xóm offline

Dùng chính 18 ô của mỗi vườn. Đề xuất mỗi cột là một đường tiến công, tổng cộng sáu đường, mỗi đường có ba vị trí từ cổng đến hiên. Khi xem trước trận, tô sáng đường đi và tầm kỹ năng trên sân. Chỉ cây trưởng thành còn sống tham gia. Ô trống, mầm và cây héo không cản đường.

- Cây hàng trước chịu đòn đầu tiên trên cùng cột. Cải che cây phía sau, hồng phản sát thương, bạc hà hồi phục đồng minh cùng cột. Thử đặt cải trước hồng rồi đổi vị trí và so sánh sát thương hồng nhận.
- Mỗi vòng hai bên hành động đồng thời. Khi cột đối diện trống, cây đánh vào cổng. Cổng hết máu trước thì thua. Sau 8 vòng so máu cổng, bằng nhau thì hòa. Trận mô phỏng không tác động tuổi thọ hoặc sản lượng thật.
- Chỉ đấu khi cả hai chủ vườn bật PvP và mỗi sân có ít nhất một cây đủ điều kiện. Cho xem trước phòng thủ và tắt PvP khi thu hoạch. Không cần lưu đội riêng.
- Máy chủ chụp bố trí và trạng thái hai sân lúc bắt đầu, lưu phiên bản luật, mô phỏng rồi ghi kết quả một lần. Cây tàn hoặc bị thu sau thời điểm đó chỉ ảnh hưởng trận sau. Kiểm thử khi chủ nhà offline, khi cả hai cổng cùng vỡ và khi cây tàn đúng lúc bắt đầu.
| Kết quả | Người thách đấu | Người phòng thủ |
|---|---|---|
| Tấn công thắng | +8 điểm mùa | −3 điểm mùa |
| Phòng thủ thắng | −3 điểm mùa | +8 điểm mùa |
| Hòa | 0 | 0 |

Điểm tối thiểu 0. Thử tối đa 3 trận tính điểm mỗi ngày cho mỗi vai trò, cùng một cặp chỉ tính một lần mỗi ngày theo UTC. Ghép theo hạng, đấu bạn bè không tính điểm. Không mất cây, xu hoặc vật phẩm. Theo dõi tỷ lệ bỏ phòng thủ và tỷ lệ thắng theo giống trước khi thêm thưởng có giá trị.

## Cấu trúc đề xuất

Giữ một ứng dụng web với ES modules và Three.js. Tách luật khỏi phần hiển thị để kiểm thử bằng Node và dùng lại trên máy chủ. Chỉ tạo các thư mục khi có tính năng tương ứng.

| Đường dẫn dự kiến | Trách nhiệm |
|---|---|
| garden.html, src/app/ | Khởi động, giao diện, điều phối thao tác |
| src/domain/ | Hàm tính trạng thái cây, thu hoạch, kho, sau này có đấu và chợ |
| src/content/ | Danh mục cây, vật phẩm, thông số theo phiên bản và ánh xạ model |
| src/scene/, assets/ | Camera, ánh sáng, chọn ô, model GLB và hiệu ứng |
| src/storage/ | Lưu cục bộ có phiên bản, sau này thêm kết nối máy chủ |
| server/, tests/ | Xác thực hành động, giao dịch và kiểm thử luật |

Mỗi ô giữ mã ô và cây nếu có. Mỗi cây có mã riêng, mã giống, phiên bản thông số, thời điểm gieo, trưởng thành, thu tiếp, tàn và cờ đã bón. Dùng thời gian UTC mili giây. Tính trạng thái khi mở vườn hoặc thao tác, chỉ hẹn cập nhật giao diện ở mốc kế tiếp. Không chạy tác vụ nền cho từng cây.

Ví dụ hồng gieo 09:00, có nụ 09:15, nở đúng 09:30 và tàn đúng 09:30 ba ngày sau. Kiểm thử ngay trước, đúng và sau từng mốc bằng đồng hồ giả. Khi thu bạc hà, lần thu tiếp tính từ lúc hái. Nếu đã đến giờ tàn thì ưu tiên trạng thái tàn.

PlayPlay đã có Firebase Auth và Firestore. Trước 0.3 kiểm tra cách chia sẻ phiên đăng nhập, quyền truy cập và chi phí triển khai hàm máy chủ. Dữ liệu thử cục bộ tách khỏi kinh tế online. Báo rõ điều này trước khi người chơi thử. Máy chủ lấy danh tính từ phiên, kiểm tra mã yêu cầu để xử lý gửi lại, xác nhận phiên bản ô và ghi kho cùng thay đổi cây trong một giao dịch. Tách dữ liệu vườn công khai khỏi ví và kho riêng. Phân trang chợ, chỉ đồng bộ vườn đang mở. Đo lượt đọc, chi phí và độ trễ trước khi mở rộng.

## Ngân sách hiệu năng cho PlayPlay

Mục tiêu thử nghiệm cho 0.1, chưa đo thực tế.

- Dùng liên kết từ index.html tới 06 - Garden/garden.html theo cách hub mở Chess War. Trang chủ chỉ tải ảnh bìa nhỏ, không tải Three.js, GLB hay mã game. Không cần đăng nhập để thử vườn.
- Nhắm tối đa 2 MB truyền qua mạng khi mở sân lần đầu, gồm cả thư viện. Hiện sân có thể thao tác trong 3 giây với mạng 10 Mbps, độ trễ 100 ms và cache trống. Tải model theo nhu cầu. Chưa tải chợ hoặc battle khi vào vườn.
- Dùng camera trực giao, màu đỉnh, bóng giả dưới gốc, gộp vật thể tĩnh và dùng chung hình học. Tránh hậu kỳ. Thử giới hạn tỷ lệ điểm ảnh ở 1,5 và giảm về 1 nếu máy yếu.
- Vẽ lại khi có thay đổi. Nếu bật gió, giới hạn 30 FPS, ngừng khi tab ẩn. Khi quay lại tính lại cây theo giờ thực. Không ghi dữ liệu mỗi khung hình.
- Trước khi lên hub, đo dung lượng tải và thời gian thao tác lần đầu, kiểm tra màn hình rộng 360 px, sân đầy 18 cây và 20 lần trồng rồi dọn. Ghi thiết bị, FPS khi chuyển động, số lệnh vẽ và bộ nhớ sau mỗi lượt. Kiểm tra trang chủ không phát sinh yêu cầu tải tài nguyên game.

## Blender cho bản đầu

Chỉ cần thử một cây hồng trước. Quy ước 1 đơn vị bằng 1 mét, ô rộng 1 mét, tán gọn trong 0,8 mét. Đặt gốc model ở tâm mặt đất, áp dụng rotation và scale trước khi xuất GLB. Dùng cùng gốc cho mọi giai đoạn để đổi model không bị nhảy.

- Xuất trước rose_bloom.glb để kiểm tra kích thước, màu và bóng trên điện thoại. Sau đó thêm rose_sprout.glb, rose_bud.glb và rose_wilt.glb.
- Thử dưới 3.000 tam giác mỗi cây, dùng chung vật liệu khi có thể. Tái sử dụng model giữa các ô. Kiểm tra cả sân đầy hoa ở góc camera thật, mục tiêu ít nhất 30 FPS trên thiết bị thử.
- Giữ file .blend gốc ngoài thư mục web phát hành. Khi thiếu model, dùng hình khối thay thế để vẫn chơi được.

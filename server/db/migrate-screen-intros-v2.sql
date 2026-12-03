-- server/db/migrate-screen-intros-v2.sql
-- Nâng cấp kho câu dẫn screen_intro (284 câu) sang chuẩn giọng SGK tiểu học STD-STORY-VOICE v2.0.
-- Idempotent & an toàn dữ liệu: chỉ cập nhật dòng status = draft AND updated_by IS NULL; giữ nguyên câu Admin đã duyệt/sửa.
-- Tương thích MySQL 5.5 / 5.6+ & 8.0 (RK-005).

-- 1. Seed bổ sung các mã chưa có trong DB
INSERT IGNORE INTO screen_intro (id, screen_code, region, text_vi, audio_url, status, updated_at) VALUES
  ('DN-OPEN-BD-01', 'OPEN', 'BD', 'Sương sớm phủ mờ bến gỗ ven sông. Bạn hãy cùng {ong_tu} mở đường cho chuyến đò sáng nay.', NULL, 'draft', NOW()),
  ('DN-OPEN-BD-02', 'OPEN', 'BD', 'Mặt nước đầu bến lặng tờ dưới làn sương trắng. Bạn hãy hoàn thành bài học để đò rời bến.', NULL, 'draft', NOW()),
  ('DN-OPEN-BD-03', 'OPEN', 'BD', 'Hành khách đã đứng chờ bên bến sông sang cù lao. Bạn hãy bắt đầu bài học thật chăm chỉ.', NULL, 'draft', NOW()),
  ('DN-OPEN-BD-04', 'OPEN', 'BD', 'Tiếng mái chèo khua nhẹ bên Bến Đò buổi sớm. Bạn hãy vượt qua từng màn học hôm nay.', NULL, 'draft', NOW()),
  ('DN-OPEN-TG-01', 'OPEN', 'TG', 'Gió sớm thổi qua cánh đồng dưới chân Tháp Gió. Bạn hãy cùng Mimi và Owlbert bước vào bài học.', NULL, 'draft', NOW()),
  ('DN-OPEN-TG-02', 'OPEN', 'TG', 'Những cánh quạt lớn đang chờ làn gió trong lành. Bạn hãy hoàn thành bài học để xua màn sương.', NULL, 'draft', NOW()),
  ('DN-OPEN-TG-03', 'OPEN', 'TG', 'Storm bay một vòng quanh đỉnh Tháp Gió báo tin sương về. Bạn hãy bắt đầu hành trình học tập.', NULL, 'draft', NOW()),
  ('DN-OPEN-TG-04', 'OPEN', 'TG', 'Dưới chân Tháp Gió, các bạn nhỏ đã tập trung đông đủ. Bạn hãy chinh phục trọn vẹn các màn học.', NULL, 'draft', NOW()),
  ('DN-OPEN-VS-01', 'OPEN', 'VS', 'Buổi sáng trên cù lao, sương mỏng còn vương quanh Vườn Sữa. Bạn hãy bước vào bài học hôm nay.', NULL, 'draft', NOW()),
  ('DN-OPEN-VS-02', 'OPEN', 'VS', 'Đàn gà con ríu rít kiếm ăn bên lối nhỏ đầu vườn. Bạn hãy hoàn thành các phần của bài học.', NULL, 'draft', NOW()),
  ('DN-OPEN-VS-03', 'OPEN', 'VS', 'Rặng trúc xanh cạnh Vườn Sữa đứng yên trong nắng mai. Bạn hãy bình tĩnh vượt qua từng thử thách.', NULL, 'draft', NOW()),
  ('DN-OPEN-VS-04', 'OPEN', 'VS', 'Bamboo đã mở sẵn cổng gỗ đón các bạn học sinh. Bạn hãy bắt đầu bài học mới thật tự tin.', NULL, 'draft', NOW()),
  ('DN-T01-BD-01', 'T-01', 'BD', 'Trên bến gỗ đầu sông, bảng từ vựng mới đã treo ngay ngắn. Bạn hãy làm quen với từng từ.', NULL, 'draft', NOW()),
  ('DN-T01-BD-02', 'T-01', 'BD', '{ong_tu} đặt cuốn sổ từ vựng lên mặt bàn tre bên bến. Bạn hãy học kỹ nghĩa và cách đọc.', NULL, 'draft', NOW()),
  ('DN-T01-BD-03', 'T-01', 'BD', 'Sương sớm trên sông đang tan dần theo nắng mai. Bạn hãy học thuộc những từ mới đầu tiên.', NULL, 'draft', NOW()),
  ('DN-T01-BD-04', 'T-01', 'BD', 'Trước khi chiếc đò nhổ neo sang sông, lớp học nhỏ bắt đầu. Bạn hãy làm quen bộ từ hôm nay.', NULL, 'draft', NOW()),
  ('DN-T01-TG-01', 'T-01', 'TG', 'Dưới chân Tháp Gió, bảng từ vựng đặt ngay đầu lối đá. Bạn hãy làm quen với từng từ mới.', NULL, 'draft', NOW()),
  ('DN-T01-TG-02', 'T-01', 'TG', 'Owlbert mở trang sách đầu tiên dưới mái hiên tháp gió. Bạn hãy học cách đọc và nghĩa của từ.', NULL, 'draft', NOW()),
  ('DN-T01-TG-03', 'T-01', 'TG', 'Làn gió mát trên cánh đồng giúp buổi học thêm tỉnh táo. Bạn hãy học kỹ các từ vựng mới.', NULL, 'draft', NOW()),
  ('DN-T01-TG-04', 'T-01', 'TG', 'Mimi xếp ngay ngắn các tấm thẻ từ vựng trên mặt bàn. Bạn hãy làm quen lần lượt từng từ.', NULL, 'draft', NOW()),
  ('DN-T01-VS-01', 'T-01', 'VS', 'Giữa Vườn Sữa xanh mát, giờ học từ vựng buổi sáng đã bắt đầu. Bạn hãy làm quen với từng từ.', NULL, 'draft', NOW()),
  ('DN-T01-VS-02', 'T-01', 'VS', 'Bamboo treo bảng từ mới bên hàng hiên cạnh rừng trúc. Bạn hãy học cách phát âm của từng từ.', NULL, 'draft', NOW()),
  ('DN-T01-VS-03', 'T-01', 'VS', 'Nắng sớm chiếu sáng trang vở mới mở trên chiếc bàn gỗ. Bạn hãy học kỹ nghĩa từng từ vựng.', NULL, 'draft', NOW()),
  ('DN-T01-VS-04', 'T-01', 'VS', '{lan} chuẩn bị sẵn bộ từ mới của bài học hôm nay. Bạn hãy cùng {lan} làm quen từng từ.', NULL, 'draft', NOW()),
  ('DN-T02-BD-01', 'T-02', 'BD', 'Gió sông thổi nhẹ qua xấp thẻ đặt trên mũi đò. Bạn hãy lật thẻ và học kỹ từng từ.', NULL, 'draft', NOW()),
  ('DN-T02-BD-02', 'T-02', 'BD', '{ong_tu} xếp gọn các tấm thẻ từ vựng bên khung cửa sổ đò. Bạn hãy làm quen lại nghĩa của từ.', NULL, 'draft', NOW()),
  ('DN-T02-BD-03', 'T-02', 'BD', 'Mặt nước sông buổi sáng lấp lánh ánh nắng vàng dịu. Bạn hãy đoán nghĩa rồi học chắc từng thẻ.', NULL, 'draft', NOW()),
  ('DN-T02-BD-04', 'T-02', 'BD', 'Trong lúc đợi khách lên đò, {minh} mở xấp thẻ ôn tập. Bạn hãy cùng {minh} học từng thẻ từ.', NULL, 'draft', NOW()),
  ('DN-T02-TG-01', 'T-02', 'TG', 'Cánh quạt Tháp Gió quay đều trên nền trời buổi sáng. Bạn hãy lật thẻ và học lại từng từ.', NULL, 'draft', NOW()),
  ('DN-T02-TG-02', 'T-02', 'TG', 'Mimi đặt xấp thẻ hai mặt lên chiếc ghế đá chân tháp. Bạn hãy làm quen nghĩa sau mỗi tấm thẻ.', NULL, 'draft', NOW()),
  ('DN-T02-TG-03', 'T-02', 'TG', 'Owlbert cất nghĩa tiếng Việt ở mặt sau của từng thẻ giấy. Bạn hãy lật xem và học thật kỹ.', NULL, 'draft', NOW()),
  ('DN-T02-TG-04', 'T-02', 'TG', 'Storm xếp các tấm thẻ ngay ngắn trên thảm cỏ xanh. Bạn hãy học thuộc từng từ qua mỗi lượt lật.', NULL, 'draft', NOW()),
  ('DN-T02-VS-01', 'T-02', 'VS', 'Dưới bóng trúc mát rượi ở Vườn Sữa có sẵn xấp thẻ từ. Bạn hãy lật thẻ và học từng từ.', NULL, 'draft', NOW()),
  ('DN-T02-VS-02', 'T-02', 'VS', 'Bamboo chuẩn bị bộ thẻ ôn tập đặt trên chiếc bàn mây. Bạn hãy làm quen lại phát âm mỗi từ.', NULL, 'draft', NOW()),
  ('DN-T02-VS-03', 'T-02', 'VS', 'Không gian Vườn Sữa yên tĩnh rất hợp cho giờ ôn từ vựng. Bạn hãy học kỹ nghĩa trên từng thẻ.', NULL, 'draft', NOW()),
  ('DN-T02-VS-04', 'T-02', 'VS', 'Bé {mai} chăm chú lật xem từng tấm thẻ hình trước hiên nhà. Bạn hãy cùng {mai} học hết xấp thẻ.', NULL, 'draft', NOW()),
  ('DN-T04-BD-01', 'T-04', 'BD', 'Chuyến đò ngang trôi chậm rãi giữa đôi bờ sông rộng. Bạn hãy đọc kỹ đoạn văn và trả lời.', NULL, 'draft', NOW()),
  ('DN-T04-BD-02', 'T-04', 'BD', '{ong_tu} đưa cho cả nhóm một mẩu chuyện nhỏ về vùng sông nước. Bạn hãy đọc cẩn thận từng câu.', NULL, 'draft', NOW()),
  ('DN-T04-BD-03', 'T-04', 'BD', 'Tiếng sóng vỗ nhẹ vào mạn thuyền gỗ tạo nhịp êm đềm. Bạn hãy đọc đoạn văn để tìm ý đúng.', NULL, 'draft', NOW()),
  ('DN-T04-BD-04', 'T-04', 'BD', 'Trên ghế hành khách có đặt trang bài đọc của ngày hôm nay. Bạn hãy đọc hiểu trọn vẹn bài văn.', NULL, 'draft', NOW()),
  ('DN-T04-TG-01', 'T-04', 'TG', 'Owlbert mang tới một đoạn văn ngắn viết về vùng Tháp Gió. Bạn hãy đọc kỹ từng câu trong bài.', NULL, 'draft', NOW()),
  ('DN-T04-TG-02', 'T-04', 'TG', 'Ngồi nghỉ dưới bóng mát chân tháp, cả nhóm mở trang sách đọc. Bạn hãy đọc và tìm chi tiết đúng.', NULL, 'draft', NOW()),
  ('DN-T04-TG-03', 'T-04', 'TG', 'Mimi đã gạch chân các từ vựng quan trọng trong trang văn bản. Bạn hãy đọc chậm rãi để hiểu bài.', NULL, 'draft', NOW()),
  ('DN-T04-TG-04', 'T-04', 'TG', 'Gió đồng thổi nhẹ qua khung cửa sổ phòng đọc dưới tháp. Bạn hãy đọc hết đoạn văn rồi trả lời.', NULL, 'draft', NOW()),
  ('DN-T04-VS-01', 'T-04', 'VS', 'Bamboo đặt trang bài đọc mới lên bàn gỗ cạnh rừng trúc. Bạn hãy đọc kỹ rồi chọn đáp án đúng.', NULL, 'draft', NOW()),
  ('DN-T04-VS-02', 'T-04', 'VS', 'Buổi trưa ở Vườn Sữa yên ắng chỉ nghe tiếng lá xào xạc. Bạn hãy đọc đoạn văn thật tập trung.', NULL, 'draft', NOW()),
  ('DN-T04-VS-03', 'T-04', 'VS', 'Các từ mới vừa học đều xuất hiện trong câu chuyện ngắn này. Bạn hãy đọc và nắm rõ nội dung.', NULL, 'draft', NOW()),
  ('DN-T04-VS-04', 'T-04', 'VS', '{lan} mở trang sách đọc hiểu dưới giàn hoa trước hiên vườn. Bạn hãy cùng {lan} đọc trọn đoạn văn.', NULL, 'draft', NOW()),
  ('DN-T05-BD-01', 'T-05', 'BD', 'Một vị khách trên Bến Đò vừa cất tiếng hỏi thăm đường. Bạn hãy nghe kỹ và chọn nghĩa đúng.', NULL, 'draft', NOW()),
  ('DN-T05-BD-02', 'T-05', 'BD', 'Mặt sông buổi sớm tĩnh lặng nên tiếng nói vang rất rõ. Bạn hãy nghe câu tiếng Anh rồi chọn nghĩa.', NULL, 'draft', NOW()),
  ('DN-T05-BD-03', 'T-05', 'BD', '{ong_tu} muốn hiểu rõ lời dặn của vị khách đi chuyến đò đầu. Bạn hãy nghe và dịch giúp {ong_tu.title}.', NULL, 'draft', NOW()),
  ('DN-T05-BD-04', 'T-05', 'BD', 'Bên cầu tàu gỗ, buổi luyện nghe đầu ngày vừa bắt đầu. Bạn hãy nghe thật rõ từng câu mẫu.', NULL, 'draft', NOW()),
  ('DN-T05-TG-01', 'T-05', 'TG', 'Làn gió trên đồi cao mang theo câu nói từ chân tháp. Bạn hãy nghe kỹ rồi chọn nghĩa đúng.', NULL, 'draft', NOW()),
  ('DN-T05-TG-02', 'T-05', 'TG', 'Mimi đọc từng câu tiếng Anh mẫu giữa sân gạch Tháp Gió. Bạn hãy nghe và tìm câu nghĩa khớp.', NULL, 'draft', NOW()),
  ('DN-T05-TG-03', 'T-05', 'TG', 'Owlbert nhắc cả lớp chú ý từng từ khoá trong câu nói. Bạn hãy nghe cẩn thận trước khi chọn.', NULL, 'draft', NOW()),
  ('DN-T05-TG-04', 'T-05', 'TG', 'Không gian thoáng đãng quanh Tháp Gió giúp âm thanh vang rất trong. Bạn hãy nghe rõ từng câu một.', NULL, 'draft', NOW()),
  ('DN-T05-VS-01', 'T-05', 'VS', 'Giữa Vườn Sữa yên tĩnh, tiếng đọc mẫu vang lên rất rõ ràng. Bạn hãy nghe câu và chọn nghĩa đúng.', NULL, 'draft', NOW()),
  ('DN-T05-VS-02', 'T-05', 'VS', 'Bamboo phát từng câu tiếng Anh bên hiên nhà gỗ thoáng mát. Bạn hãy nghe kỹ để hiểu đúng ý.', NULL, 'draft', NOW()),
  ('DN-T05-VS-03', 'T-05', 'VS', '{minh} đang luyện nghe lại các mẫu câu giao tiếp trong bài. Bạn hãy cùng {minh} nghe và chọn đáp án.', NULL, 'draft', NOW()),
  ('DN-T05-VS-04', 'T-05', 'VS', 'Tiếng chim buổi sớm tạm lắng bên hàng rào trúc đầu vườn. Bạn hãy nghe rõ câu mẫu rồi trả lời.', NULL, 'draft', NOW()),
  ('DN-T06-BD-01', 'T-06', 'BD', 'Trên bến đò buổi sớm, không khí trong lành dễ luyện giọng đọc. Bạn hãy nghe mẫu rồi nói lại.', NULL, 'draft', NOW()),
  ('DN-T06-BD-02', 'T-06', 'BD', '{ong_tu} mỉm cười khích lệ các bạn nhỏ mạnh dạn cất tiếng chào. Bạn hãy nói rõ từng câu tiếng Anh.', NULL, 'draft', NOW()),
  ('DN-T06-BD-03', 'T-06', 'BD', 'Chiếc đò gỗ lướt nhẹ hướng về phía bờ cù lao xanh mát. Bạn hãy nói lại câu mẫu cho trôi chảy.', NULL, 'draft', NOW()),
  ('DN-T06-BD-04', 'T-06', 'BD', '{tom} đứng bên bến sông hướng dẫn cách phát âm tròn vành rõ chữ. Bạn hãy nói theo mẫu của {tom.title}.', NULL, 'draft', NOW()),
  ('DN-T06-TG-01', 'T-06', 'TG', 'Đứng trước làn gió mát dưới chân tháp, giọng đọc vang hơn hẳn. Bạn hãy nói rõ ràng từng câu.', NULL, 'draft', NOW()),
  ('DN-T06-TG-02', 'T-06', 'TG', 'Mimi lắng nghe từng nhịp phát âm của các bạn trong nhóm học. Bạn hãy nghe mẫu rồi nói lại.', NULL, 'draft', NOW()),
  ('DN-T06-TG-03', 'T-06', 'TG', 'Owlbert gật đầu khi nghe câu tiếng Anh đọc đúng trọng âm. Bạn hãy nói trọn vẹn câu trên màn hình.', NULL, 'draft', NOW()),
  ('DN-T06-TG-04', 'T-06', 'TG', 'Storm bay thấp bên hành lang tháp để cổ vũ giờ luyện nói. Bạn hãy nói to và rõ từng từ.', NULL, 'draft', NOW()),
  ('DN-T06-VS-01', 'T-06', 'VS', 'Trong khoảng sân gạch Vườn Sữa, buổi luyện nói đang diễn ra. Bạn hãy nghe mẫu rồi nói theo.', NULL, 'draft', NOW()),
  ('DN-T06-VS-02', 'T-06', 'VS', 'Bamboo đứng bên khóm trúc xanh chăm chú nghe bạn phát âm. Bạn hãy nói rõ từng câu tiếng Anh.', NULL, 'draft', NOW()),
  ('DN-T06-VS-03', 'T-06', 'VS', '{lan} vừa đọc mẫu xong một câu giao tiếp ngắn gọn lễ phép. Bạn hãy nói lại câu đó thật chuẩn.', NULL, 'draft', NOW()),
  ('DN-T06-VS-04', 'T-06', 'VS', 'Nắng mai ấm áp trải đều khắp lối đi nhỏ trong vườn cây. Bạn hãy bình tĩnh nói trọn câu mẫu.', NULL, 'draft', NOW()),
  ('DN-T07-BD-01', 'T-07', 'BD', 'Chiếc đò đã tới gần bờ bên kia của dòng sông lớn. Bạn hãy hoàn thành bài kiểm tra cuối ải.', NULL, 'draft', NOW()),
  ('DN-T07-BD-02', 'T-07', 'BD', '{ong_tu} nhìn sang cù lao đang dần hiện rõ sau làn sương mỏng. Bạn hãy trả lời đúng các câu hỏi.', NULL, 'draft', NOW()),
  ('DN-T07-BD-03', 'T-07', 'BD', 'Những kiến thức vừa học trên đò sẽ dùng trong phần tổng hợp này. Bạn hãy suy nghĩ kỹ từng câu.', NULL, 'draft', NOW()),
  ('DN-T07-BD-04', 'T-07', 'BD', 'Bến cập đò phía trước chỉ còn cách một quãng nước ngắn. Bạn hãy vượt qua thử thách cuối bài.', NULL, 'draft', NOW()),
  ('DN-T07-TG-01', 'T-07', 'TG', 'Cả nhóm đã leo tới tầng cao nhất của ngọn Tháp Gió. Bạn hãy trả lời bộ câu hỏi tổng hợp.', NULL, 'draft', NOW()),
  ('DN-T07-TG-02', 'T-07', 'TG', 'Owlbert mở cuốn sổ tổng kết đặt trên chiếc bục gỗ giữa tháp. Bạn hãy chọn đáp án thật chính xác.', NULL, 'draft', NOW()),
  ('DN-T07-TG-03', 'T-07', 'TG', 'Mimi nhìn ra cánh đồng quạt gió đang dần sáng bừng trong nắng. Bạn hãy hoàn thành phần thi cuối bài.', NULL, 'draft', NOW()),
  ('DN-T07-TG-04', 'T-07', 'TG', 'Màn sương quanh đỉnh tháp chỉ còn lại một lớp mỏng cuối cùng. Bạn hãy giải trọn các câu đố này.', NULL, 'draft', NOW()),
  ('DN-T07-VS-01', 'T-07', 'VS', 'Buổi học tại Vườn Sữa đã đi tới phần tổng kết kiến thức. Bạn hãy trả lời cẩn thận từng câu hỏi.', NULL, 'draft', NOW()),
  ('DN-T07-VS-02', 'T-07', 'VS', 'Bamboo mở cánh cổng tre dẫn sang khu vườn sáng đầy nắng. Bạn hãy hoàn thành thử thách cuối ải.', NULL, 'draft', NOW()),
  ('DN-T07-VS-03', 'T-07', 'VS', 'Cả nhóm cùng ôn lại từ vựng và mẫu câu của bài hôm nay. Bạn hãy chọn đúng đáp án mỗi câu.', NULL, 'draft', NOW()),
  ('DN-T07-VS-04', 'T-07', 'VS', 'Làn sương cuối vườn đang tan dần dưới ánh mặt trời buổi sớm. Bạn hãy vượt qua màn tổng hợp này.', NULL, 'draft', NOW()),
  ('DN-T08-BD-01', 'T-08', 'BD', '{ong_tu} muốn ghi lại vài dòng chỉ dẫn rõ ràng trên bảng bến đò. Bạn hãy viết câu tiếng Anh đúng.', NULL, 'draft', NOW()),
  ('DN-T08-BD-02', 'T-08', 'BD', 'Trên mặt bàn gỗ trong khoang đò có sẵn giấy bút tập viết. Bạn hãy ghép câu theo đúng nghĩa.', NULL, 'draft', NOW()),
  ('DN-T08-BD-03', 'T-08', 'BD', '{lan} đang chép lại mẫu câu quan trọng vào cuốn vở ghi bài. Bạn hãy cùng {lan} viết câu hoàn chỉnh.', NULL, 'draft', NOW()),
  ('DN-T08-BD-04', 'T-08', 'BD', 'Sóng nước êm đềm giúp nét chữ viết trên đò vẫn ngay ngắn. Bạn hãy sắp xếp và viết đúng câu.', NULL, 'draft', NOW()),
  ('DN-T08-TG-01', 'T-08', 'TG', 'Dưới mái hiên Tháp Gió, Owlbert hướng dẫn cách đặt câu đúng ngữ pháp. Bạn hãy viết lại từng câu.', NULL, 'draft', NOW()),
  ('DN-T08-TG-02', 'T-08', 'TG', 'Mimi xếp các thẻ từ tiếng Anh ngay ngắn trên mặt bàn đá. Bạn hãy ghép câu đúng thứ tự từ.', NULL, 'draft', NOW()),
  ('DN-T08-TG-03', 'T-08', 'TG', '{khoa} cần hoàn thiện bản ghi chép gửi cho câu lạc bộ cuối tuần. Bạn hãy giúp {khoa.title} viết đúng câu.', NULL, 'draft', NOW()),
  ('DN-T08-TG-04', 'T-08', 'TG', 'Buổi luyện viết tại chân Tháp Gió giúp nhớ lâu cấu trúc mới. Bạn hãy viết trọn vẹn từng câu mẫu.', NULL, 'draft', NOW()),
  ('DN-T08-VS-01', 'T-08', 'VS', 'Bên chiếc bàn tre ở Vườn Sữa, giờ tập viết câu vừa bắt đầu. Bạn hãy ghép câu đúng ngữ pháp.', NULL, 'draft', NOW()),
  ('DN-T08-VS-02', 'T-08', 'VS', 'Bamboo đặt tờ nghĩa tiếng Việt làm gợi ý ngay đầu trang vở. Bạn hãy viết câu tiếng Anh tương ứng.', NULL, 'draft', NOW()),
  ('DN-T08-VS-03', 'T-08', 'VS', '{minh} cẩn thận kiểm tra dấu câu và thứ tự các từ vừa xếp. Bạn hãy cùng {minh} viết lại cho đúng.', NULL, 'draft', NOW()),
  ('DN-T08-VS-04', 'T-08', 'VS', 'Dưới bóng cây râm mát, cả nhóm rèn cách diễn đạt trọn câu. Bạn hãy ghép câu thật mạch lạc.', NULL, 'draft', NOW()),
  ('DN-F01-BD-01', 'F-01', 'BD', 'Những tấm thẻ từ mới đã bày sẵn trên bến gỗ đầu làng. Bạn hãy làm quen với từng thẻ từ.', NULL, 'draft', NOW()),
  ('DN-F01-BD-02', 'F-01', 'BD', '{ong_tu} mở hộp thẻ hình minh hoạ cho các bạn nhỏ cùng xem. Bạn hãy học kỹ phát âm mỗi từ.', NULL, 'draft', NOW()),
  ('DN-F01-BD-03', 'F-01', 'BD', 'Ánh nắng sớm chiếu rõ từng chữ tiếng Anh trên mặt thẻ giấy. Bạn hãy làm quen hết bộ thẻ này.', NULL, 'draft', NOW()),
  ('DN-F01-BD-04', 'F-01', 'BD', 'Trước lúc xuống đò qua sông, cả lớp cùng xem bộ từ mới. Bạn hãy học lần lượt từng tấm thẻ.', NULL, 'draft', NOW()),
  ('DN-F01-TG-01', 'F-01', 'TG', 'Dưới chân Tháp Gió, Mimi mở bộ thẻ từ vựng có kèm hình vẽ. Bạn hãy làm quen với từng từ.', NULL, 'draft', NOW()),
  ('DN-F01-TG-02', 'F-01', 'TG', 'Owlbert đọc chậm rãi từng tấm thẻ để cả nhóm nghe thật rõ. Bạn hãy học nghĩa và âm của từ.', NULL, 'draft', NOW()),
  ('DN-F01-TG-03', 'F-01', 'TG', 'Làn gió nhẹ lướt qua dãy thẻ từ trưng bày bên hiên tháp. Bạn hãy học thuộc từng thẻ từ mới.', NULL, 'draft', NOW()),
  ('DN-F01-TG-04', 'F-01', 'TG', 'Storm mang tới những từ vựng đầu tiên của chặng đường hôm nay. Bạn hãy làm quen kỹ từng thẻ.', NULL, 'draft', NOW()),
  ('DN-F01-VS-01', 'F-01', 'VS', 'Trên thảm cỏ xanh Vườn Sữa, bộ thẻ từ mới đã mở sẵn sàng. Bạn hãy làm quen với từng từ.', NULL, 'draft', NOW()),
  ('DN-F01-VS-02', 'F-01', 'VS', 'Bamboo chỉ vào từng tấm thẻ minh hoạ treo cạnh hàng hiên gỗ. Bạn hãy học cách đọc của mỗi từ.', NULL, 'draft', NOW()),
  ('DN-F01-VS-03', 'F-01', 'VS', 'Bé {mai} chăm chú nghe tiếng phát âm phát ra từ mỗi tấm thẻ. Bạn hãy cùng {mai} học từng từ mới.', NULL, 'draft', NOW()),
  ('DN-F01-VS-04', 'F-01', 'VS', 'Buổi sáng trong lành ở Vườn Sữa bắt đầu bằng trang thẻ từ vựng. Bạn hãy làm quen trọn bộ thẻ.', NULL, 'draft', NOW()),
  ('DN-F03-BD-01', 'F-03', 'BD', 'Từ phía bên kia bến sông vang lại tiếng gọi từ vựng tiếng Anh. Bạn hãy nghe và chọn đúng từ.', NULL, 'draft', NOW()),
  ('DN-F03-BD-02', 'F-03', 'BD', 'Sương mỏng trên mặt sông che khuất hình dáng người đang gọi đò. Bạn hãy nghe âm rồi tìm đúng chữ.', NULL, 'draft', NOW()),
  ('DN-F03-BD-03', 'F-03', 'BD', '{ong_tu} lắng tai phân biệt từng từ tiếng Anh vang qua tiếng sóng. Bạn hãy nghe kỹ và chọn đáp án.', NULL, 'draft', NOW()),
  ('DN-F03-BD-04', 'F-03', 'BD', 'Trên chuyến đò sớm, mỗi từ phát ra đều rõ ràng từng âm tiết. Bạn hãy nghe và chạm đúng từ đó.', NULL, 'draft', NOW()),
  ('DN-F03-TG-01', 'F-03', 'TG', 'Gió từ đỉnh Tháp Gió mang theo âm thanh của từng từ tiếng Anh. Bạn hãy nghe và chọn đúng từ.', NULL, 'draft', NOW()),
  ('DN-F03-TG-02', 'F-03', 'TG', 'Mimi đọc to từng từ vựng từ phía bậc thang đá chân tháp. Bạn hãy nghe kỹ phát âm rồi chọn.', NULL, 'draft', NOW()),
  ('DN-F03-TG-03', 'F-03', 'TG', 'Owlbert phát lại âm mẫu chậm rãi để cả nhóm nghe phân biệt. Bạn hãy nghe rõ và tìm từ khớp.', NULL, 'draft', NOW()),
  ('DN-F03-TG-04', 'F-03', 'TG', 'Giữa cánh đồng gió thoáng đãng, tiếng đọc từ vựng ngân vang rất xa. Bạn hãy nghe và chọn từ đúng.', NULL, 'draft', NOW()),
  ('DN-F03-VS-01', 'F-03', 'VS', 'Từ phía rừng trúc cạnh Vườn Sữa vọng ra tiếng đọc từ mới. Bạn hãy nghe kỹ và chọn đúng từ.', NULL, 'draft', NOW()),
  ('DN-F03-VS-02', 'F-03', 'VS', 'Bamboo đọc lần lượt từng từ tiếng Anh sau hàng rào tre nhỏ. Bạn hãy nghe phát âm rồi chạm chọn.', NULL, 'draft', NOW()),
  ('DN-F03-VS-03', 'F-03', 'VS', '{lan} phát âm mẫu từng từ đã học để đố các bạn trong nhóm. Bạn hãy nghe rõ và tìm đúng chữ.', NULL, 'draft', NOW()),
  ('DN-F03-VS-04', 'F-03', 'VS', 'Không gian Vườn Sữa buổi sớm tĩnh lặng giúp nghe rõ từng âm cuối. Bạn hãy nghe và chọn đáp án.', NULL, 'draft', NOW()),
  ('DN-F06-BD-01', 'F-06', 'BD', 'Giữa dòng sông mờ sương, bóng Flippy hiện ra chắn lối đò ngang. Bạn hãy trả lời đúng để mở lối.', NULL, 'draft', NOW()),
  ('DN-F06-BD-02', 'F-06', 'BD', 'Làn sương xám quanh mũi đò bất ngờ dày lên che khuất bến bờ. Bạn hãy bình tĩnh giải từng câu hỏi.', NULL, 'draft', NOW()),
  ('DN-F06-BD-03', 'F-06', 'BD', '{ong_tu} dừng tay chèo khi thấy bóng lớn đứng lặng trong màn sương. Bạn hãy tiến lên hoá giải màn sương.', NULL, 'draft', NOW()),
  ('DN-F06-BD-04', 'F-06', 'BD', 'Chỉ còn thử thách cuối này là chiếc đò cập bến cù lao sáng sủa. Bạn hãy vận dụng kiến thức đã học.', NULL, 'draft', NOW()),
  ('DN-F06-TG-01', 'F-06', 'TG', 'Trên bậc thềm Tháp Gió, Owlbert cầm bút đỏ đứng giữa làn sương. Bạn hãy trả lời đúng từng câu hỏi.', NULL, 'draft', NOW()),
  ('DN-F06-TG-02', 'F-06', 'TG', 'Cánh quạt trên đỉnh tháp chậm lại vì màn sương dày kéo ngang qua. Bạn hãy bước tới đẩy lùi màn sương.', NULL, 'draft', NOW()),
  ('DN-F06-TG-03', 'F-06', 'TG', 'Mimi chỉ lên tầng tháp cao nơi bóng Boss đang đứng trầm ngâm. Bạn hãy hoàn thành thử thách cuối bài.', NULL, 'draft', NOW()),
  ('DN-F06-TG-04', 'F-06', 'TG', 'Gió quanh tháp bỗng lặng đi trước câu đố lớn cuối chặng đường. Bạn hãy suy nghĩ kỹ để vượt qua.', NULL, 'draft', NOW()),
  ('DN-F06-VS-01', 'F-06', 'VS', 'Từ sâu trong rặng trúc Vườn Sữa, bóng Linh Trúc hiện giữa màn sương. Bạn hãy tiến lại trả lời câu hỏi.', NULL, 'draft', NOW()),
  ('DN-F06-VS-02', 'F-06', 'VS', 'Cả khu vườn bỗng chìm vào yên ắng khi làn sương trắng tràn qua. Bạn hãy bình tĩnh giải toả màn sương.', NULL, 'draft', NOW()),
  ('DN-F06-VS-03', 'F-06', 'VS', 'Bamboo dừng bước trước lối mòn dẫn vào khoảng rừng trúc tĩnh mịch. Bạn hãy vượt qua thử thách cuối cùng.', NULL, 'draft', NOW()),
  ('DN-F06-VS-04', 'F-06', 'VS', 'Ánh nắng ngoài sân đang chờ chiếu rọi qua tán lá trúc rậm rạp. Bạn hãy trả lời chính xác từng câu.', NULL, 'draft', NOW()),
  ('DN-F08-BD-01', 'F-08', 'BD', 'Trên mặt ghế gỗ của bến đò có mười hai tấm thẻ úp sấp. Bạn hãy lật thẻ và đọc ghép đúng cặp.', NULL, 'draft', NOW()),
  ('DN-F08-BD-02', 'F-08', 'BD', '{ong_tu} xếp các cặp từ và nghĩa xen kẽ nhau trên bàn trà. Bạn hãy đọc kỹ từng thẻ lật mở.', NULL, 'draft', NOW()),
  ('DN-F08-BD-03', 'F-08', 'BD', 'Trong lúc đò xuôi dòng nước êm, cả nhóm mở trò ghép thẻ nhớ từ. Bạn hãy đọc và tìm cặp tương ứng.', NULL, 'draft', NOW()),
  ('DN-F08-BD-04', 'F-08', 'BD', '{minh} vừa lật mở một thẻ tiếng Anh bên mạn thuyền thoáng gió. Bạn hãy đọc nghĩa để ghép đúng đôi.', NULL, 'draft', NOW()),
  ('DN-F08-TG-01', 'F-08', 'TG', 'Trên thảm cỏ dưới chân Tháp Gió có đặt mười hai ô thẻ úp. Bạn hãy lật mở và đọc ghép từng cặp.', NULL, 'draft', NOW()),
  ('DN-F08-TG-02', 'F-08', 'TG', 'Mimi xếp gọn bộ thẻ rèn trí nhớ trên phiến đá phẳng đầu sân. Bạn hãy đọc kỹ từ và nghĩa tiếng Việt.', NULL, 'draft', NOW()),
  ('DN-F08-TG-03', 'F-08', 'TG', 'Owlbert khích lệ cả lớp ghi nhớ vị trí từng tấm thẻ vừa mở. Bạn hãy đọc nhẩm để nối đúng sáu cặp.', NULL, 'draft', NOW()),
  ('DN-F08-TG-04', 'F-08', 'TG', 'Làn gió nhẹ khẽ lay các mép thẻ giấy đặt trên bàn học nhóm. Bạn hãy đọc và ghép trọn bộ thẻ.', NULL, 'draft', NOW()),
  ('DN-F08-VS-01', 'F-08', 'VS', 'Giữa bãi cỏ xanh Vườn Sữa, mười hai tấm thẻ đã xếp thành hàng. Bạn hãy lật thẻ và đọc ghép đúng cặp.', NULL, 'draft', NOW()),
  ('DN-F08-VS-02', 'F-08', 'VS', 'Bamboo bày bộ thẻ ghép đôi bên hiên nhà rợp bóng cây mát. Bạn hãy đọc kỹ từng từ khi thẻ mở.', NULL, 'draft', NOW()),
  ('DN-F08-VS-03', 'F-08', 'VS', 'Bé {mai} hào hứng tìm thẻ nghĩa tiếng Việt khớp với từ tiếng Anh. Bạn hãy cùng {mai} đọc và ghép cặp.', NULL, 'draft', NOW()),
  ('DN-F08-VS-04', 'F-08', 'VS', 'Buổi học chiều ở Vườn Sữa thêm sinh động nhờ trò lật thẻ từ. Bạn hãy đọc cẩn thận để nối đúng đôi.', NULL, 'draft', NOW()),
  ('DN-F09-BD-01', 'F-09', 'BD', 'Chiếc đò nhỏ bên bến sông đang chờ xếp đủ các thẻ từ tạo câu. Bạn hãy ghép câu cho đò sang bờ.', NULL, 'draft', NOW()),
  ('DN-F09-BD-02', 'F-09', 'BD', '{ong_tu} nhắc trên bến gỗ có lẫn vài tấm thẻ từ gây nhiễu. Bạn hãy chọn đúng từ để ghép câu.', NULL, 'draft', NOW()),
  ('DN-F09-BD-03', 'F-09', 'BD', 'Mỗi câu tiếng Anh hoàn chỉnh giúp con đò tiến thêm một quãng sông. Bạn hãy ghép câu đúng thứ tự.', NULL, 'draft', NOW()),
  ('DN-F09-BD-04', 'F-09', 'BD', '{lan} đứng trên bến đọc nghĩa tiếng Việt để gợi ý cấu trúc câu. Bạn hãy cùng {lan} ghép câu lên đò.', NULL, 'draft', NOW()),
  ('DN-F09-TG-01', 'F-09', 'TG', 'Bên con kênh nhỏ dẫn qua cánh đồng Tháp Gió có chiếc đò chở chữ. Bạn hãy ghép câu đúng ngữ pháp.', NULL, 'draft', NOW()),
  ('DN-F09-TG-02', 'F-09', 'TG', 'Gió thổi mang thêm hai từ nhiễu lẫn vào hàng thẻ trên bến đá. Bạn hãy chọn lọc và ghép câu đúng.', NULL, 'draft', NOW()),
  ('DN-F09-TG-03', 'F-09', 'TG', 'Owlbert để sẵn bảng công thức ngữ pháp phòng khi cần tra cứu lại. Bạn hãy ghép câu thật chuẩn xác.', NULL, 'draft', NOW()),
  ('DN-F09-TG-04', 'F-09', 'TG', 'Mimi đứng bên bờ kênh đón từng chuyến đò chở câu hoàn chỉnh. Bạn hãy xếp thẻ để ghép câu trọn vẹn.', NULL, 'draft', NOW()),
  ('DN-F09-VS-01', 'F-09', 'VS', 'Bên bến nước cạnh Vườn Sữa, chiếc đò gỗ đã sẵn sàng đón thẻ chữ. Bạn hãy ghép câu theo đúng thứ tự.', NULL, 'draft', NOW()),
  ('DN-F09-VS-02', 'F-09', 'VS', 'Bamboo xếp các thẻ từ tiếng Anh trên cầu ván nhỏ ven bờ suối. Bạn hãy chọn đúng thẻ để ghép câu.', NULL, 'draft', NOW()),
  ('DN-F09-VS-03', 'F-09', 'VS', '{minh} đọc kỹ câu tiếng Việt trước khi chạm chọn từ đầu tiên lên đò. Bạn hãy cùng {minh} ghép câu đúng.', NULL, 'draft', NOW()),
  ('DN-F09-VS-04', 'F-09', 'VS', 'Dòng nước trong vắt bên vườn trúc đưa con đò chữ trôi nhẹ nhàng. Bạn hãy hoàn thành việc ghép câu.', NULL, 'draft', NOW()),
  ('DN-F02-BD-01', 'F-02', 'BD', 'Trên bến gỗ, các chữ cái trên bảng hiệu đã rời nhau. Bạn hãy viết lại đúng từng từ.', NULL, 'draft', NOW()),
  ('DN-F02-BD-02', 'F-02', 'BD', '{ong_tu} chuẩn bị sổ ghi tên hành khách sang sông. Bạn hãy giúp {ong_tu.title} viết đúng chính tả.', NULL, 'draft', NOW()),
  ('DN-F02-BD-03', 'F-02', 'BD', 'Sương sớm làm mờ nét phấn trên cọc bến đò. Bạn hãy chạm chữ cái để viết lại từ.', NULL, 'draft', NOW()),
  ('DN-F02-BD-04', 'F-02', 'BD', 'Trước giờ đò rời bến, thẻ tên hành lý còn thiếu chữ. Bạn hãy viết tiếp cho trọn vẹn.', NULL, 'draft', NOW()),
  ('DN-F02-TG-01', 'F-02', 'TG', 'Gió mạnh dưới chân Tháp Gió làm xáo trộn các thẻ chữ. Bạn hãy viết lại từng từ cho đúng.', NULL, 'draft', NOW()),
  ('DN-F02-TG-02', 'F-02', 'TG', 'Mimi nhặt lại những chữ cái rơi trên thảm cỏ xanh. Bạn hãy ghép chữ để viết đúng từ.', NULL, 'draft', NOW()),
  ('DN-F02-TG-03', 'F-02', 'TG', 'Owlbert đặt xấp thẻ chính tả ngay ngắn trên bàn gỗ. Bạn hãy nghe âm rồi viết lại từ.', NULL, 'draft', NOW()),
  ('DN-F02-TG-04', 'F-02', 'TG', 'Trên cánh đồng gió, bảng chỉ dẫn bị phai mất vài nét. Bạn hãy viết lại các từ còn thiếu.', NULL, 'draft', NOW()),
  ('DN-F02-VS-01', 'F-02', 'VS', 'Trong sân Vườn Sữa, các thẻ chữ gỗ nằm xen kẽ nhau. Bạn hãy sắp chữ để viết đúng từ.', NULL, 'draft', NOW()),
  ('DN-F02-VS-02', 'F-02', 'VS', 'Bamboo bày bộ chữ cái bên hiên nhà mái ngói đỏ. Bạn hãy nghe phát âm rồi viết lại từ.', NULL, 'draft', NOW()),
  ('DN-F02-VS-03', 'F-02', 'VS', 'Bé {mai} đang tập đánh vần những từ tiếng Anh đầu tiên. Bạn hãy cùng {mai} viết đúng chính tả.', NULL, 'draft', NOW()),
  ('DN-F02-VS-04', 'F-02', 'VS', 'Trên lối nhỏ cạnh rừng trúc có treo bảng từ mới. Bạn hãy chạm từng chữ để viết đúng từ.', NULL, 'draft', NOW()),
  ('DN-F04-BD-01', 'F-04', 'BD', 'Chiếc đò ngang đã ghé sát bậc gỗ bên bờ sông. Bạn hãy nghe mẫu rồi nói rõ từng câu.', NULL, 'draft', NOW()),
  ('DN-F04-BD-02', 'F-04', 'BD', 'Sương mỏng còn giăng nhẹ trên mặt nước đầu bến đò. Bạn hãy nói to câu mẫu theo nhịp đếm.', NULL, 'draft', NOW()),
  ('DN-F04-BD-03', 'F-04', 'BD', '{ong_tu} đứng giữ chèo và lắng nghe tiếng học bài buổi sáng. Bạn hãy nói lại từng câu thật rõ.', NULL, 'draft', NOW()),
  ('DN-F04-BD-04', 'F-04', 'BD', 'Bên bến sông yên ả, tiếng đọc bài vang đi rất xa. Bạn hãy nghe kỹ rồi nói theo mẫu.', NULL, 'draft', NOW()),
  ('DN-F04-TG-01', 'F-04', 'TG', 'Cánh quạt lớn trên đỉnh Tháp Gió quay đều trong nắng sớm. Bạn hãy nghe mẫu rồi nói rõ câu.', NULL, 'draft', NOW()),
  ('DN-F04-TG-02', 'F-04', 'TG', 'Mimi và Owlbert ngồi dưới chân tháp lắng nghe giờ luyện âm. Bạn hãy nói lại câu tiếng Anh.', NULL, 'draft', NOW()),
  ('DN-F04-TG-03', 'F-04', 'TG', 'Gió đồng thổi mát rượi qua lối mòn lát đá dưới tháp. Bạn hãy theo nhịp đếm và nói to.', NULL, 'draft', NOW()),
  ('DN-F04-TG-04', 'F-04', 'TG', 'Storm dừng cánh bên hiên tháp để nghe phát âm của lớp. Bạn hãy nói rõ ràng từng từ một.', NULL, 'draft', NOW()),
  ('DN-F04-VS-01', 'F-04', 'VS', 'Dòng suối nhỏ bên Vườn Sữa chảy róc rách qua mấy phiến đá. Bạn hãy nói rõ câu theo mẫu.', NULL, 'draft', NOW()),
  ('DN-F04-VS-02', 'F-04', 'VS', 'Bamboo đứng chờ bên cầu tre nhỏ dẫn vào rừng trúc. Bạn hãy nghe câu mẫu rồi nói lại.', NULL, 'draft', NOW()),
  ('DN-F04-VS-03', 'F-04', 'VS', 'Buổi sáng trong vườn cây yên tĩnh, tiếng chim hót rất khẽ. Bạn hãy nói to từng từ tiếng Anh.', NULL, 'draft', NOW()),
  ('DN-F04-VS-04', 'F-04', 'VS', '{lan} đang tập phát âm mẫu câu mới trước hiên nhà. Bạn hãy cùng {lan} nói lại thật chuẩn.', NULL, 'draft', NOW()),
  ('DN-F05-BD-01', 'F-05', 'BD', 'Làn sương sớm trên bến đò che khuất vài chữ trong trang sách. Bạn hãy nghe và đọc lại đoạn văn.', NULL, 'draft', NOW()),
  ('DN-F05-BD-02', 'F-05', 'BD', '{ong_tu} mở tờ thông báo mới dán bên nhà chờ bến sông. Bạn hãy tìm chữ ẩn và đọc hết bài.', NULL, 'draft', NOW()),
  ('DN-F05-BD-03', 'F-05', 'BD', 'Mặt sông buổi sớm bảng lảng sương mù làm mờ mấy từ khoá. Bạn hãy chạm mở sương rồi đọc bài.', NULL, 'draft', NOW()),
  ('DN-F05-BD-04', 'F-05', 'BD', 'Trên chuyến đò sang cù lao có sẵn một mẩu chuyện ngắn. Bạn hãy mở các ô chữ và đọc kỹ.', NULL, 'draft', NOW()),
  ('DN-F05-TG-01', 'F-05', 'TG', 'Mây mù bay ngang Tháp Gió che mất vài từ trong trang vở. Bạn hãy tìm từ khoá và đọc bài.', NULL, 'draft', NOW()),
  ('DN-F05-TG-02', 'F-05', 'TG', 'Owlbert đánh dấu những chỗ còn mờ sương trong bài văn ngắn. Bạn hãy mở hết chữ rồi đọc lại.', NULL, 'draft', NOW()),
  ('DN-F05-TG-03', 'F-05', 'TG', 'Mimi giữ trang sách không bị gió lật trên bàn đá ngoài sân. Bạn hãy chạm ô sương và đọc hiểu.', NULL, 'draft', NOW()),
  ('DN-F05-TG-04', 'F-05', 'TG', 'Dưới bóng Tháp Gió, câu chuyện nhỏ còn ẩn mấy từ quan trọng. Bạn hãy mở từng ô và đọc bài.', NULL, 'draft', NOW()),
  ('DN-F05-VS-01', 'F-05', 'VS', 'Sương mai ở Vườn Sữa vương nhẹ trên tấm bảng gỗ đầu vườn. Bạn hãy mở từ khoá và đọc bài.', NULL, 'draft', NOW()),
  ('DN-F05-VS-02', 'F-05', 'VS', 'Bamboo đặt trang truyện ngắn bên khóm trúc xanh đầu ngõ. Bạn hãy chạm mở ô sương rồi đọc kỹ.', NULL, 'draft', NOW()),
  ('DN-F05-VS-03', 'F-05', 'VS', '{minh} đang tìm lại những từ vựng bị mờ trong sổ tay học tập. Bạn hãy giúp {minh} đọc trọn đoạn văn.', NULL, 'draft', NOW()),
  ('DN-F05-VS-04', 'F-05', 'VS', 'Ánh nắng sớm dần chiếu qua tán cây xanh mát trong vườn. Bạn hãy mở hết các từ và đọc hiểu.', NULL, 'draft', NOW()),
  ('DN-F07-BD-01', 'F-07', 'BD', 'Một chiếc ghe hàng vừa cập sát bến gỗ đầu làng. Bạn hãy nghe khách dặn và chọn đúng giỏ.', NULL, 'draft', NOW()),
  ('DN-F07-BD-02', 'F-07', 'BD', 'Khách đi đò nhờ chọn mấy món quà quê mang sang cù lao. Bạn hãy nghe kỹ số lượng từng món.', NULL, 'draft', NOW()),
  ('DN-F07-BD-03', 'F-07', 'BD', 'Buổi sớm trên bến sông, tiếng gọi hàng vang lên rộn rã. Bạn hãy nghe đơn hàng và chọn giỏ.', NULL, 'draft', NOW()),
  ('DN-F07-BD-04', 'F-07', 'BD', '{ong_tu} phụ xếp các giỏ trái cây gọn gàng trên mũi đò. Bạn hãy nghe rõ tên món và số đếm.', NULL, 'draft', NOW()),
  ('DN-F07-TG-01', 'F-07', 'TG', 'Dưới chân Tháp Gió có mở một quầy nông sản nhỏ buổi sáng. Bạn hãy nghe khách đặt và chọn giỏ.', NULL, 'draft', NOW()),
  ('DN-F07-TG-02', 'F-07', 'TG', 'Mimi xếp bốn chiếc giỏ mây ngay ngắn trên mặt bàn gỗ. Bạn hãy nghe số lượng rồi chọn đúng giỏ.', NULL, 'draft', NOW()),
  ('DN-F07-TG-03', 'F-07', 'TG', 'Owlbert cẩn thận kiểm lại từng món đồ trong phiếu đặt hàng. Bạn hãy nghe kỹ tên món và số lượng.', NULL, 'draft', NOW()),
  ('DN-F07-TG-04', 'F-07', 'TG', 'Làn gió mát mang theo lời gọi món của khách qua sân tháp. Bạn hãy nghe rõ và chọn giỏ hàng.', NULL, 'draft', NOW()),
  ('DN-F07-VS-01', 'F-07', 'VS', 'Trong sân Vườn Sữa, các giỏ quà nông trại đã bày sẵn sàng. Bạn hãy nghe khách đặt rồi chọn giỏ.', NULL, 'draft', NOW()),
  ('DN-F07-VS-02', 'F-07', 'VS', 'Bamboo đặt bốn giỏ tre cạnh lối đi rợp bóng trúc xanh. Bạn hãy nghe kỹ số đếm của từng món.', NULL, 'draft', NOW()),
  ('DN-F07-VS-03', 'F-07', 'VS', '{lan} đang phụ thu xếp nông sản sạch cho buổi chợ sáng. Bạn hãy nghe đơn hàng để lấy đúng giỏ.', NULL, 'draft', NOW()),
  ('DN-F07-VS-04', 'F-07', 'VS', 'Nắng lên ấm áp khắp khoảng sân gạch trước hiên Vườn Sữa. Bạn hãy nghe rõ lời dặn và chọn giỏ.', NULL, 'draft', NOW()),
  ('DN-F10-BD-01', 'F-10', 'BD', '{ong_tu} ngồi bên bến gỗ trò chuyện thân mật cùng khách qua đò. Bạn hãy nghe và trả lời câu hỏi.', NULL, 'draft', NOW()),
  ('DN-F10-BD-02', 'F-10', 'BD', 'Chiếc đò ngang trôi êm ả giữa dòng nước sông hiền hoà. Bạn hãy trả lời câu hỏi bằng tiếng Anh.', NULL, 'draft', NOW()),
  ('DN-F10-BD-03', 'F-10', 'BD', 'Trên bến sông buổi sáng, mọi người gặp nhau đều hỏi thăm lễ phép. Bạn hãy nói câu trả lời phù hợp.', NULL, 'draft', NOW()),
  ('DN-F10-BD-04', 'F-10', 'BD', '{tom} đứng bên cầu tàu ôn lại mẫu hội thoại ngắn cùng học sinh. Bạn hãy trả lời {tom.title} thật rõ ràng.', NULL, 'draft', NOW()),
  ('DN-F10-TG-01', 'F-10', 'TG', 'Dưới bóng cánh quạt Tháp Gió, cả nhóm cùng luyện đối đáp ngắn. Bạn hãy nghe và trả lời câu hỏi.', NULL, 'draft', NOW()),
  ('DN-F10-TG-02', 'F-10', 'TG', 'Mimi và Owlbert đặt câu hỏi ôn bài dưới hiên tháp đá. Bạn hãy nói câu trả lời thật rõ ràng.', NULL, 'draft', NOW()),
  ('DN-F10-TG-03', 'F-10', 'TG', 'Gió chiều thổi nhẹ qua dãy ghế gỗ ngoài sân Tháp Gió. Bạn hãy trả lời từng câu hỏi tiếng Anh.', NULL, 'draft', NOW()),
  ('DN-F10-TG-04', 'F-10', 'TG', '{khoa} ghé thăm câu lạc bộ và bắt chuyện bằng câu hỏi quen thuộc. Bạn hãy trả lời {khoa.title} theo gợi ý.', NULL, 'draft', NOW()),
  ('DN-F10-VS-01', 'F-10', 'VS', 'Giữa Vườn Sữa yên bình, Bamboo mở đầu buổi trò chuyện buổi sáng. Bạn hãy nghe và trả lời câu hỏi.', NULL, 'draft', NOW()),
  ('DN-F10-VS-02', 'F-10', 'VS', 'Bên rặng trúc xanh, {lan} và {minh} đang tập hỏi đáp theo cặp. Bạn hãy nói câu trả lời phù hợp.', NULL, 'draft', NOW()),
  ('DN-F10-VS-03', 'F-10', 'VS', 'Trước hiên nhà mái đỏ, không khí buổi học nhóm thật ấm cúng. Bạn hãy trả lời từng câu bằng tiếng Anh.', NULL, 'draft', NOW()),
  ('DN-F10-VS-04', 'F-10', 'VS', 'Bé {mai} mỉm cười đặt một câu hỏi nhỏ về bài học hôm nay. Bạn hãy trả lời {mai} thật lễ phép.', NULL, 'draft', NOW()),
  ('DN-F11-BD-01', 'F-11', 'BD', 'Trên bàn gỗ ở bến đò có đặt một xấp thẻ câu ngắn. Bạn hãy đọc kỹ rồi chọn Đúng hoặc Sai.', NULL, 'draft', NOW()),
  ('DN-F11-BD-02', 'F-11', 'BD', '{ong_tu} nhờ kiểm tra lại mấy dòng ghi chú trước giờ xuất bến. Bạn hãy đọc từng câu trên thẻ.', NULL, 'draft', NOW()),
  ('DN-F11-BD-03', 'F-11', 'BD', 'Gió sông thổi mát qua mái hiên nhà chờ bên Bến Đò. Bạn hãy đọc cẩn thận để phân biệt đúng sai.', NULL, 'draft', NOW()),
  ('DN-F11-BD-04', 'F-11', 'BD', '{lan} cầm xấp thẻ ôn tập ngồi đợi chuyến đò sang cù lao. Bạn hãy cùng {lan} đọc và kiểm tra câu.', NULL, 'draft', NOW()),
  ('DN-F11-TG-01', 'F-11', 'TG', 'Owlbert đặt xấp thẻ kiểm tra kiến thức ngay dưới chân Tháp Gió. Bạn hãy đọc câu rồi chọn đáp án.', NULL, 'draft', NOW()),
  ('DN-F11-TG-02', 'F-11', 'TG', 'Mimi lật từng tấm thẻ nhỏ in sẵn một câu tiếng Anh ngắn. Bạn hãy đọc kỹ nghĩa của từng câu.', NULL, 'draft', NOW()),
  ('DN-F11-TG-03', 'F-11', 'TG', 'Trên sân gạch Tháp Gió, buổi ôn bài diễn ra rất trật tự. Bạn hãy đọc và nhận biết câu đúng sai.', NULL, 'draft', NOW()),
  ('DN-F11-TG-04', 'F-11', 'TG', 'Storm mang tới những tấm thẻ tổng hợp từ vựng vừa học xong. Bạn hãy đọc kỹ từng chữ trên thẻ.', NULL, 'draft', NOW()),
  ('DN-F11-VS-01', 'F-11', 'VS', 'Dưới bóng mát Vườn Sữa, xấp thẻ câu hỏi đã xếp ngay ngắn. Bạn hãy đọc từng thẻ để chọn đáp án.', NULL, 'draft', NOW()),
  ('DN-F11-VS-02', 'F-11', 'VS', 'Bamboo đặt bộ thẻ Đúng Sai lên chiếc chõng tre bên vườn trúc. Bạn hãy đọc kỹ câu tiếng Anh.', NULL, 'draft', NOW()),
  ('DN-F11-VS-03', 'F-11', 'VS', '{minh} đang rà lại từng câu nhận định trong phiếu bài tập nhỏ. Bạn hãy cùng {minh} đọc và chọn đúng sai.', NULL, 'draft', NOW()),
  ('DN-F11-VS-04', 'F-11', 'VS', 'Buổi chiều ở Vườn Sữa nắng dịu và yên ả khắp lối vườn. Bạn hãy đọc kỹ từng câu rồi trả lời.', NULL, 'draft', NOW()),
  ('DN-OPEN-RM-01', 'OPEN', 'RM', 'Sáng sớm trên Rẫy Mầm, những luống hoa non còn ướt sương mai. Bạn hãy bắt đầu bài học hôm nay.', NULL, 'draft', NOW()),
  ('DN-OPEN-RM-02', 'OPEN', 'RM', 'Paddy đội nón lá đi dọc lối nhỏ giữa cánh đồng hoa đầy nắng. Bạn hãy cùng Paddy mở bài học mới.', NULL, 'draft', NOW()),
  ('DN-OPEN-RM-03', 'OPEN', 'RM', 'Chòi học tập đầu rẫy đã mở cửa đón các bạn học sinh tới lớp. Bạn hãy hoàn thành từng màn học.', NULL, 'draft', NOW()),
  ('DN-OPEN-RM-04', 'OPEN', 'RM', 'Hương hoa thơm dịu lan toả khắp các luống cây xanh trên Rẫy Mầm. Bạn hãy bước vào bài học thật vui.', NULL, 'draft', NOW()),
  ('DN-OPEN-RT-01', 'OPEN', 'RT', 'Dưới tán Rừng Tràm xanh mát, ánh nắng sớm xuyên qua từng kẽ lá. Bạn hãy bắt đầu bài học hôm nay.', NULL, 'draft', NOW()),
  ('DN-OPEN-RT-02', 'OPEN', 'RT', 'Foxie dẫn đường qua chiếc cầu ván nhỏ bắc ngang dòng kênh tràm. Bạn hãy hoàn thành các màn của bài.', NULL, 'draft', NOW()),
  ('DN-OPEN-RT-03', 'OPEN', 'RT', 'Mặt nước phẳng lặng trong rừng tràm soi bóng những đàn chim trắng. Bạn hãy tự tin bước vào bài học mới.', NULL, 'draft', NOW()),
  ('DN-OPEN-RT-04', 'OPEN', 'RT', 'Trạm gác nhỏ bên bìa Rừng Tràm đã sẵn sàng cho giờ học buổi sáng. Bạn hãy vượt qua từng thử thách.', NULL, 'draft', NOW()),
  ('DN-F01-RM-01', 'F-01', 'RM', 'Trên chiếc bàn gỗ ở chòi rẫy có bày bộ thẻ hình đầy màu sắc. Bạn hãy làm quen với từng từ.', NULL, 'draft', NOW()),
  ('DN-F01-RM-02', 'F-01', 'RM', 'Paddy xếp ngay ngắn các tấm thẻ từ mới cạnh giỏ hoa tươi. Bạn hãy học cách đọc của mỗi từ.', NULL, 'draft', NOW()),
  ('DN-F01-RM-03', 'F-01', 'RM', 'Bé {mai} ngắm nhìn từng bức tranh nhỏ in rõ trên tấm thẻ học. Bạn hãy cùng {mai} học từng từ mới.', NULL, 'draft', NOW()),
  ('DN-F01-RM-04', 'F-01', 'RM', 'Nắng vàng chiếu ấm hiên chòi Rẫy Mầm trong giờ mở đầu bài học. Bạn hãy làm quen trọn bộ từ vựng.', NULL, 'draft', NOW()),
  ('DN-F01-RT-01', 'F-01', 'RT', 'Bên hiên trạm gác Rừng Tràm, bộ thẻ tranh con vật đã mở sẵn. Bạn hãy làm quen với từng thẻ từ.', NULL, 'draft', NOW()),
  ('DN-F01-RT-02', 'F-01', 'RT', 'Foxie đặt từng tấm thẻ minh hoạ lên mặt bàn đá dưới tán cây. Bạn hãy học nghĩa và âm của từ.', NULL, 'draft', NOW()),
  ('DN-F01-RT-03', 'F-01', 'RT', '{lan} đọc chậm từng thẻ từ mới giữa không gian rừng tràm yên ả. Bạn hãy cùng {lan} học từng từ.', NULL, 'draft', NOW()),
  ('DN-F01-RT-04', 'F-01', 'RT', 'Tiếng gió lướt nhẹ qua ngọn tràm hoà cùng tiếng đọc bài đầu giờ. Bạn hãy làm quen kỹ từng tấm thẻ.', NULL, 'draft', NOW()),
  ('DN-F02-RM-01', 'F-02', 'RM', 'Các thẻ chữ cái gỗ trên bàn học Rẫy Mầm đang nằm rời nhau. Bạn hãy ghép chữ để viết đúng từ.', NULL, 'draft', NOW()),
  ('DN-F02-RM-02', 'F-02', 'RM', 'Paddy muốn ghi tên từng loài hoa lên tấm biển nhỏ đầu luống. Bạn hãy giúp Paddy viết đúng chính tả.', NULL, 'draft', NOW()),
  ('DN-F02-RM-03', 'F-02', 'RM', '{minh} đang xếp lại những chữ cái đầu tiên của từ vựng hôm nay. Bạn hãy cùng {minh} viết lại từng từ.', NULL, 'draft', NOW()),
  ('DN-F02-RM-04', 'F-02', 'RM', 'Làn gió đồng khẽ làm xô lệch mấy con chữ trên bảng ghép từ. Bạn hãy chạm chữ cái để viết đúng.', NULL, 'draft', NOW()),
  ('DN-F02-RT-01', 'F-02', 'RT', 'Trên tấm bảng gỗ đầu lối mòn Rừng Tràm còn khuyết vài chữ cái. Bạn hãy ghép chữ để viết lại từ.', NULL, 'draft', NOW()),
  ('DN-F02-RT-02', 'F-02', 'RT', 'Foxie bày các thẻ chữ cái ngay ngắn trên mặt ghế dài trước trạm. Bạn hãy nghe âm rồi viết đúng từ.', NULL, 'draft', NOW()),
  ('DN-F02-RT-03', 'F-02', 'RT', '{lan} cẩn thận kiểm tra từng chữ cái trong cuốn sổ ghi chép rừng. Bạn hãy cùng {lan} viết đúng chính tả.', NULL, 'draft', NOW()),
  ('DN-F02-RT-04', 'F-02', 'RT', 'Ánh nắng xuyên qua tán tràm chiếu sáng rõ các ô chữ trên bàn. Bạn hãy chạm từng chữ để viết từ.', NULL, 'draft', NOW()),
  ('DN-F03-RM-01', 'F-03', 'RM', 'Từ phía luống hoa đầu Rẫy Mầm vang lên tiếng đọc từ tiếng Anh. Bạn hãy nghe kỹ và chọn đúng từ.', NULL, 'draft', NOW()),
  ('DN-F03-RM-02', 'F-03', 'RM', 'Paddy đọc to từng từ vựng để cả nhóm nhận biết qua âm thanh. Bạn hãy nghe phát âm rồi chạm chọn.', NULL, 'draft', NOW()),
  ('DN-F03-RM-03', 'F-03', 'RM', 'Buổi sáng trên rẫy hoa thanh vắng nên từng âm đọc nghe rất rõ. Bạn hãy nghe và tìm đúng từ đó.', NULL, 'draft', NOW()),
  ('DN-F03-RM-04', 'F-03', 'RM', 'Bé {mai} lắng tai nghe tiếng phát âm mẫu vang lên từ chiếc loa nhỏ. Bạn hãy nghe rõ rồi chọn đáp án.', NULL, 'draft', NOW()),
  ('DN-F03-RT-01', 'F-03', 'RT', 'Giữa Rừng Tràm tĩnh mịch, tiếng đọc từ mới ngân vang rất trong trẻo. Bạn hãy nghe và chọn đúng từ.', NULL, 'draft', NOW()),
  ('DN-F03-RT-02', 'F-03', 'RT', 'Foxie phát âm mẫu từng từ tiếng Anh từ phía bên kia cầu gỗ. Bạn hãy nghe kỹ rồi chọn đáp án.', NULL, 'draft', NOW()),
  ('DN-F03-RT-03', 'F-03', 'RT', '{minh} chú ý phân biệt từng âm đầu của các từ vựng vừa học. Bạn hãy cùng {minh} nghe và chạm đúng từ.', NULL, 'draft', NOW()),
  ('DN-F03-RT-04', 'F-03', 'RT', 'Mặt nước kênh tràm lặng sóng giúp giọng đọc truyền đi thật rõ ràng. Bạn hãy nghe âm và tìm đúng chữ.', NULL, 'draft', NOW()),
  ('DN-F04-RM-01', 'F-04', 'RM', 'Lối gạch nhỏ dẫn qua luống mầm xanh đang chờ tiếng đọc bài vang lên. Bạn hãy nghe mẫu rồi nói rõ.', NULL, 'draft', NOW()),
  ('DN-F04-RM-02', 'F-04', 'RM', 'Paddy đứng bên bờ rẫy mỉm cười lắng nghe các bạn nhỏ luyện phát âm. Bạn hãy nói lại từng từ theo mẫu.', NULL, 'draft', NOW()),
  ('DN-F04-RM-03', 'F-04', 'RM', 'Không khí trong lành trên Rẫy Mầm giúp giọng đọc thêm vang và sáng. Bạn hãy nói to câu tiếng Anh.', NULL, 'draft', NOW()),
  ('DN-F04-RM-04', 'F-04', 'RM', '{lan} đếm nhịp chậm rãi để cả nhóm cùng đọc đồng thanh cho đều. Bạn hãy nói rõ ràng từng từ một.', NULL, 'draft', NOW()),
  ('DN-F04-RT-01', 'F-04', 'RT', 'Chiếc cầu gỗ bắc qua dòng nước Rừng Tràm nối liền hai bờ cỏ xanh. Bạn hãy nghe mẫu rồi nói theo.', NULL, 'draft', NOW()),
  ('DN-F04-RT-02', 'F-04', 'RT', 'Foxie dừng chân bên gốc tràm cổ thụ để nghe bạn tập phát âm. Bạn hãy nói rõ từng từ tiếng Anh.', NULL, 'draft', NOW()),
  ('DN-F04-RT-03', 'F-04', 'RT', 'Dưới vòm lá tràm rợp mát, tiếng học bài buổi sáng vang lên rành mạch. Bạn hãy nói lại đúng theo mẫu.', NULL, 'draft', NOW()),
  ('DN-F04-RT-04', 'F-04', 'RT', 'Bé {mai} mạnh dạn đọc to từ mới trước sự khích lệ của cả lớp. Bạn hãy cùng {mai} nói thật rõ chữ.', NULL, 'draft', NOW()),
  ('DN-F06-RM-01', 'F-06', 'RM', 'Cuối cánh đồng Rẫy Mầm, Sprout còn nép mình sau làn sương trắng mỏng. Bạn hãy trả lời đúng để giải sương.', NULL, 'draft', NOW()),
  ('DN-F06-RM-02', 'F-06', 'RM', 'Một dải sương sớm che khuất những mầm cây non vừa nhú đầu luống. Bạn hãy bình tĩnh vượt qua câu hỏi.', NULL, 'draft', NOW()),
  ('DN-F06-RM-03', 'F-06', 'RM', 'Paddy chỉ về phía khoảng rẫy mờ sương đang chờ ánh nắng chiếu tới. Bạn hãy hoàn thành thử thách cuối bài.', NULL, 'draft', NOW()),
  ('DN-F06-RM-04', 'F-06', 'RM', 'Những từ vựng vừa học trên rẫy sẽ giúp mở lối qua màn sương này. Bạn hãy suy nghĩ và chọn đúng.', NULL, 'draft', NOW()),
  ('DN-F06-RT-01', 'F-06', 'RT', 'Giữa lối mòn Rừng Tràm, Leo đứng trầm ngâm sau lớp sương mù dày. Bạn hãy trả lời đúng các câu hỏi.', NULL, 'draft', NOW()),
  ('DN-F06-RT-02', 'F-06', 'RT', 'Làn sương trắng phủ ngang mặt kênh làm lối về trạm gác mờ đi. Bạn hãy vận dụng bài học để mở lối.', NULL, 'draft', NOW()),
  ('DN-F06-RT-03', 'F-06', 'RT', 'Foxie dừng bước khi thấy bóng Boss hiện ra bên phiến đá phủ sương. Bạn hãy bình tĩnh giải trọn màn cuối.', NULL, 'draft', NOW()),
  ('DN-F06-RT-04', 'F-06', 'RT', 'Ánh nắng trên ngọn tràm sắp chiếu thông suốt con đường nhỏ trong rừng. Bạn hãy hoàn thành thử thách này.', NULL, 'draft', NOW()),
  ('DN-F08-RM-01', 'F-08', 'RM', 'Trên tấm chiếu cói trong chòi Rẫy Mầm có mười hai thẻ hình úp sấp. Bạn hãy lật thẻ và đọc ghép cặp.', NULL, 'draft', NOW()),
  ('DN-F08-RM-02', 'F-08', 'RM', 'Paddy trộn đều các thẻ từ tiếng Anh cùng thẻ nghĩa tương ứng. Bạn hãy đọc kỹ từng thẻ vừa mở.', NULL, 'draft', NOW()),
  ('DN-F08-RM-03', 'F-08', 'RM', 'Bé {mai} chăm chú nhớ vị trí các bức tranh màu sắc trên mặt bàn. Bạn hãy cùng {mai} đọc và nối đúng đôi.', NULL, 'draft', NOW()),
  ('DN-F08-RM-04', 'F-08', 'RM', 'Giờ ôn bài buổi chiều trên rẫy hoa diễn ra thật vui và trật tự. Bạn hãy đọc và ghép đủ sáu cặp.', NULL, 'draft', NOW()),
  ('DN-F08-RT-01', 'F-08', 'RT', 'Trên mặt bàn gỗ trước trạm Rừng Tràm có xếp mười hai tấm thẻ úp. Bạn hãy lật mở và đọc ghép cặp.', NULL, 'draft', NOW()),
  ('DN-F08-RT-02', 'F-08', 'RT', 'Foxie đặt các cặp thẻ con vật và tên tiếng Anh nằm xen kẽ nhau. Bạn hãy đọc kỹ để tìm đúng đôi.', NULL, 'draft', NOW()),
  ('DN-F08-RT-03', 'F-08', 'RT', '{minh} vừa mở được hai tấm thẻ trùng khớp ngay lượt lật đầu tiên. Bạn hãy cùng {minh} đọc hết bộ thẻ.', NULL, 'draft', NOW()),
  ('DN-F08-RT-04', 'F-08', 'RT', 'Dưới bóng mát tán rừng tràm, trò chơi lật thẻ giúp nhớ từ rất lâu. Bạn hãy đọc cẩn thận từng tấm thẻ.', NULL, 'draft', NOW());

-- 2. Cập nhật nội dung chuẩn v2.0 cho các bản nháp gốc chưa chỉnh tay
UPDATE screen_intro SET text_vi = 'Sương sớm phủ mờ bến gỗ ven sông. Bạn hãy cùng {ong_tu} mở đường cho chuyến đò sáng nay.', updated_at = NOW() WHERE id = 'DN-OPEN-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mặt nước đầu bến lặng tờ dưới làn sương trắng. Bạn hãy hoàn thành bài học để đò rời bến.', updated_at = NOW() WHERE id = 'DN-OPEN-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Hành khách đã đứng chờ bên bến sông sang cù lao. Bạn hãy bắt đầu bài học thật chăm chỉ.', updated_at = NOW() WHERE id = 'DN-OPEN-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Tiếng mái chèo khua nhẹ bên Bến Đò buổi sớm. Bạn hãy vượt qua từng màn học hôm nay.', updated_at = NOW() WHERE id = 'DN-OPEN-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Gió sớm thổi qua cánh đồng dưới chân Tháp Gió. Bạn hãy cùng Mimi và Owlbert bước vào bài học.', updated_at = NOW() WHERE id = 'DN-OPEN-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Những cánh quạt lớn đang chờ làn gió trong lành. Bạn hãy hoàn thành bài học để xua màn sương.', updated_at = NOW() WHERE id = 'DN-OPEN-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Storm bay một vòng quanh đỉnh Tháp Gió báo tin sương về. Bạn hãy bắt đầu hành trình học tập.', updated_at = NOW() WHERE id = 'DN-OPEN-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới chân Tháp Gió, các bạn nhỏ đã tập trung đông đủ. Bạn hãy chinh phục trọn vẹn các màn học.', updated_at = NOW() WHERE id = 'DN-OPEN-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Buổi sáng trên cù lao, sương mỏng còn vương quanh Vườn Sữa. Bạn hãy bước vào bài học hôm nay.', updated_at = NOW() WHERE id = 'DN-OPEN-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Đàn gà con ríu rít kiếm ăn bên lối nhỏ đầu vườn. Bạn hãy hoàn thành các phần của bài học.', updated_at = NOW() WHERE id = 'DN-OPEN-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Rặng trúc xanh cạnh Vườn Sữa đứng yên trong nắng mai. Bạn hãy bình tĩnh vượt qua từng thử thách.', updated_at = NOW() WHERE id = 'DN-OPEN-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo đã mở sẵn cổng gỗ đón các bạn học sinh. Bạn hãy bắt đầu bài học mới thật tự tin.', updated_at = NOW() WHERE id = 'DN-OPEN-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên bến gỗ đầu sông, bảng từ vựng mới đã treo ngay ngắn. Bạn hãy làm quen với từng từ.', updated_at = NOW() WHERE id = 'DN-T01-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} đặt cuốn sổ từ vựng lên mặt bàn tre bên bến. Bạn hãy học kỹ nghĩa và cách đọc.', updated_at = NOW() WHERE id = 'DN-T01-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Sương sớm trên sông đang tan dần theo nắng mai. Bạn hãy học thuộc những từ mới đầu tiên.', updated_at = NOW() WHERE id = 'DN-T01-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trước khi chiếc đò nhổ neo sang sông, lớp học nhỏ bắt đầu. Bạn hãy làm quen bộ từ hôm nay.', updated_at = NOW() WHERE id = 'DN-T01-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới chân Tháp Gió, bảng từ vựng đặt ngay đầu lối đá. Bạn hãy làm quen với từng từ mới.', updated_at = NOW() WHERE id = 'DN-T01-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert mở trang sách đầu tiên dưới mái hiên tháp gió. Bạn hãy học cách đọc và nghĩa của từ.', updated_at = NOW() WHERE id = 'DN-T01-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Làn gió mát trên cánh đồng giúp buổi học thêm tỉnh táo. Bạn hãy học kỹ các từ vựng mới.', updated_at = NOW() WHERE id = 'DN-T01-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi xếp ngay ngắn các tấm thẻ từ vựng trên mặt bàn. Bạn hãy làm quen lần lượt từng từ.', updated_at = NOW() WHERE id = 'DN-T01-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Giữa Vườn Sữa xanh mát, giờ học từ vựng buổi sáng đã bắt đầu. Bạn hãy làm quen với từng từ.', updated_at = NOW() WHERE id = 'DN-T01-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo treo bảng từ mới bên hàng hiên cạnh rừng trúc. Bạn hãy học cách phát âm của từng từ.', updated_at = NOW() WHERE id = 'DN-T01-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Nắng sớm chiếu sáng trang vở mới mở trên chiếc bàn gỗ. Bạn hãy học kỹ nghĩa từng từ vựng.', updated_at = NOW() WHERE id = 'DN-T01-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{lan} chuẩn bị sẵn bộ từ mới của bài học hôm nay. Bạn hãy cùng {lan} làm quen từng từ.', updated_at = NOW() WHERE id = 'DN-T01-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Gió sông thổi nhẹ qua xấp thẻ đặt trên mũi đò. Bạn hãy lật thẻ và học kỹ từng từ.', updated_at = NOW() WHERE id = 'DN-T02-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} xếp gọn các tấm thẻ từ vựng bên khung cửa sổ đò. Bạn hãy làm quen lại nghĩa của từ.', updated_at = NOW() WHERE id = 'DN-T02-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mặt nước sông buổi sáng lấp lánh ánh nắng vàng dịu. Bạn hãy đoán nghĩa rồi học chắc từng thẻ.', updated_at = NOW() WHERE id = 'DN-T02-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trong lúc đợi khách lên đò, {minh} mở xấp thẻ ôn tập. Bạn hãy cùng {minh} học từng thẻ từ.', updated_at = NOW() WHERE id = 'DN-T02-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Cánh quạt Tháp Gió quay đều trên nền trời buổi sáng. Bạn hãy lật thẻ và học lại từng từ.', updated_at = NOW() WHERE id = 'DN-T02-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi đặt xấp thẻ hai mặt lên chiếc ghế đá chân tháp. Bạn hãy làm quen nghĩa sau mỗi tấm thẻ.', updated_at = NOW() WHERE id = 'DN-T02-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert cất nghĩa tiếng Việt ở mặt sau của từng thẻ giấy. Bạn hãy lật xem và học thật kỹ.', updated_at = NOW() WHERE id = 'DN-T02-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Storm xếp các tấm thẻ ngay ngắn trên thảm cỏ xanh. Bạn hãy học thuộc từng từ qua mỗi lượt lật.', updated_at = NOW() WHERE id = 'DN-T02-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới bóng trúc mát rượi ở Vườn Sữa có sẵn xấp thẻ từ. Bạn hãy lật thẻ và học từng từ.', updated_at = NOW() WHERE id = 'DN-T02-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo chuẩn bị bộ thẻ ôn tập đặt trên chiếc bàn mây. Bạn hãy làm quen lại phát âm mỗi từ.', updated_at = NOW() WHERE id = 'DN-T02-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Không gian Vườn Sữa yên tĩnh rất hợp cho giờ ôn từ vựng. Bạn hãy học kỹ nghĩa trên từng thẻ.', updated_at = NOW() WHERE id = 'DN-T02-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bé {mai} chăm chú lật xem từng tấm thẻ hình trước hiên nhà. Bạn hãy cùng {mai} học hết xấp thẻ.', updated_at = NOW() WHERE id = 'DN-T02-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Chuyến đò ngang trôi chậm rãi giữa đôi bờ sông rộng. Bạn hãy đọc kỹ đoạn văn và trả lời.', updated_at = NOW() WHERE id = 'DN-T04-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} đưa cho cả nhóm một mẩu chuyện nhỏ về vùng sông nước. Bạn hãy đọc cẩn thận từng câu.', updated_at = NOW() WHERE id = 'DN-T04-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Tiếng sóng vỗ nhẹ vào mạn thuyền gỗ tạo nhịp êm đềm. Bạn hãy đọc đoạn văn để tìm ý đúng.', updated_at = NOW() WHERE id = 'DN-T04-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên ghế hành khách có đặt trang bài đọc của ngày hôm nay. Bạn hãy đọc hiểu trọn vẹn bài văn.', updated_at = NOW() WHERE id = 'DN-T04-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert mang tới một đoạn văn ngắn viết về vùng Tháp Gió. Bạn hãy đọc kỹ từng câu trong bài.', updated_at = NOW() WHERE id = 'DN-T04-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Ngồi nghỉ dưới bóng mát chân tháp, cả nhóm mở trang sách đọc. Bạn hãy đọc và tìm chi tiết đúng.', updated_at = NOW() WHERE id = 'DN-T04-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi đã gạch chân các từ vựng quan trọng trong trang văn bản. Bạn hãy đọc chậm rãi để hiểu bài.', updated_at = NOW() WHERE id = 'DN-T04-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Gió đồng thổi nhẹ qua khung cửa sổ phòng đọc dưới tháp. Bạn hãy đọc hết đoạn văn rồi trả lời.', updated_at = NOW() WHERE id = 'DN-T04-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo đặt trang bài đọc mới lên bàn gỗ cạnh rừng trúc. Bạn hãy đọc kỹ rồi chọn đáp án đúng.', updated_at = NOW() WHERE id = 'DN-T04-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Buổi trưa ở Vườn Sữa yên ắng chỉ nghe tiếng lá xào xạc. Bạn hãy đọc đoạn văn thật tập trung.', updated_at = NOW() WHERE id = 'DN-T04-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Các từ mới vừa học đều xuất hiện trong câu chuyện ngắn này. Bạn hãy đọc và nắm rõ nội dung.', updated_at = NOW() WHERE id = 'DN-T04-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{lan} mở trang sách đọc hiểu dưới giàn hoa trước hiên vườn. Bạn hãy cùng {lan} đọc trọn đoạn văn.', updated_at = NOW() WHERE id = 'DN-T04-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Một vị khách trên Bến Đò vừa cất tiếng hỏi thăm đường. Bạn hãy nghe kỹ và chọn nghĩa đúng.', updated_at = NOW() WHERE id = 'DN-T05-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mặt sông buổi sớm tĩnh lặng nên tiếng nói vang rất rõ. Bạn hãy nghe câu tiếng Anh rồi chọn nghĩa.', updated_at = NOW() WHERE id = 'DN-T05-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} muốn hiểu rõ lời dặn của vị khách đi chuyến đò đầu. Bạn hãy nghe và dịch giúp {ong_tu.title}.', updated_at = NOW() WHERE id = 'DN-T05-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bên cầu tàu gỗ, buổi luyện nghe đầu ngày vừa bắt đầu. Bạn hãy nghe thật rõ từng câu mẫu.', updated_at = NOW() WHERE id = 'DN-T05-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Làn gió trên đồi cao mang theo câu nói từ chân tháp. Bạn hãy nghe kỹ rồi chọn nghĩa đúng.', updated_at = NOW() WHERE id = 'DN-T05-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi đọc từng câu tiếng Anh mẫu giữa sân gạch Tháp Gió. Bạn hãy nghe và tìm câu nghĩa khớp.', updated_at = NOW() WHERE id = 'DN-T05-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert nhắc cả lớp chú ý từng từ khoá trong câu nói. Bạn hãy nghe cẩn thận trước khi chọn.', updated_at = NOW() WHERE id = 'DN-T05-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Không gian thoáng đãng quanh Tháp Gió giúp âm thanh vang rất trong. Bạn hãy nghe rõ từng câu một.', updated_at = NOW() WHERE id = 'DN-T05-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Giữa Vườn Sữa yên tĩnh, tiếng đọc mẫu vang lên rất rõ ràng. Bạn hãy nghe câu và chọn nghĩa đúng.', updated_at = NOW() WHERE id = 'DN-T05-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo phát từng câu tiếng Anh bên hiên nhà gỗ thoáng mát. Bạn hãy nghe kỹ để hiểu đúng ý.', updated_at = NOW() WHERE id = 'DN-T05-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{minh} đang luyện nghe lại các mẫu câu giao tiếp trong bài. Bạn hãy cùng {minh} nghe và chọn đáp án.', updated_at = NOW() WHERE id = 'DN-T05-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Tiếng chim buổi sớm tạm lắng bên hàng rào trúc đầu vườn. Bạn hãy nghe rõ câu mẫu rồi trả lời.', updated_at = NOW() WHERE id = 'DN-T05-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên bến đò buổi sớm, không khí trong lành dễ luyện giọng đọc. Bạn hãy nghe mẫu rồi nói lại.', updated_at = NOW() WHERE id = 'DN-T06-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} mỉm cười khích lệ các bạn nhỏ mạnh dạn cất tiếng chào. Bạn hãy nói rõ từng câu tiếng Anh.', updated_at = NOW() WHERE id = 'DN-T06-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Chiếc đò gỗ lướt nhẹ hướng về phía bờ cù lao xanh mát. Bạn hãy nói lại câu mẫu cho trôi chảy.', updated_at = NOW() WHERE id = 'DN-T06-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{tom} đứng bên bến sông hướng dẫn cách phát âm tròn vành rõ chữ. Bạn hãy nói theo mẫu của {tom.title}.', updated_at = NOW() WHERE id = 'DN-T06-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Đứng trước làn gió mát dưới chân tháp, giọng đọc vang hơn hẳn. Bạn hãy nói rõ ràng từng câu.', updated_at = NOW() WHERE id = 'DN-T06-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi lắng nghe từng nhịp phát âm của các bạn trong nhóm học. Bạn hãy nghe mẫu rồi nói lại.', updated_at = NOW() WHERE id = 'DN-T06-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert gật đầu khi nghe câu tiếng Anh đọc đúng trọng âm. Bạn hãy nói trọn vẹn câu trên màn hình.', updated_at = NOW() WHERE id = 'DN-T06-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Storm bay thấp bên hành lang tháp để cổ vũ giờ luyện nói. Bạn hãy nói to và rõ từng từ.', updated_at = NOW() WHERE id = 'DN-T06-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trong khoảng sân gạch Vườn Sữa, buổi luyện nói đang diễn ra. Bạn hãy nghe mẫu rồi nói theo.', updated_at = NOW() WHERE id = 'DN-T06-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo đứng bên khóm trúc xanh chăm chú nghe bạn phát âm. Bạn hãy nói rõ từng câu tiếng Anh.', updated_at = NOW() WHERE id = 'DN-T06-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{lan} vừa đọc mẫu xong một câu giao tiếp ngắn gọn lễ phép. Bạn hãy nói lại câu đó thật chuẩn.', updated_at = NOW() WHERE id = 'DN-T06-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Nắng mai ấm áp trải đều khắp lối đi nhỏ trong vườn cây. Bạn hãy bình tĩnh nói trọn câu mẫu.', updated_at = NOW() WHERE id = 'DN-T06-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Chiếc đò đã tới gần bờ bên kia của dòng sông lớn. Bạn hãy hoàn thành bài kiểm tra cuối ải.', updated_at = NOW() WHERE id = 'DN-T07-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} nhìn sang cù lao đang dần hiện rõ sau làn sương mỏng. Bạn hãy trả lời đúng các câu hỏi.', updated_at = NOW() WHERE id = 'DN-T07-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Những kiến thức vừa học trên đò sẽ dùng trong phần tổng hợp này. Bạn hãy suy nghĩ kỹ từng câu.', updated_at = NOW() WHERE id = 'DN-T07-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bến cập đò phía trước chỉ còn cách một quãng nước ngắn. Bạn hãy vượt qua thử thách cuối bài.', updated_at = NOW() WHERE id = 'DN-T07-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Cả nhóm đã leo tới tầng cao nhất của ngọn Tháp Gió. Bạn hãy trả lời bộ câu hỏi tổng hợp.', updated_at = NOW() WHERE id = 'DN-T07-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert mở cuốn sổ tổng kết đặt trên chiếc bục gỗ giữa tháp. Bạn hãy chọn đáp án thật chính xác.', updated_at = NOW() WHERE id = 'DN-T07-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi nhìn ra cánh đồng quạt gió đang dần sáng bừng trong nắng. Bạn hãy hoàn thành phần thi cuối bài.', updated_at = NOW() WHERE id = 'DN-T07-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Màn sương quanh đỉnh tháp chỉ còn lại một lớp mỏng cuối cùng. Bạn hãy giải trọn các câu đố này.', updated_at = NOW() WHERE id = 'DN-T07-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Buổi học tại Vườn Sữa đã đi tới phần tổng kết kiến thức. Bạn hãy trả lời cẩn thận từng câu hỏi.', updated_at = NOW() WHERE id = 'DN-T07-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo mở cánh cổng tre dẫn sang khu vườn sáng đầy nắng. Bạn hãy hoàn thành thử thách cuối ải.', updated_at = NOW() WHERE id = 'DN-T07-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Cả nhóm cùng ôn lại từ vựng và mẫu câu của bài hôm nay. Bạn hãy chọn đúng đáp án mỗi câu.', updated_at = NOW() WHERE id = 'DN-T07-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Làn sương cuối vườn đang tan dần dưới ánh mặt trời buổi sớm. Bạn hãy vượt qua màn tổng hợp này.', updated_at = NOW() WHERE id = 'DN-T07-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} muốn ghi lại vài dòng chỉ dẫn rõ ràng trên bảng bến đò. Bạn hãy viết câu tiếng Anh đúng.', updated_at = NOW() WHERE id = 'DN-T08-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên mặt bàn gỗ trong khoang đò có sẵn giấy bút tập viết. Bạn hãy ghép câu theo đúng nghĩa.', updated_at = NOW() WHERE id = 'DN-T08-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{lan} đang chép lại mẫu câu quan trọng vào cuốn vở ghi bài. Bạn hãy cùng {lan} viết câu hoàn chỉnh.', updated_at = NOW() WHERE id = 'DN-T08-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Sóng nước êm đềm giúp nét chữ viết trên đò vẫn ngay ngắn. Bạn hãy sắp xếp và viết đúng câu.', updated_at = NOW() WHERE id = 'DN-T08-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới mái hiên Tháp Gió, Owlbert hướng dẫn cách đặt câu đúng ngữ pháp. Bạn hãy viết lại từng câu.', updated_at = NOW() WHERE id = 'DN-T08-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi xếp các thẻ từ tiếng Anh ngay ngắn trên mặt bàn đá. Bạn hãy ghép câu đúng thứ tự từ.', updated_at = NOW() WHERE id = 'DN-T08-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{khoa} cần hoàn thiện bản ghi chép gửi cho câu lạc bộ cuối tuần. Bạn hãy giúp {khoa.title} viết đúng câu.', updated_at = NOW() WHERE id = 'DN-T08-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Buổi luyện viết tại chân Tháp Gió giúp nhớ lâu cấu trúc mới. Bạn hãy viết trọn vẹn từng câu mẫu.', updated_at = NOW() WHERE id = 'DN-T08-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bên chiếc bàn tre ở Vườn Sữa, giờ tập viết câu vừa bắt đầu. Bạn hãy ghép câu đúng ngữ pháp.', updated_at = NOW() WHERE id = 'DN-T08-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo đặt tờ nghĩa tiếng Việt làm gợi ý ngay đầu trang vở. Bạn hãy viết câu tiếng Anh tương ứng.', updated_at = NOW() WHERE id = 'DN-T08-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{minh} cẩn thận kiểm tra dấu câu và thứ tự các từ vừa xếp. Bạn hãy cùng {minh} viết lại cho đúng.', updated_at = NOW() WHERE id = 'DN-T08-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới bóng cây râm mát, cả nhóm rèn cách diễn đạt trọn câu. Bạn hãy ghép câu thật mạch lạc.', updated_at = NOW() WHERE id = 'DN-T08-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Những tấm thẻ từ mới đã bày sẵn trên bến gỗ đầu làng. Bạn hãy làm quen với từng thẻ từ.', updated_at = NOW() WHERE id = 'DN-F01-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} mở hộp thẻ hình minh hoạ cho các bạn nhỏ cùng xem. Bạn hãy học kỹ phát âm mỗi từ.', updated_at = NOW() WHERE id = 'DN-F01-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Ánh nắng sớm chiếu rõ từng chữ tiếng Anh trên mặt thẻ giấy. Bạn hãy làm quen hết bộ thẻ này.', updated_at = NOW() WHERE id = 'DN-F01-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trước lúc xuống đò qua sông, cả lớp cùng xem bộ từ mới. Bạn hãy học lần lượt từng tấm thẻ.', updated_at = NOW() WHERE id = 'DN-F01-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới chân Tháp Gió, Mimi mở bộ thẻ từ vựng có kèm hình vẽ. Bạn hãy làm quen với từng từ.', updated_at = NOW() WHERE id = 'DN-F01-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert đọc chậm rãi từng tấm thẻ để cả nhóm nghe thật rõ. Bạn hãy học nghĩa và âm của từ.', updated_at = NOW() WHERE id = 'DN-F01-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Làn gió nhẹ lướt qua dãy thẻ từ trưng bày bên hiên tháp. Bạn hãy học thuộc từng thẻ từ mới.', updated_at = NOW() WHERE id = 'DN-F01-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Storm mang tới những từ vựng đầu tiên của chặng đường hôm nay. Bạn hãy làm quen kỹ từng thẻ.', updated_at = NOW() WHERE id = 'DN-F01-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên thảm cỏ xanh Vườn Sữa, bộ thẻ từ mới đã mở sẵn sàng. Bạn hãy làm quen với từng từ.', updated_at = NOW() WHERE id = 'DN-F01-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo chỉ vào từng tấm thẻ minh hoạ treo cạnh hàng hiên gỗ. Bạn hãy học cách đọc của mỗi từ.', updated_at = NOW() WHERE id = 'DN-F01-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bé {mai} chăm chú nghe tiếng phát âm phát ra từ mỗi tấm thẻ. Bạn hãy cùng {mai} học từng từ mới.', updated_at = NOW() WHERE id = 'DN-F01-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Buổi sáng trong lành ở Vườn Sữa bắt đầu bằng trang thẻ từ vựng. Bạn hãy làm quen trọn bộ thẻ.', updated_at = NOW() WHERE id = 'DN-F01-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Từ phía bên kia bến sông vang lại tiếng gọi từ vựng tiếng Anh. Bạn hãy nghe và chọn đúng từ.', updated_at = NOW() WHERE id = 'DN-F03-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Sương mỏng trên mặt sông che khuất hình dáng người đang gọi đò. Bạn hãy nghe âm rồi tìm đúng chữ.', updated_at = NOW() WHERE id = 'DN-F03-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} lắng tai phân biệt từng từ tiếng Anh vang qua tiếng sóng. Bạn hãy nghe kỹ và chọn đáp án.', updated_at = NOW() WHERE id = 'DN-F03-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên chuyến đò sớm, mỗi từ phát ra đều rõ ràng từng âm tiết. Bạn hãy nghe và chạm đúng từ đó.', updated_at = NOW() WHERE id = 'DN-F03-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Gió từ đỉnh Tháp Gió mang theo âm thanh của từng từ tiếng Anh. Bạn hãy nghe và chọn đúng từ.', updated_at = NOW() WHERE id = 'DN-F03-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi đọc to từng từ vựng từ phía bậc thang đá chân tháp. Bạn hãy nghe kỹ phát âm rồi chọn.', updated_at = NOW() WHERE id = 'DN-F03-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert phát lại âm mẫu chậm rãi để cả nhóm nghe phân biệt. Bạn hãy nghe rõ và tìm từ khớp.', updated_at = NOW() WHERE id = 'DN-F03-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Giữa cánh đồng gió thoáng đãng, tiếng đọc từ vựng ngân vang rất xa. Bạn hãy nghe và chọn từ đúng.', updated_at = NOW() WHERE id = 'DN-F03-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Từ phía rừng trúc cạnh Vườn Sữa vọng ra tiếng đọc từ mới. Bạn hãy nghe kỹ và chọn đúng từ.', updated_at = NOW() WHERE id = 'DN-F03-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo đọc lần lượt từng từ tiếng Anh sau hàng rào tre nhỏ. Bạn hãy nghe phát âm rồi chạm chọn.', updated_at = NOW() WHERE id = 'DN-F03-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{lan} phát âm mẫu từng từ đã học để đố các bạn trong nhóm. Bạn hãy nghe rõ và tìm đúng chữ.', updated_at = NOW() WHERE id = 'DN-F03-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Không gian Vườn Sữa buổi sớm tĩnh lặng giúp nghe rõ từng âm cuối. Bạn hãy nghe và chọn đáp án.', updated_at = NOW() WHERE id = 'DN-F03-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Giữa dòng sông mờ sương, bóng Flippy hiện ra chắn lối đò ngang. Bạn hãy trả lời đúng để mở lối.', updated_at = NOW() WHERE id = 'DN-F06-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Làn sương xám quanh mũi đò bất ngờ dày lên che khuất bến bờ. Bạn hãy bình tĩnh giải từng câu hỏi.', updated_at = NOW() WHERE id = 'DN-F06-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} dừng tay chèo khi thấy bóng lớn đứng lặng trong màn sương. Bạn hãy tiến lên hoá giải màn sương.', updated_at = NOW() WHERE id = 'DN-F06-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Chỉ còn thử thách cuối này là chiếc đò cập bến cù lao sáng sủa. Bạn hãy vận dụng kiến thức đã học.', updated_at = NOW() WHERE id = 'DN-F06-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên bậc thềm Tháp Gió, Owlbert cầm bút đỏ đứng giữa làn sương. Bạn hãy trả lời đúng từng câu hỏi.', updated_at = NOW() WHERE id = 'DN-F06-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Cánh quạt trên đỉnh tháp chậm lại vì màn sương dày kéo ngang qua. Bạn hãy bước tới đẩy lùi màn sương.', updated_at = NOW() WHERE id = 'DN-F06-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi chỉ lên tầng tháp cao nơi bóng Boss đang đứng trầm ngâm. Bạn hãy hoàn thành thử thách cuối bài.', updated_at = NOW() WHERE id = 'DN-F06-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Gió quanh tháp bỗng lặng đi trước câu đố lớn cuối chặng đường. Bạn hãy suy nghĩ kỹ để vượt qua.', updated_at = NOW() WHERE id = 'DN-F06-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Từ sâu trong rặng trúc Vườn Sữa, bóng Linh Trúc hiện giữa màn sương. Bạn hãy tiến lại trả lời câu hỏi.', updated_at = NOW() WHERE id = 'DN-F06-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Cả khu vườn bỗng chìm vào yên ắng khi làn sương trắng tràn qua. Bạn hãy bình tĩnh giải toả màn sương.', updated_at = NOW() WHERE id = 'DN-F06-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo dừng bước trước lối mòn dẫn vào khoảng rừng trúc tĩnh mịch. Bạn hãy vượt qua thử thách cuối cùng.', updated_at = NOW() WHERE id = 'DN-F06-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Ánh nắng ngoài sân đang chờ chiếu rọi qua tán lá trúc rậm rạp. Bạn hãy trả lời chính xác từng câu.', updated_at = NOW() WHERE id = 'DN-F06-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên mặt ghế gỗ của bến đò có mười hai tấm thẻ úp sấp. Bạn hãy lật thẻ và đọc ghép đúng cặp.', updated_at = NOW() WHERE id = 'DN-F08-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} xếp các cặp từ và nghĩa xen kẽ nhau trên bàn trà. Bạn hãy đọc kỹ từng thẻ lật mở.', updated_at = NOW() WHERE id = 'DN-F08-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trong lúc đò xuôi dòng nước êm, cả nhóm mở trò ghép thẻ nhớ từ. Bạn hãy đọc và tìm cặp tương ứng.', updated_at = NOW() WHERE id = 'DN-F08-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{minh} vừa lật mở một thẻ tiếng Anh bên mạn thuyền thoáng gió. Bạn hãy đọc nghĩa để ghép đúng đôi.', updated_at = NOW() WHERE id = 'DN-F08-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên thảm cỏ dưới chân Tháp Gió có đặt mười hai ô thẻ úp. Bạn hãy lật mở và đọc ghép từng cặp.', updated_at = NOW() WHERE id = 'DN-F08-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi xếp gọn bộ thẻ rèn trí nhớ trên phiến đá phẳng đầu sân. Bạn hãy đọc kỹ từ và nghĩa tiếng Việt.', updated_at = NOW() WHERE id = 'DN-F08-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert khích lệ cả lớp ghi nhớ vị trí từng tấm thẻ vừa mở. Bạn hãy đọc nhẩm để nối đúng sáu cặp.', updated_at = NOW() WHERE id = 'DN-F08-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Làn gió nhẹ khẽ lay các mép thẻ giấy đặt trên bàn học nhóm. Bạn hãy đọc và ghép trọn bộ thẻ.', updated_at = NOW() WHERE id = 'DN-F08-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Giữa bãi cỏ xanh Vườn Sữa, mười hai tấm thẻ đã xếp thành hàng. Bạn hãy lật thẻ và đọc ghép đúng cặp.', updated_at = NOW() WHERE id = 'DN-F08-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo bày bộ thẻ ghép đôi bên hiên nhà rợp bóng cây mát. Bạn hãy đọc kỹ từng từ khi thẻ mở.', updated_at = NOW() WHERE id = 'DN-F08-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bé {mai} hào hứng tìm thẻ nghĩa tiếng Việt khớp với từ tiếng Anh. Bạn hãy cùng {mai} đọc và ghép cặp.', updated_at = NOW() WHERE id = 'DN-F08-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Buổi học chiều ở Vườn Sữa thêm sinh động nhờ trò lật thẻ từ. Bạn hãy đọc cẩn thận để nối đúng đôi.', updated_at = NOW() WHERE id = 'DN-F08-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Chiếc đò nhỏ bên bến sông đang chờ xếp đủ các thẻ từ tạo câu. Bạn hãy ghép câu cho đò sang bờ.', updated_at = NOW() WHERE id = 'DN-F09-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} nhắc trên bến gỗ có lẫn vài tấm thẻ từ gây nhiễu. Bạn hãy chọn đúng từ để ghép câu.', updated_at = NOW() WHERE id = 'DN-F09-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mỗi câu tiếng Anh hoàn chỉnh giúp con đò tiến thêm một quãng sông. Bạn hãy ghép câu đúng thứ tự.', updated_at = NOW() WHERE id = 'DN-F09-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{lan} đứng trên bến đọc nghĩa tiếng Việt để gợi ý cấu trúc câu. Bạn hãy cùng {lan} ghép câu lên đò.', updated_at = NOW() WHERE id = 'DN-F09-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bên con kênh nhỏ dẫn qua cánh đồng Tháp Gió có chiếc đò chở chữ. Bạn hãy ghép câu đúng ngữ pháp.', updated_at = NOW() WHERE id = 'DN-F09-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Gió thổi mang thêm hai từ nhiễu lẫn vào hàng thẻ trên bến đá. Bạn hãy chọn lọc và ghép câu đúng.', updated_at = NOW() WHERE id = 'DN-F09-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert để sẵn bảng công thức ngữ pháp phòng khi cần tra cứu lại. Bạn hãy ghép câu thật chuẩn xác.', updated_at = NOW() WHERE id = 'DN-F09-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi đứng bên bờ kênh đón từng chuyến đò chở câu hoàn chỉnh. Bạn hãy xếp thẻ để ghép câu trọn vẹn.', updated_at = NOW() WHERE id = 'DN-F09-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bên bến nước cạnh Vườn Sữa, chiếc đò gỗ đã sẵn sàng đón thẻ chữ. Bạn hãy ghép câu theo đúng thứ tự.', updated_at = NOW() WHERE id = 'DN-F09-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo xếp các thẻ từ tiếng Anh trên cầu ván nhỏ ven bờ suối. Bạn hãy chọn đúng thẻ để ghép câu.', updated_at = NOW() WHERE id = 'DN-F09-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{minh} đọc kỹ câu tiếng Việt trước khi chạm chọn từ đầu tiên lên đò. Bạn hãy cùng {minh} ghép câu đúng.', updated_at = NOW() WHERE id = 'DN-F09-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dòng nước trong vắt bên vườn trúc đưa con đò chữ trôi nhẹ nhàng. Bạn hãy hoàn thành việc ghép câu.', updated_at = NOW() WHERE id = 'DN-F09-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên bến gỗ, các chữ cái trên bảng hiệu đã rời nhau. Bạn hãy viết lại đúng từng từ.', updated_at = NOW() WHERE id = 'DN-F02-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} chuẩn bị sổ ghi tên hành khách sang sông. Bạn hãy giúp {ong_tu.title} viết đúng chính tả.', updated_at = NOW() WHERE id = 'DN-F02-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Sương sớm làm mờ nét phấn trên cọc bến đò. Bạn hãy chạm chữ cái để viết lại từ.', updated_at = NOW() WHERE id = 'DN-F02-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trước giờ đò rời bến, thẻ tên hành lý còn thiếu chữ. Bạn hãy viết tiếp cho trọn vẹn.', updated_at = NOW() WHERE id = 'DN-F02-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Gió mạnh dưới chân Tháp Gió làm xáo trộn các thẻ chữ. Bạn hãy viết lại từng từ cho đúng.', updated_at = NOW() WHERE id = 'DN-F02-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi nhặt lại những chữ cái rơi trên thảm cỏ xanh. Bạn hãy ghép chữ để viết đúng từ.', updated_at = NOW() WHERE id = 'DN-F02-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert đặt xấp thẻ chính tả ngay ngắn trên bàn gỗ. Bạn hãy nghe âm rồi viết lại từ.', updated_at = NOW() WHERE id = 'DN-F02-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên cánh đồng gió, bảng chỉ dẫn bị phai mất vài nét. Bạn hãy viết lại các từ còn thiếu.', updated_at = NOW() WHERE id = 'DN-F02-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trong sân Vườn Sữa, các thẻ chữ gỗ nằm xen kẽ nhau. Bạn hãy sắp chữ để viết đúng từ.', updated_at = NOW() WHERE id = 'DN-F02-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo bày bộ chữ cái bên hiên nhà mái ngói đỏ. Bạn hãy nghe phát âm rồi viết lại từ.', updated_at = NOW() WHERE id = 'DN-F02-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bé {mai} đang tập đánh vần những từ tiếng Anh đầu tiên. Bạn hãy cùng {mai} viết đúng chính tả.', updated_at = NOW() WHERE id = 'DN-F02-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên lối nhỏ cạnh rừng trúc có treo bảng từ mới. Bạn hãy chạm từng chữ để viết đúng từ.', updated_at = NOW() WHERE id = 'DN-F02-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Chiếc đò ngang đã ghé sát bậc gỗ bên bờ sông. Bạn hãy nghe mẫu rồi nói rõ từng câu.', updated_at = NOW() WHERE id = 'DN-F04-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Sương mỏng còn giăng nhẹ trên mặt nước đầu bến đò. Bạn hãy nói to câu mẫu theo nhịp đếm.', updated_at = NOW() WHERE id = 'DN-F04-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} đứng giữ chèo và lắng nghe tiếng học bài buổi sáng. Bạn hãy nói lại từng câu thật rõ.', updated_at = NOW() WHERE id = 'DN-F04-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bên bến sông yên ả, tiếng đọc bài vang đi rất xa. Bạn hãy nghe kỹ rồi nói theo mẫu.', updated_at = NOW() WHERE id = 'DN-F04-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Cánh quạt lớn trên đỉnh Tháp Gió quay đều trong nắng sớm. Bạn hãy nghe mẫu rồi nói rõ câu.', updated_at = NOW() WHERE id = 'DN-F04-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi và Owlbert ngồi dưới chân tháp lắng nghe giờ luyện âm. Bạn hãy nói lại câu tiếng Anh.', updated_at = NOW() WHERE id = 'DN-F04-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Gió đồng thổi mát rượi qua lối mòn lát đá dưới tháp. Bạn hãy theo nhịp đếm và nói to.', updated_at = NOW() WHERE id = 'DN-F04-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Storm dừng cánh bên hiên tháp để nghe phát âm của lớp. Bạn hãy nói rõ ràng từng từ một.', updated_at = NOW() WHERE id = 'DN-F04-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dòng suối nhỏ bên Vườn Sữa chảy róc rách qua mấy phiến đá. Bạn hãy nói rõ câu theo mẫu.', updated_at = NOW() WHERE id = 'DN-F04-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo đứng chờ bên cầu tre nhỏ dẫn vào rừng trúc. Bạn hãy nghe câu mẫu rồi nói lại.', updated_at = NOW() WHERE id = 'DN-F04-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Buổi sáng trong vườn cây yên tĩnh, tiếng chim hót rất khẽ. Bạn hãy nói to từng từ tiếng Anh.', updated_at = NOW() WHERE id = 'DN-F04-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{lan} đang tập phát âm mẫu câu mới trước hiên nhà. Bạn hãy cùng {lan} nói lại thật chuẩn.', updated_at = NOW() WHERE id = 'DN-F04-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Làn sương sớm trên bến đò che khuất vài chữ trong trang sách. Bạn hãy nghe và đọc lại đoạn văn.', updated_at = NOW() WHERE id = 'DN-F05-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} mở tờ thông báo mới dán bên nhà chờ bến sông. Bạn hãy tìm chữ ẩn và đọc hết bài.', updated_at = NOW() WHERE id = 'DN-F05-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mặt sông buổi sớm bảng lảng sương mù làm mờ mấy từ khoá. Bạn hãy chạm mở sương rồi đọc bài.', updated_at = NOW() WHERE id = 'DN-F05-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên chuyến đò sang cù lao có sẵn một mẩu chuyện ngắn. Bạn hãy mở các ô chữ và đọc kỹ.', updated_at = NOW() WHERE id = 'DN-F05-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mây mù bay ngang Tháp Gió che mất vài từ trong trang vở. Bạn hãy tìm từ khoá và đọc bài.', updated_at = NOW() WHERE id = 'DN-F05-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert đánh dấu những chỗ còn mờ sương trong bài văn ngắn. Bạn hãy mở hết chữ rồi đọc lại.', updated_at = NOW() WHERE id = 'DN-F05-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi giữ trang sách không bị gió lật trên bàn đá ngoài sân. Bạn hãy chạm ô sương và đọc hiểu.', updated_at = NOW() WHERE id = 'DN-F05-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới bóng Tháp Gió, câu chuyện nhỏ còn ẩn mấy từ quan trọng. Bạn hãy mở từng ô và đọc bài.', updated_at = NOW() WHERE id = 'DN-F05-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Sương mai ở Vườn Sữa vương nhẹ trên tấm bảng gỗ đầu vườn. Bạn hãy mở từ khoá và đọc bài.', updated_at = NOW() WHERE id = 'DN-F05-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo đặt trang truyện ngắn bên khóm trúc xanh đầu ngõ. Bạn hãy chạm mở ô sương rồi đọc kỹ.', updated_at = NOW() WHERE id = 'DN-F05-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{minh} đang tìm lại những từ vựng bị mờ trong sổ tay học tập. Bạn hãy giúp {minh} đọc trọn đoạn văn.', updated_at = NOW() WHERE id = 'DN-F05-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Ánh nắng sớm dần chiếu qua tán cây xanh mát trong vườn. Bạn hãy mở hết các từ và đọc hiểu.', updated_at = NOW() WHERE id = 'DN-F05-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Một chiếc ghe hàng vừa cập sát bến gỗ đầu làng. Bạn hãy nghe khách dặn và chọn đúng giỏ.', updated_at = NOW() WHERE id = 'DN-F07-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Khách đi đò nhờ chọn mấy món quà quê mang sang cù lao. Bạn hãy nghe kỹ số lượng từng món.', updated_at = NOW() WHERE id = 'DN-F07-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Buổi sớm trên bến sông, tiếng gọi hàng vang lên rộn rã. Bạn hãy nghe đơn hàng và chọn giỏ.', updated_at = NOW() WHERE id = 'DN-F07-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} phụ xếp các giỏ trái cây gọn gàng trên mũi đò. Bạn hãy nghe rõ tên món và số đếm.', updated_at = NOW() WHERE id = 'DN-F07-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới chân Tháp Gió có mở một quầy nông sản nhỏ buổi sáng. Bạn hãy nghe khách đặt và chọn giỏ.', updated_at = NOW() WHERE id = 'DN-F07-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi xếp bốn chiếc giỏ mây ngay ngắn trên mặt bàn gỗ. Bạn hãy nghe số lượng rồi chọn đúng giỏ.', updated_at = NOW() WHERE id = 'DN-F07-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert cẩn thận kiểm lại từng món đồ trong phiếu đặt hàng. Bạn hãy nghe kỹ tên món và số lượng.', updated_at = NOW() WHERE id = 'DN-F07-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Làn gió mát mang theo lời gọi món của khách qua sân tháp. Bạn hãy nghe rõ và chọn giỏ hàng.', updated_at = NOW() WHERE id = 'DN-F07-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trong sân Vườn Sữa, các giỏ quà nông trại đã bày sẵn sàng. Bạn hãy nghe khách đặt rồi chọn giỏ.', updated_at = NOW() WHERE id = 'DN-F07-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo đặt bốn giỏ tre cạnh lối đi rợp bóng trúc xanh. Bạn hãy nghe kỹ số đếm của từng món.', updated_at = NOW() WHERE id = 'DN-F07-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{lan} đang phụ thu xếp nông sản sạch cho buổi chợ sáng. Bạn hãy nghe đơn hàng để lấy đúng giỏ.', updated_at = NOW() WHERE id = 'DN-F07-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Nắng lên ấm áp khắp khoảng sân gạch trước hiên Vườn Sữa. Bạn hãy nghe rõ lời dặn và chọn giỏ.', updated_at = NOW() WHERE id = 'DN-F07-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} ngồi bên bến gỗ trò chuyện thân mật cùng khách qua đò. Bạn hãy nghe và trả lời câu hỏi.', updated_at = NOW() WHERE id = 'DN-F10-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Chiếc đò ngang trôi êm ả giữa dòng nước sông hiền hoà. Bạn hãy trả lời câu hỏi bằng tiếng Anh.', updated_at = NOW() WHERE id = 'DN-F10-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên bến sông buổi sáng, mọi người gặp nhau đều hỏi thăm lễ phép. Bạn hãy nói câu trả lời phù hợp.', updated_at = NOW() WHERE id = 'DN-F10-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{tom} đứng bên cầu tàu ôn lại mẫu hội thoại ngắn cùng học sinh. Bạn hãy trả lời {tom.title} thật rõ ràng.', updated_at = NOW() WHERE id = 'DN-F10-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới bóng cánh quạt Tháp Gió, cả nhóm cùng luyện đối đáp ngắn. Bạn hãy nghe và trả lời câu hỏi.', updated_at = NOW() WHERE id = 'DN-F10-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi và Owlbert đặt câu hỏi ôn bài dưới hiên tháp đá. Bạn hãy nói câu trả lời thật rõ ràng.', updated_at = NOW() WHERE id = 'DN-F10-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Gió chiều thổi nhẹ qua dãy ghế gỗ ngoài sân Tháp Gió. Bạn hãy trả lời từng câu hỏi tiếng Anh.', updated_at = NOW() WHERE id = 'DN-F10-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{khoa} ghé thăm câu lạc bộ và bắt chuyện bằng câu hỏi quen thuộc. Bạn hãy trả lời {khoa.title} theo gợi ý.', updated_at = NOW() WHERE id = 'DN-F10-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Giữa Vườn Sữa yên bình, Bamboo mở đầu buổi trò chuyện buổi sáng. Bạn hãy nghe và trả lời câu hỏi.', updated_at = NOW() WHERE id = 'DN-F10-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bên rặng trúc xanh, {lan} và {minh} đang tập hỏi đáp theo cặp. Bạn hãy nói câu trả lời phù hợp.', updated_at = NOW() WHERE id = 'DN-F10-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trước hiên nhà mái đỏ, không khí buổi học nhóm thật ấm cúng. Bạn hãy trả lời từng câu bằng tiếng Anh.', updated_at = NOW() WHERE id = 'DN-F10-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bé {mai} mỉm cười đặt một câu hỏi nhỏ về bài học hôm nay. Bạn hãy trả lời {mai} thật lễ phép.', updated_at = NOW() WHERE id = 'DN-F10-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên bàn gỗ ở bến đò có đặt một xấp thẻ câu ngắn. Bạn hãy đọc kỹ rồi chọn Đúng hoặc Sai.', updated_at = NOW() WHERE id = 'DN-F11-BD-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{ong_tu} nhờ kiểm tra lại mấy dòng ghi chú trước giờ xuất bến. Bạn hãy đọc từng câu trên thẻ.', updated_at = NOW() WHERE id = 'DN-F11-BD-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Gió sông thổi mát qua mái hiên nhà chờ bên Bến Đò. Bạn hãy đọc cẩn thận để phân biệt đúng sai.', updated_at = NOW() WHERE id = 'DN-F11-BD-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{lan} cầm xấp thẻ ôn tập ngồi đợi chuyến đò sang cù lao. Bạn hãy cùng {lan} đọc và kiểm tra câu.', updated_at = NOW() WHERE id = 'DN-F11-BD-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Owlbert đặt xấp thẻ kiểm tra kiến thức ngay dưới chân Tháp Gió. Bạn hãy đọc câu rồi chọn đáp án.', updated_at = NOW() WHERE id = 'DN-F11-TG-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mimi lật từng tấm thẻ nhỏ in sẵn một câu tiếng Anh ngắn. Bạn hãy đọc kỹ nghĩa của từng câu.', updated_at = NOW() WHERE id = 'DN-F11-TG-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên sân gạch Tháp Gió, buổi ôn bài diễn ra rất trật tự. Bạn hãy đọc và nhận biết câu đúng sai.', updated_at = NOW() WHERE id = 'DN-F11-TG-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Storm mang tới những tấm thẻ tổng hợp từ vựng vừa học xong. Bạn hãy đọc kỹ từng chữ trên thẻ.', updated_at = NOW() WHERE id = 'DN-F11-TG-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới bóng mát Vườn Sữa, xấp thẻ câu hỏi đã xếp ngay ngắn. Bạn hãy đọc từng thẻ để chọn đáp án.', updated_at = NOW() WHERE id = 'DN-F11-VS-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bamboo đặt bộ thẻ Đúng Sai lên chiếc chõng tre bên vườn trúc. Bạn hãy đọc kỹ câu tiếng Anh.', updated_at = NOW() WHERE id = 'DN-F11-VS-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{minh} đang rà lại từng câu nhận định trong phiếu bài tập nhỏ. Bạn hãy cùng {minh} đọc và chọn đúng sai.', updated_at = NOW() WHERE id = 'DN-F11-VS-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Buổi chiều ở Vườn Sữa nắng dịu và yên ả khắp lối vườn. Bạn hãy đọc kỹ từng câu rồi trả lời.', updated_at = NOW() WHERE id = 'DN-F11-VS-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Sáng sớm trên Rẫy Mầm, những luống hoa non còn ướt sương mai. Bạn hãy bắt đầu bài học hôm nay.', updated_at = NOW() WHERE id = 'DN-OPEN-RM-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Paddy đội nón lá đi dọc lối nhỏ giữa cánh đồng hoa đầy nắng. Bạn hãy cùng Paddy mở bài học mới.', updated_at = NOW() WHERE id = 'DN-OPEN-RM-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Chòi học tập đầu rẫy đã mở cửa đón các bạn học sinh tới lớp. Bạn hãy hoàn thành từng màn học.', updated_at = NOW() WHERE id = 'DN-OPEN-RM-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Hương hoa thơm dịu lan toả khắp các luống cây xanh trên Rẫy Mầm. Bạn hãy bước vào bài học thật vui.', updated_at = NOW() WHERE id = 'DN-OPEN-RM-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới tán Rừng Tràm xanh mát, ánh nắng sớm xuyên qua từng kẽ lá. Bạn hãy bắt đầu bài học hôm nay.', updated_at = NOW() WHERE id = 'DN-OPEN-RT-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Foxie dẫn đường qua chiếc cầu ván nhỏ bắc ngang dòng kênh tràm. Bạn hãy hoàn thành các màn của bài.', updated_at = NOW() WHERE id = 'DN-OPEN-RT-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mặt nước phẳng lặng trong rừng tràm soi bóng những đàn chim trắng. Bạn hãy tự tin bước vào bài học mới.', updated_at = NOW() WHERE id = 'DN-OPEN-RT-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trạm gác nhỏ bên bìa Rừng Tràm đã sẵn sàng cho giờ học buổi sáng. Bạn hãy vượt qua từng thử thách.', updated_at = NOW() WHERE id = 'DN-OPEN-RT-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên chiếc bàn gỗ ở chòi rẫy có bày bộ thẻ hình đầy màu sắc. Bạn hãy làm quen với từng từ.', updated_at = NOW() WHERE id = 'DN-F01-RM-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Paddy xếp ngay ngắn các tấm thẻ từ mới cạnh giỏ hoa tươi. Bạn hãy học cách đọc của mỗi từ.', updated_at = NOW() WHERE id = 'DN-F01-RM-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bé {mai} ngắm nhìn từng bức tranh nhỏ in rõ trên tấm thẻ học. Bạn hãy cùng {mai} học từng từ mới.', updated_at = NOW() WHERE id = 'DN-F01-RM-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Nắng vàng chiếu ấm hiên chòi Rẫy Mầm trong giờ mở đầu bài học. Bạn hãy làm quen trọn bộ từ vựng.', updated_at = NOW() WHERE id = 'DN-F01-RM-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bên hiên trạm gác Rừng Tràm, bộ thẻ tranh con vật đã mở sẵn. Bạn hãy làm quen với từng thẻ từ.', updated_at = NOW() WHERE id = 'DN-F01-RT-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Foxie đặt từng tấm thẻ minh hoạ lên mặt bàn đá dưới tán cây. Bạn hãy học nghĩa và âm của từ.', updated_at = NOW() WHERE id = 'DN-F01-RT-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{lan} đọc chậm từng thẻ từ mới giữa không gian rừng tràm yên ả. Bạn hãy cùng {lan} học từng từ.', updated_at = NOW() WHERE id = 'DN-F01-RT-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Tiếng gió lướt nhẹ qua ngọn tràm hoà cùng tiếng đọc bài đầu giờ. Bạn hãy làm quen kỹ từng tấm thẻ.', updated_at = NOW() WHERE id = 'DN-F01-RT-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Các thẻ chữ cái gỗ trên bàn học Rẫy Mầm đang nằm rời nhau. Bạn hãy ghép chữ để viết đúng từ.', updated_at = NOW() WHERE id = 'DN-F02-RM-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Paddy muốn ghi tên từng loài hoa lên tấm biển nhỏ đầu luống. Bạn hãy giúp Paddy viết đúng chính tả.', updated_at = NOW() WHERE id = 'DN-F02-RM-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{minh} đang xếp lại những chữ cái đầu tiên của từ vựng hôm nay. Bạn hãy cùng {minh} viết lại từng từ.', updated_at = NOW() WHERE id = 'DN-F02-RM-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Làn gió đồng khẽ làm xô lệch mấy con chữ trên bảng ghép từ. Bạn hãy chạm chữ cái để viết đúng.', updated_at = NOW() WHERE id = 'DN-F02-RM-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên tấm bảng gỗ đầu lối mòn Rừng Tràm còn khuyết vài chữ cái. Bạn hãy ghép chữ để viết lại từ.', updated_at = NOW() WHERE id = 'DN-F02-RT-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Foxie bày các thẻ chữ cái ngay ngắn trên mặt ghế dài trước trạm. Bạn hãy nghe âm rồi viết đúng từ.', updated_at = NOW() WHERE id = 'DN-F02-RT-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{lan} cẩn thận kiểm tra từng chữ cái trong cuốn sổ ghi chép rừng. Bạn hãy cùng {lan} viết đúng chính tả.', updated_at = NOW() WHERE id = 'DN-F02-RT-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Ánh nắng xuyên qua tán tràm chiếu sáng rõ các ô chữ trên bàn. Bạn hãy chạm từng chữ để viết từ.', updated_at = NOW() WHERE id = 'DN-F02-RT-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Từ phía luống hoa đầu Rẫy Mầm vang lên tiếng đọc từ tiếng Anh. Bạn hãy nghe kỹ và chọn đúng từ.', updated_at = NOW() WHERE id = 'DN-F03-RM-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Paddy đọc to từng từ vựng để cả nhóm nhận biết qua âm thanh. Bạn hãy nghe phát âm rồi chạm chọn.', updated_at = NOW() WHERE id = 'DN-F03-RM-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Buổi sáng trên rẫy hoa thanh vắng nên từng âm đọc nghe rất rõ. Bạn hãy nghe và tìm đúng từ đó.', updated_at = NOW() WHERE id = 'DN-F03-RM-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bé {mai} lắng tai nghe tiếng phát âm mẫu vang lên từ chiếc loa nhỏ. Bạn hãy nghe rõ rồi chọn đáp án.', updated_at = NOW() WHERE id = 'DN-F03-RM-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Giữa Rừng Tràm tĩnh mịch, tiếng đọc từ mới ngân vang rất trong trẻo. Bạn hãy nghe và chọn đúng từ.', updated_at = NOW() WHERE id = 'DN-F03-RT-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Foxie phát âm mẫu từng từ tiếng Anh từ phía bên kia cầu gỗ. Bạn hãy nghe kỹ rồi chọn đáp án.', updated_at = NOW() WHERE id = 'DN-F03-RT-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{minh} chú ý phân biệt từng âm đầu của các từ vựng vừa học. Bạn hãy cùng {minh} nghe và chạm đúng từ.', updated_at = NOW() WHERE id = 'DN-F03-RT-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Mặt nước kênh tràm lặng sóng giúp giọng đọc truyền đi thật rõ ràng. Bạn hãy nghe âm và tìm đúng chữ.', updated_at = NOW() WHERE id = 'DN-F03-RT-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Lối gạch nhỏ dẫn qua luống mầm xanh đang chờ tiếng đọc bài vang lên. Bạn hãy nghe mẫu rồi nói rõ.', updated_at = NOW() WHERE id = 'DN-F04-RM-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Paddy đứng bên bờ rẫy mỉm cười lắng nghe các bạn nhỏ luyện phát âm. Bạn hãy nói lại từng từ theo mẫu.', updated_at = NOW() WHERE id = 'DN-F04-RM-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Không khí trong lành trên Rẫy Mầm giúp giọng đọc thêm vang và sáng. Bạn hãy nói to câu tiếng Anh.', updated_at = NOW() WHERE id = 'DN-F04-RM-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{lan} đếm nhịp chậm rãi để cả nhóm cùng đọc đồng thanh cho đều. Bạn hãy nói rõ ràng từng từ một.', updated_at = NOW() WHERE id = 'DN-F04-RM-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Chiếc cầu gỗ bắc qua dòng nước Rừng Tràm nối liền hai bờ cỏ xanh. Bạn hãy nghe mẫu rồi nói theo.', updated_at = NOW() WHERE id = 'DN-F04-RT-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Foxie dừng chân bên gốc tràm cổ thụ để nghe bạn tập phát âm. Bạn hãy nói rõ từng từ tiếng Anh.', updated_at = NOW() WHERE id = 'DN-F04-RT-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới vòm lá tràm rợp mát, tiếng học bài buổi sáng vang lên rành mạch. Bạn hãy nói lại đúng theo mẫu.', updated_at = NOW() WHERE id = 'DN-F04-RT-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bé {mai} mạnh dạn đọc to từ mới trước sự khích lệ của cả lớp. Bạn hãy cùng {mai} nói thật rõ chữ.', updated_at = NOW() WHERE id = 'DN-F04-RT-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Cuối cánh đồng Rẫy Mầm, Sprout còn nép mình sau làn sương trắng mỏng. Bạn hãy trả lời đúng để giải sương.', updated_at = NOW() WHERE id = 'DN-F06-RM-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Một dải sương sớm che khuất những mầm cây non vừa nhú đầu luống. Bạn hãy bình tĩnh vượt qua câu hỏi.', updated_at = NOW() WHERE id = 'DN-F06-RM-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Paddy chỉ về phía khoảng rẫy mờ sương đang chờ ánh nắng chiếu tới. Bạn hãy hoàn thành thử thách cuối bài.', updated_at = NOW() WHERE id = 'DN-F06-RM-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Những từ vựng vừa học trên rẫy sẽ giúp mở lối qua màn sương này. Bạn hãy suy nghĩ và chọn đúng.', updated_at = NOW() WHERE id = 'DN-F06-RM-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Giữa lối mòn Rừng Tràm, Leo đứng trầm ngâm sau lớp sương mù dày. Bạn hãy trả lời đúng các câu hỏi.', updated_at = NOW() WHERE id = 'DN-F06-RT-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Làn sương trắng phủ ngang mặt kênh làm lối về trạm gác mờ đi. Bạn hãy vận dụng bài học để mở lối.', updated_at = NOW() WHERE id = 'DN-F06-RT-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Foxie dừng bước khi thấy bóng Boss hiện ra bên phiến đá phủ sương. Bạn hãy bình tĩnh giải trọn màn cuối.', updated_at = NOW() WHERE id = 'DN-F06-RT-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Ánh nắng trên ngọn tràm sắp chiếu thông suốt con đường nhỏ trong rừng. Bạn hãy hoàn thành thử thách này.', updated_at = NOW() WHERE id = 'DN-F06-RT-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên tấm chiếu cói trong chòi Rẫy Mầm có mười hai thẻ hình úp sấp. Bạn hãy lật thẻ và đọc ghép cặp.', updated_at = NOW() WHERE id = 'DN-F08-RM-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Paddy trộn đều các thẻ từ tiếng Anh cùng thẻ nghĩa tương ứng. Bạn hãy đọc kỹ từng thẻ vừa mở.', updated_at = NOW() WHERE id = 'DN-F08-RM-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Bé {mai} chăm chú nhớ vị trí các bức tranh màu sắc trên mặt bàn. Bạn hãy cùng {mai} đọc và nối đúng đôi.', updated_at = NOW() WHERE id = 'DN-F08-RM-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Giờ ôn bài buổi chiều trên rẫy hoa diễn ra thật vui và trật tự. Bạn hãy đọc và ghép đủ sáu cặp.', updated_at = NOW() WHERE id = 'DN-F08-RM-04' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Trên mặt bàn gỗ trước trạm Rừng Tràm có xếp mười hai tấm thẻ úp. Bạn hãy lật mở và đọc ghép cặp.', updated_at = NOW() WHERE id = 'DN-F08-RT-01' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Foxie đặt các cặp thẻ con vật và tên tiếng Anh nằm xen kẽ nhau. Bạn hãy đọc kỹ để tìm đúng đôi.', updated_at = NOW() WHERE id = 'DN-F08-RT-02' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = '{minh} vừa mở được hai tấm thẻ trùng khớp ngay lượt lật đầu tiên. Bạn hãy cùng {minh} đọc hết bộ thẻ.', updated_at = NOW() WHERE id = 'DN-F08-RT-03' AND status = 'draft' AND updated_by IS NULL;
UPDATE screen_intro SET text_vi = 'Dưới bóng mát tán rừng tràm, trò chơi lật thẻ giúp nhớ từ rất lâu. Bạn hãy đọc cẩn thận từng tấm thẻ.', updated_at = NOW() WHERE id = 'DN-F08-RT-04' AND status = 'draft' AND updated_by IS NULL;

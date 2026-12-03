/**
 * 156 câu dẫn bản nháp (status = 'draft') cho Hệ thống Màn học Đợt 3 (STD-STORY-VOICE v2.0).
 * 13 mã (OPEN + 7 T + 5 F) × 3 vùng (BD, TG, VS) × 4 câu = 156 dòng.
 * Giọng sách giáo khoa tiểu học thập niên 1990: ngôi thứ ba, mỗi câu ≤ 15 chữ,
 * cả lời dẫn ≤ 25 chữ, câu cuối bắt đầu bằng "Bạn hãy ", không từ đệm, không dấu "!".
 */

export const P3_INTRO_CODES = [
  'OPEN',
  'T-01', 'T-02', 'T-04', 'T-05', 'T-06', 'T-07', 'T-08',
  'F-01', 'F-03', 'F-06', 'F-08', 'F-09',
];

export const P3_INTRO_REGIONS = ['BD', 'TG', 'VS'];

const RAW_INTROS = {
  OPEN: {
    BD: [
      'Sương sớm phủ mờ bến gỗ ven sông. Bạn hãy cùng {ong_tu} mở đường cho chuyến đò sáng nay.',
      'Mặt nước đầu bến lặng tờ dưới làn sương trắng. Bạn hãy hoàn thành bài học để đò rời bến.',
      'Hành khách đã đứng chờ bên bến sông sang cù lao. Bạn hãy bắt đầu bài học thật chăm chỉ.',
      'Tiếng mái chèo khua nhẹ bên Bến Đò buổi sớm. Bạn hãy vượt qua từng màn học hôm nay.',
    ],
    TG: [
      'Gió sớm thổi qua cánh đồng dưới chân Tháp Gió. Bạn hãy cùng Mimi và Owlbert bước vào bài học.',
      'Những cánh quạt lớn đang chờ làn gió trong lành. Bạn hãy hoàn thành bài học để xua màn sương.',
      'Storm bay một vòng quanh đỉnh Tháp Gió báo tin sương về. Bạn hãy bắt đầu hành trình học tập.',
      'Dưới chân Tháp Gió, các bạn nhỏ đã tập trung đông đủ. Bạn hãy chinh phục trọn vẹn các màn học.',
    ],
    VS: [
      'Buổi sáng trên cù lao, sương mỏng còn vương quanh Vườn Sữa. Bạn hãy bước vào bài học hôm nay.',
      'Đàn gà con ríu rít kiếm ăn bên lối nhỏ đầu vườn. Bạn hãy hoàn thành các phần của bài học.',
      'Rặng trúc xanh cạnh Vườn Sữa đứng yên trong nắng mai. Bạn hãy bình tĩnh vượt qua từng thử thách.',
      'Bamboo đã mở sẵn cổng gỗ đón các bạn học sinh. Bạn hãy bắt đầu bài học mới thật tự tin.',
    ],
  },

  'T-01': {
    BD: [
      'Trên bến gỗ đầu sông, bảng từ vựng mới đã treo ngay ngắn. Bạn hãy làm quen với từng từ.',
      '{ong_tu} đặt cuốn sổ từ vựng lên mặt bàn tre bên bến. Bạn hãy học kỹ nghĩa và cách đọc.',
      'Sương sớm trên sông đang tan dần theo nắng mai. Bạn hãy học thuộc những từ mới đầu tiên.',
      'Trước khi chiếc đò nhổ neo sang sông, lớp học nhỏ bắt đầu. Bạn hãy làm quen bộ từ hôm nay.',
    ],
    TG: [
      'Dưới chân Tháp Gió, bảng từ vựng đặt ngay đầu lối đá. Bạn hãy làm quen với từng từ mới.',
      'Owlbert mở trang sách đầu tiên dưới mái hiên tháp gió. Bạn hãy học cách đọc và nghĩa của từ.',
      'Làn gió mát trên cánh đồng giúp buổi học thêm tỉnh táo. Bạn hãy học kỹ các từ vựng mới.',
      'Mimi xếp ngay ngắn các tấm thẻ từ vựng trên mặt bàn. Bạn hãy làm quen lần lượt từng từ.',
    ],
    VS: [
      'Giữa Vườn Sữa xanh mát, giờ học từ vựng buổi sáng đã bắt đầu. Bạn hãy làm quen với từng từ.',
      'Bamboo treo bảng từ mới bên hàng hiên cạnh rừng trúc. Bạn hãy học cách phát âm của từng từ.',
      'Nắng sớm chiếu sáng trang vở mới mở trên chiếc bàn gỗ. Bạn hãy học kỹ nghĩa từng từ vựng.',
      '{lan} chuẩn bị sẵn bộ từ mới của bài học hôm nay. Bạn hãy cùng {lan} làm quen từng từ.',
    ],
  },

  'T-02': {
    BD: [
      'Gió sông thổi nhẹ qua xấp thẻ đặt trên mũi đò. Bạn hãy lật thẻ và học kỹ từng từ.',
      '{ong_tu} xếp gọn các tấm thẻ từ vựng bên khung cửa sổ đò. Bạn hãy làm quen lại nghĩa của từ.',
      'Mặt nước sông buổi sáng lấp lánh ánh nắng vàng dịu. Bạn hãy đoán nghĩa rồi học chắc từng thẻ.',
      'Trong lúc đợi khách lên đò, {minh} mở xấp thẻ ôn tập. Bạn hãy cùng {minh} học từng thẻ từ.',
    ],
    TG: [
      'Cánh quạt Tháp Gió quay đều trên nền trời buổi sáng. Bạn hãy lật thẻ và học lại từng từ.',
      'Mimi đặt xấp thẻ hai mặt lên chiếc ghế đá chân tháp. Bạn hãy làm quen nghĩa sau mỗi tấm thẻ.',
      'Owlbert cất nghĩa tiếng Việt ở mặt sau của từng thẻ giấy. Bạn hãy lật xem và học thật kỹ.',
      'Storm xếp các tấm thẻ ngay ngắn trên thảm cỏ xanh. Bạn hãy học thuộc từng từ qua mỗi lượt lật.',
    ],
    VS: [
      'Dưới bóng trúc mát rượi ở Vườn Sữa có sẵn xấp thẻ từ. Bạn hãy lật thẻ và học từng từ.',
      'Bamboo chuẩn bị bộ thẻ ôn tập đặt trên chiếc bàn mây. Bạn hãy làm quen lại phát âm mỗi từ.',
      'Không gian Vườn Sữa yên tĩnh rất hợp cho giờ ôn từ vựng. Bạn hãy học kỹ nghĩa trên từng thẻ.',
      'Bé {mai} chăm chú lật xem từng tấm thẻ hình trước hiên nhà. Bạn hãy cùng {mai} học hết xấp thẻ.',
    ],
  },

  'T-04': {
    BD: [
      'Chuyến đò ngang trôi chậm rãi giữa đôi bờ sông rộng. Bạn hãy đọc kỹ đoạn văn và trả lời.',
      '{ong_tu} đưa cho cả nhóm một mẩu chuyện nhỏ về vùng sông nước. Bạn hãy đọc cẩn thận từng câu.',
      'Tiếng sóng vỗ nhẹ vào mạn thuyền gỗ tạo nhịp êm đềm. Bạn hãy đọc đoạn văn để tìm ý đúng.',
      'Trên ghế hành khách có đặt trang bài đọc của ngày hôm nay. Bạn hãy đọc hiểu trọn vẹn bài văn.',
    ],
    TG: [
      'Owlbert mang tới một đoạn văn ngắn viết về vùng Tháp Gió. Bạn hãy đọc kỹ từng câu trong bài.',
      'Ngồi nghỉ dưới bóng mát chân tháp, cả nhóm mở trang sách đọc. Bạn hãy đọc và tìm chi tiết đúng.',
      'Mimi đã gạch chân các từ vựng quan trọng trong trang văn bản. Bạn hãy đọc chậm rãi để hiểu bài.',
      'Gió đồng thổi nhẹ qua khung cửa sổ phòng đọc dưới tháp. Bạn hãy đọc hết đoạn văn rồi trả lời.',
    ],
    VS: [
      'Bamboo đặt trang bài đọc mới lên bàn gỗ cạnh rừng trúc. Bạn hãy đọc kỹ rồi chọn đáp án đúng.',
      'Buổi trưa ở Vườn Sữa yên ắng chỉ nghe tiếng lá xào xạc. Bạn hãy đọc đoạn văn thật tập trung.',
      'Các từ mới vừa học đều xuất hiện trong câu chuyện ngắn này. Bạn hãy đọc và nắm rõ nội dung.',
      '{lan} mở trang sách đọc hiểu dưới giàn hoa trước hiên vườn. Bạn hãy cùng {lan} đọc trọn đoạn văn.',
    ],
  },

  'T-05': {
    BD: [
      'Một vị khách trên Bến Đò vừa cất tiếng hỏi thăm đường. Bạn hãy nghe kỹ và chọn nghĩa đúng.',
      'Mặt sông buổi sớm tĩnh lặng nên tiếng nói vang rất rõ. Bạn hãy nghe câu tiếng Anh rồi chọn nghĩa.',
      '{ong_tu} muốn hiểu rõ lời dặn của vị khách đi chuyến đò đầu. Bạn hãy nghe và dịch giúp {ong_tu.title}.',
      'Bên cầu tàu gỗ, buổi luyện nghe đầu ngày vừa bắt đầu. Bạn hãy nghe thật rõ từng câu mẫu.',
    ],
    TG: [
      'Làn gió trên đồi cao mang theo câu nói từ chân tháp. Bạn hãy nghe kỹ rồi chọn nghĩa đúng.',
      'Mimi đọc từng câu tiếng Anh mẫu giữa sân gạch Tháp Gió. Bạn hãy nghe và tìm câu nghĩa khớp.',
      'Owlbert nhắc cả lớp chú ý từng từ khoá trong câu nói. Bạn hãy nghe cẩn thận trước khi chọn.',
      'Không gian thoáng đãng quanh Tháp Gió giúp âm thanh vang rất trong. Bạn hãy nghe rõ từng câu một.',
    ],
    VS: [
      'Giữa Vườn Sữa yên tĩnh, tiếng đọc mẫu vang lên rất rõ ràng. Bạn hãy nghe câu và chọn nghĩa đúng.',
      'Bamboo phát từng câu tiếng Anh bên hiên nhà gỗ thoáng mát. Bạn hãy nghe kỹ để hiểu đúng ý.',
      '{minh} đang luyện nghe lại các mẫu câu giao tiếp trong bài. Bạn hãy cùng {minh} nghe và chọn đáp án.',
      'Tiếng chim buổi sớm tạm lắng bên hàng rào trúc đầu vườn. Bạn hãy nghe rõ câu mẫu rồi trả lời.',
    ],
  },

  'T-06': {
    BD: [
      'Trên bến đò buổi sớm, không khí trong lành dễ luyện giọng đọc. Bạn hãy nghe mẫu rồi nói lại.',
      '{ong_tu} mỉm cười khích lệ các bạn nhỏ mạnh dạn cất tiếng chào. Bạn hãy nói rõ từng câu tiếng Anh.',
      'Chiếc đò gỗ lướt nhẹ hướng về phía bờ cù lao xanh mát. Bạn hãy nói lại câu mẫu cho trôi chảy.',
      '{tom} đứng bên bến sông hướng dẫn cách phát âm tròn vành rõ chữ. Bạn hãy nói theo mẫu của {tom.title}.',
    ],
    TG: [
      'Đứng trước làn gió mát dưới chân tháp, giọng đọc vang hơn hẳn. Bạn hãy nói rõ ràng từng câu.',
      'Mimi lắng nghe từng nhịp phát âm của các bạn trong nhóm học. Bạn hãy nghe mẫu rồi nói lại.',
      'Owlbert gật đầu khi nghe câu tiếng Anh đọc đúng trọng âm. Bạn hãy nói trọn vẹn câu trên màn hình.',
      'Storm bay thấp bên hành lang tháp để cổ vũ giờ luyện nói. Bạn hãy nói to và rõ từng từ.',
    ],
    VS: [
      'Trong khoảng sân gạch Vườn Sữa, buổi luyện nói đang diễn ra. Bạn hãy nghe mẫu rồi nói theo.',
      'Bamboo đứng bên khóm trúc xanh chăm chú nghe bạn phát âm. Bạn hãy nói rõ từng câu tiếng Anh.',
      '{lan} vừa đọc mẫu xong một câu giao tiếp ngắn gọn lễ phép. Bạn hãy nói lại câu đó thật chuẩn.',
      'Nắng mai ấm áp trải đều khắp lối đi nhỏ trong vườn cây. Bạn hãy bình tĩnh nói trọn câu mẫu.',
    ],
  },

  'T-07': {
    BD: [
      'Chiếc đò đã tới gần bờ bên kia của dòng sông lớn. Bạn hãy hoàn thành bài kiểm tra cuối ải.',
      '{ong_tu} nhìn sang cù lao đang dần hiện rõ sau làn sương mỏng. Bạn hãy trả lời đúng các câu hỏi.',
      'Những kiến thức vừa học trên đò sẽ dùng trong phần tổng hợp này. Bạn hãy suy nghĩ kỹ từng câu.',
      'Bến cập đò phía trước chỉ còn cách một quãng nước ngắn. Bạn hãy vượt qua thử thách cuối bài.',
    ],
    TG: [
      'Cả nhóm đã leo tới tầng cao nhất của ngọn Tháp Gió. Bạn hãy trả lời bộ câu hỏi tổng hợp.',
      'Owlbert mở cuốn sổ tổng kết đặt trên chiếc bục gỗ giữa tháp. Bạn hãy chọn đáp án thật chính xác.',
      'Mimi nhìn ra cánh đồng quạt gió đang dần sáng bừng trong nắng. Bạn hãy hoàn thành phần thi cuối bài.',
      'Màn sương quanh đỉnh tháp chỉ còn lại một lớp mỏng cuối cùng. Bạn hãy giải trọn các câu đố này.',
    ],
    VS: [
      'Buổi học tại Vườn Sữa đã đi tới phần tổng kết kiến thức. Bạn hãy trả lời cẩn thận từng câu hỏi.',
      'Bamboo mở cánh cổng tre dẫn sang khu vườn sáng đầy nắng. Bạn hãy hoàn thành thử thách cuối ải.',
      'Cả nhóm cùng ôn lại từ vựng và mẫu câu của bài hôm nay. Bạn hãy chọn đúng đáp án mỗi câu.',
      'Làn sương cuối vườn đang tan dần dưới ánh mặt trời buổi sớm. Bạn hãy vượt qua màn tổng hợp này.',
    ],
  },

  'T-08': {
    BD: [
      '{ong_tu} muốn ghi lại vài dòng chỉ dẫn rõ ràng trên bảng bến đò. Bạn hãy viết câu tiếng Anh đúng.',
      'Trên mặt bàn gỗ trong khoang đò có sẵn giấy bút tập viết. Bạn hãy ghép câu theo đúng nghĩa.',
      '{lan} đang chép lại mẫu câu quan trọng vào cuốn vở ghi bài. Bạn hãy cùng {lan} viết câu hoàn chỉnh.',
      'Sóng nước êm đềm giúp nét chữ viết trên đò vẫn ngay ngắn. Bạn hãy sắp xếp và viết đúng câu.',
    ],
    TG: [
      'Dưới mái hiên Tháp Gió, Owlbert hướng dẫn cách đặt câu đúng ngữ pháp. Bạn hãy viết lại từng câu.',
      'Mimi xếp các thẻ từ tiếng Anh ngay ngắn trên mặt bàn đá. Bạn hãy ghép câu đúng thứ tự từ.',
      '{khoa} cần hoàn thiện bản ghi chép gửi cho câu lạc bộ cuối tuần. Bạn hãy giúp {khoa.title} viết đúng câu.',
      'Buổi luyện viết tại chân Tháp Gió giúp nhớ lâu cấu trúc mới. Bạn hãy viết trọn vẹn từng câu mẫu.',
    ],
    VS: [
      'Bên chiếc bàn tre ở Vườn Sữa, giờ tập viết câu vừa bắt đầu. Bạn hãy ghép câu đúng ngữ pháp.',
      'Bamboo đặt tờ nghĩa tiếng Việt làm gợi ý ngay đầu trang vở. Bạn hãy viết câu tiếng Anh tương ứng.',
      '{minh} cẩn thận kiểm tra dấu câu và thứ tự các từ vừa xếp. Bạn hãy cùng {minh} viết lại cho đúng.',
      'Dưới bóng cây râm mát, cả nhóm rèn cách diễn đạt trọn câu. Bạn hãy ghép câu thật mạch lạc.',
    ],
  },

  'F-01': {
    BD: [
      'Những tấm thẻ từ mới đã bày sẵn trên bến gỗ đầu làng. Bạn hãy làm quen với từng thẻ từ.',
      '{ong_tu} mở hộp thẻ hình minh hoạ cho các bạn nhỏ cùng xem. Bạn hãy học kỹ phát âm mỗi từ.',
      'Ánh nắng sớm chiếu rõ từng chữ tiếng Anh trên mặt thẻ giấy. Bạn hãy làm quen hết bộ thẻ này.',
      'Trước lúc xuống đò qua sông, cả lớp cùng xem bộ từ mới. Bạn hãy học lần lượt từng tấm thẻ.',
    ],
    TG: [
      'Dưới chân Tháp Gió, Mimi mở bộ thẻ từ vựng có kèm hình vẽ. Bạn hãy làm quen với từng từ.',
      'Owlbert đọc chậm rãi từng tấm thẻ để cả nhóm nghe thật rõ. Bạn hãy học nghĩa và âm của từ.',
      'Làn gió nhẹ lướt qua dãy thẻ từ trưng bày bên hiên tháp. Bạn hãy học thuộc từng thẻ từ mới.',
      'Storm mang tới những từ vựng đầu tiên của chặng đường hôm nay. Bạn hãy làm quen kỹ từng thẻ.',
    ],
    VS: [
      'Trên thảm cỏ xanh Vườn Sữa, bộ thẻ từ mới đã mở sẵn sàng. Bạn hãy làm quen với từng từ.',
      'Bamboo chỉ vào từng tấm thẻ minh hoạ treo cạnh hàng hiên gỗ. Bạn hãy học cách đọc của mỗi từ.',
      'Bé {mai} chăm chú nghe tiếng phát âm phát ra từ mỗi tấm thẻ. Bạn hãy cùng {mai} học từng từ mới.',
      'Buổi sáng trong lành ở Vườn Sữa bắt đầu bằng trang thẻ từ vựng. Bạn hãy làm quen trọn bộ thẻ.',
    ],
  },

  'F-03': {
    BD: [
      'Từ phía bên kia bến sông vang lại tiếng gọi từ vựng tiếng Anh. Bạn hãy nghe và chọn đúng từ.',
      'Sương mỏng trên mặt sông che khuất hình dáng người đang gọi đò. Bạn hãy nghe âm rồi tìm đúng chữ.',
      '{ong_tu} lắng tai phân biệt từng từ tiếng Anh vang qua tiếng sóng. Bạn hãy nghe kỹ và chọn đáp án.',
      'Trên chuyến đò sớm, mỗi từ phát ra đều rõ ràng từng âm tiết. Bạn hãy nghe và chạm đúng từ đó.',
    ],
    TG: [
      'Gió từ đỉnh Tháp Gió mang theo âm thanh của từng từ tiếng Anh. Bạn hãy nghe và chọn đúng từ.',
      'Mimi đọc to từng từ vựng từ phía bậc thang đá chân tháp. Bạn hãy nghe kỹ phát âm rồi chọn.',
      'Owlbert phát lại âm mẫu chậm rãi để cả nhóm nghe phân biệt. Bạn hãy nghe rõ và tìm từ khớp.',
      'Giữa cánh đồng gió thoáng đãng, tiếng đọc từ vựng ngân vang rất xa. Bạn hãy nghe và chọn từ đúng.',
    ],
    VS: [
      'Từ phía rừng trúc cạnh Vườn Sữa vọng ra tiếng đọc từ mới. Bạn hãy nghe kỹ và chọn đúng từ.',
      'Bamboo đọc lần lượt từng từ tiếng Anh sau hàng rào tre nhỏ. Bạn hãy nghe phát âm rồi chạm chọn.',
      '{lan} phát âm mẫu từng từ đã học để đố các bạn trong nhóm. Bạn hãy nghe rõ và tìm đúng chữ.',
      'Không gian Vườn Sữa buổi sớm tĩnh lặng giúp nghe rõ từng âm cuối. Bạn hãy nghe và chọn đáp án.',
    ],
  },

  'F-06': {
    BD: [
      'Giữa dòng sông mờ sương, bóng Flippy hiện ra chắn lối đò ngang. Bạn hãy trả lời đúng để mở lối.',
      'Làn sương xám quanh mũi đò bất ngờ dày lên che khuất bến bờ. Bạn hãy bình tĩnh giải từng câu hỏi.',
      '{ong_tu} dừng tay chèo khi thấy bóng lớn đứng lặng trong màn sương. Bạn hãy tiến lên hoá giải màn sương.',
      'Chỉ còn thử thách cuối này là chiếc đò cập bến cù lao sáng sủa. Bạn hãy vận dụng kiến thức đã học.',
    ],
    TG: [
      'Trên bậc thềm Tháp Gió, Owlbert cầm bút đỏ đứng giữa làn sương. Bạn hãy trả lời đúng từng câu hỏi.',
      'Cánh quạt trên đỉnh tháp chậm lại vì màn sương dày kéo ngang qua. Bạn hãy bước tới đẩy lùi màn sương.',
      'Mimi chỉ lên tầng tháp cao nơi bóng Boss đang đứng trầm ngâm. Bạn hãy hoàn thành thử thách cuối bài.',
      'Gió quanh tháp bỗng lặng đi trước câu đố lớn cuối chặng đường. Bạn hãy suy nghĩ kỹ để vượt qua.',
    ],
    VS: [
      'Từ sâu trong rặng trúc Vườn Sữa, bóng Linh Trúc hiện giữa màn sương. Bạn hãy tiến lại trả lời câu hỏi.',
      'Cả khu vườn bỗng chìm vào yên ắng khi làn sương trắng tràn qua. Bạn hãy bình tĩnh giải toả màn sương.',
      'Bamboo dừng bước trước lối mòn dẫn vào khoảng rừng trúc tĩnh mịch. Bạn hãy vượt qua thử thách cuối cùng.',
      'Ánh nắng ngoài sân đang chờ chiếu rọi qua tán lá trúc rậm rạp. Bạn hãy trả lời chính xác từng câu.',
    ],
  },

  'F-08': {
    BD: [
      'Trên mặt ghế gỗ của bến đò có mười hai tấm thẻ úp sấp. Bạn hãy lật thẻ và đọc ghép đúng cặp.',
      '{ong_tu} xếp các cặp từ và nghĩa xen kẽ nhau trên bàn trà. Bạn hãy đọc kỹ từng thẻ lật mở.',
      'Trong lúc đò xuôi dòng nước êm, cả nhóm mở trò ghép thẻ nhớ từ. Bạn hãy đọc và tìm cặp tương ứng.',
      '{minh} vừa lật mở một thẻ tiếng Anh bên mạn thuyền thoáng gió. Bạn hãy đọc nghĩa để ghép đúng đôi.',
    ],
    TG: [
      'Trên thảm cỏ dưới chân Tháp Gió có đặt mười hai ô thẻ úp. Bạn hãy lật mở và đọc ghép từng cặp.',
      'Mimi xếp gọn bộ thẻ rèn trí nhớ trên phiến đá phẳng đầu sân. Bạn hãy đọc kỹ từ và nghĩa tiếng Việt.',
      'Owlbert khích lệ cả lớp ghi nhớ vị trí từng tấm thẻ vừa mở. Bạn hãy đọc nhẩm để nối đúng sáu cặp.',
      'Làn gió nhẹ khẽ lay các mép thẻ giấy đặt trên bàn học nhóm. Bạn hãy đọc và ghép trọn bộ thẻ.',
    ],
    VS: [
      'Giữa bãi cỏ xanh Vườn Sữa, mười hai tấm thẻ đã xếp thành hàng. Bạn hãy lật thẻ và đọc ghép đúng cặp.',
      'Bamboo bày bộ thẻ ghép đôi bên hiên nhà rợp bóng cây mát. Bạn hãy đọc kỹ từng từ khi thẻ mở.',
      'Bé {mai} hào hứng tìm thẻ nghĩa tiếng Việt khớp với từ tiếng Anh. Bạn hãy cùng {mai} đọc và ghép cặp.',
      'Buổi học chiều ở Vườn Sữa thêm sinh động nhờ trò lật thẻ từ. Bạn hãy đọc cẩn thận để nối đúng đôi.',
    ],
  },

  'F-09': {
    BD: [
      'Chiếc đò nhỏ bên bến sông đang chờ xếp đủ các thẻ từ tạo câu. Bạn hãy ghép câu cho đò sang bờ.',
      '{ong_tu} nhắc trên bến gỗ có lẫn vài tấm thẻ từ gây nhiễu. Bạn hãy chọn đúng từ để ghép câu.',
      'Mỗi câu tiếng Anh hoàn chỉnh giúp con đò tiến thêm một quãng sông. Bạn hãy ghép câu đúng thứ tự.',
      '{lan} đứng trên bến đọc nghĩa tiếng Việt để gợi ý cấu trúc câu. Bạn hãy cùng {lan} ghép câu lên đò.',
    ],
    TG: [
      'Bên con kênh nhỏ dẫn qua cánh đồng Tháp Gió có chiếc đò chở chữ. Bạn hãy ghép câu đúng ngữ pháp.',
      'Gió thổi mang thêm hai từ nhiễu lẫn vào hàng thẻ trên bến đá. Bạn hãy chọn lọc và ghép câu đúng.',
      'Owlbert để sẵn bảng công thức ngữ pháp phòng khi cần tra cứu lại. Bạn hãy ghép câu thật chuẩn xác.',
      'Mimi đứng bên bờ kênh đón từng chuyến đò chở câu hoàn chỉnh. Bạn hãy xếp thẻ để ghép câu trọn vẹn.',
    ],
    VS: [
      'Bên bến nước cạnh Vườn Sữa, chiếc đò gỗ đã sẵn sàng đón thẻ chữ. Bạn hãy ghép câu theo đúng thứ tự.',
      'Bamboo xếp các thẻ từ tiếng Anh trên cầu ván nhỏ ven bờ suối. Bạn hãy chọn đúng thẻ để ghép câu.',
      '{minh} đọc kỹ câu tiếng Việt trước khi chạm chọn từ đầu tiên lên đò. Bạn hãy cùng {minh} ghép câu đúng.',
      'Dòng nước trong vắt bên vườn trúc đưa con đò chữ trôi nhẹ nhàng. Bạn hãy hoàn thành việc ghép câu.',
    ],
  },
};

export function buildP3SeedIntros() {
  const rows = [];
  for (const code of P3_INTRO_CODES) {
    const codeKey = code.replace('-', '');
    for (const region of P3_INTRO_REGIONS) {
      const list = RAW_INTROS[code]?.[region] || [];
      list.forEach((textVi, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        rows.push({
          id: `DN-${codeKey}-${region}-${num}`,
          screenCode: code,
          region,
          textVi,
          status: 'draft',
        });
      });
    }
  }
  return rows;
}

export const P3_SEED_INTROS = buildP3SeedIntros();

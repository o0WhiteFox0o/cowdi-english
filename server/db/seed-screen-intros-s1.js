/**
 * 56 câu dẫn bản nháp (status = 'draft') cho Nhóm Mới học Mùa 1 (Starter s1-u2 · RM, s1-u3 · RT).
 * 7 mã màn của Starter (OPEN, F-01, F-02, F-03, F-04, F-06, F-08) × 2 vùng (RM, RT) × 4 câu = 56 dòng.
 * (s1-u1 thuộc vùng VS đã có đủ trong P3 & P4a).
 * Chuẩn STD-STORY-VOICE v2.0: ngôi thứ ba, câu ≤ 15 chữ, cả lời dẫn ≤ 25 chữ, câu cuối "Bạn hãy …".
 */

export const S1_INTRO_CODES = ['OPEN', 'F-01', 'F-02', 'F-03', 'F-04', 'F-06', 'F-08'];
export const S1_INTRO_REGIONS = ['RM', 'RT'];

const RAW_S1_INTROS = {
  OPEN: {
    RM: [
      'Sáng sớm trên Rẫy Mầm, những luống hoa non còn ướt sương mai. Bạn hãy bắt đầu bài học hôm nay.',
      'Paddy đội nón lá đi dọc lối nhỏ giữa cánh đồng hoa đầy nắng. Bạn hãy cùng Paddy mở bài học mới.',
      'Chòi học tập đầu rẫy đã mở cửa đón các bạn học sinh tới lớp. Bạn hãy hoàn thành từng màn học.',
      'Hương hoa thơm dịu lan toả khắp các luống cây xanh trên Rẫy Mầm. Bạn hãy bước vào bài học thật vui.',
    ],
    RT: [
      'Dưới tán Rừng Tràm xanh mát, ánh nắng sớm xuyên qua từng kẽ lá. Bạn hãy bắt đầu bài học hôm nay.',
      'Foxie dẫn đường qua chiếc cầu ván nhỏ bắc ngang dòng kênh tràm. Bạn hãy hoàn thành các màn của bài.',
      'Mặt nước phẳng lặng trong rừng tràm soi bóng những đàn chim trắng. Bạn hãy tự tin bước vào bài học mới.',
      'Trạm gác nhỏ bên bìa Rừng Tràm đã sẵn sàng cho giờ học buổi sáng. Bạn hãy vượt qua từng thử thách.',
    ],
  },

  'F-01': {
    RM: [
      'Trên chiếc bàn gỗ ở chòi rẫy có bày bộ thẻ hình đầy màu sắc. Bạn hãy làm quen với từng từ.',
      'Paddy xếp ngay ngắn các tấm thẻ từ mới cạnh giỏ hoa tươi. Bạn hãy học cách đọc của mỗi từ.',
      'Bé {mai} ngắm nhìn từng bức tranh nhỏ in rõ trên tấm thẻ học. Bạn hãy cùng {mai} học từng từ mới.',
      'Nắng vàng chiếu ấm hiên chòi Rẫy Mầm trong giờ mở đầu bài học. Bạn hãy làm quen trọn bộ từ vựng.',
    ],
    RT: [
      'Bên hiên trạm gác Rừng Tràm, bộ thẻ tranh con vật đã mở sẵn. Bạn hãy làm quen với từng thẻ từ.',
      'Foxie đặt từng tấm thẻ minh hoạ lên mặt bàn đá dưới tán cây. Bạn hãy học nghĩa và âm của từ.',
      '{lan} đọc chậm từng thẻ từ mới giữa không gian rừng tràm yên ả. Bạn hãy cùng {lan} học từng từ.',
      'Tiếng gió lướt nhẹ qua ngọn tràm hoà cùng tiếng đọc bài đầu giờ. Bạn hãy làm quen kỹ từng tấm thẻ.',
    ],
  },

  'F-02': {
    RM: [
      'Các thẻ chữ cái gỗ trên bàn học Rẫy Mầm đang nằm rời nhau. Bạn hãy ghép chữ để viết đúng từ.',
      'Paddy muốn ghi tên từng loài hoa lên tấm biển nhỏ đầu luống. Bạn hãy giúp Paddy viết đúng chính tả.',
      '{minh} đang xếp lại những chữ cái đầu tiên của từ vựng hôm nay. Bạn hãy cùng {minh} viết lại từng từ.',
      'Làn gió đồng khẽ làm xô lệch mấy con chữ trên bảng ghép từ. Bạn hãy chạm chữ cái để viết đúng.',
    ],
    RT: [
      'Trên tấm bảng gỗ đầu lối mòn Rừng Tràm còn khuyết vài chữ cái. Bạn hãy ghép chữ để viết lại từ.',
      'Foxie bày các thẻ chữ cái ngay ngắn trên mặt ghế dài trước trạm. Bạn hãy nghe âm rồi viết đúng từ.',
      '{lan} cẩn thận kiểm tra từng chữ cái trong cuốn sổ ghi chép rừng. Bạn hãy cùng {lan} viết đúng chính tả.',
      'Ánh nắng xuyên qua tán tràm chiếu sáng rõ các ô chữ trên bàn. Bạn hãy chạm từng chữ để viết từ.',
    ],
  },

  'F-03': {
    RM: [
      'Từ phía luống hoa đầu Rẫy Mầm vang lên tiếng đọc từ tiếng Anh. Bạn hãy nghe kỹ và chọn đúng từ.',
      'Paddy đọc to từng từ vựng để cả nhóm nhận biết qua âm thanh. Bạn hãy nghe phát âm rồi chạm chọn.',
      'Buổi sáng trên rẫy hoa thanh vắng nên từng âm đọc nghe rất rõ. Bạn hãy nghe và tìm đúng từ đó.',
      'Bé {mai} lắng tai nghe tiếng phát âm mẫu vang lên từ chiếc loa nhỏ. Bạn hãy nghe rõ rồi chọn đáp án.',
    ],
    RT: [
      'Giữa Rừng Tràm tĩnh mịch, tiếng đọc từ mới ngân vang rất trong trẻo. Bạn hãy nghe và chọn đúng từ.',
      'Foxie phát âm mẫu từng từ tiếng Anh từ phía bên kia cầu gỗ. Bạn hãy nghe kỹ rồi chọn đáp án.',
      '{minh} chú ý phân biệt từng âm đầu của các từ vựng vừa học. Bạn hãy cùng {minh} nghe và chạm đúng từ.',
      'Mặt nước kênh tràm lặng sóng giúp giọng đọc truyền đi thật rõ ràng. Bạn hãy nghe âm và tìm đúng chữ.',
    ],
  },

  'F-04': {
    RM: [
      'Lối gạch nhỏ dẫn qua luống mầm xanh đang chờ tiếng đọc bài vang lên. Bạn hãy nghe mẫu rồi nói rõ.',
      'Paddy đứng bên bờ rẫy mỉm cười lắng nghe các bạn nhỏ luyện phát âm. Bạn hãy nói lại từng từ theo mẫu.',
      'Không khí trong lành trên Rẫy Mầm giúp giọng đọc thêm vang và sáng. Bạn hãy nói to câu tiếng Anh.',
      '{lan} đếm nhịp chậm rãi để cả nhóm cùng đọc đồng thanh cho đều. Bạn hãy nói rõ ràng từng từ một.',
    ],
    RT: [
      'Chiếc cầu gỗ bắc qua dòng nước Rừng Tràm nối liền hai bờ cỏ xanh. Bạn hãy nghe mẫu rồi nói theo.',
      'Foxie dừng chân bên gốc tràm cổ thụ để nghe bạn tập phát âm. Bạn hãy nói rõ từng từ tiếng Anh.',
      'Dưới vòm lá tràm rợp mát, tiếng học bài buổi sáng vang lên rành mạch. Bạn hãy nói lại đúng theo mẫu.',
      'Bé {mai} mạnh dạn đọc to từ mới trước sự khích lệ của cả lớp. Bạn hãy cùng {mai} nói thật rõ chữ.',
    ],
  },

  'F-06': {
    RM: [
      'Cuối cánh đồng Rẫy Mầm, Sprout còn nép mình sau làn sương trắng mỏng. Bạn hãy trả lời đúng để giải sương.',
      'Một dải sương sớm che khuất những mầm cây non vừa nhú đầu luống. Bạn hãy bình tĩnh vượt qua câu hỏi.',
      'Paddy chỉ về phía khoảng rẫy mờ sương đang chờ ánh nắng chiếu tới. Bạn hãy hoàn thành thử thách cuối bài.',
      'Những từ vựng vừa học trên rẫy sẽ giúp mở lối qua màn sương này. Bạn hãy suy nghĩ và chọn đúng.',
    ],
    RT: [
      'Giữa lối mòn Rừng Tràm, Leo đứng trầm ngâm sau lớp sương mù dày. Bạn hãy trả lời đúng các câu hỏi.',
      'Làn sương trắng phủ ngang mặt kênh làm lối về trạm gác mờ đi. Bạn hãy vận dụng bài học để mở lối.',
      'Foxie dừng bước khi thấy bóng Boss hiện ra bên phiến đá phủ sương. Bạn hãy bình tĩnh giải trọn màn cuối.',
      'Ánh nắng trên ngọn tràm sắp chiếu thông suốt con đường nhỏ trong rừng. Bạn hãy hoàn thành thử thách này.',
    ],
  },

  'F-08': {
    RM: [
      'Trên tấm chiếu cói trong chòi Rẫy Mầm có mười hai thẻ hình úp sấp. Bạn hãy lật thẻ và đọc ghép cặp.',
      'Paddy trộn đều các thẻ từ tiếng Anh cùng thẻ nghĩa tương ứng. Bạn hãy đọc kỹ từng thẻ vừa mở.',
      'Bé {mai} chăm chú nhớ vị trí các bức tranh màu sắc trên mặt bàn. Bạn hãy cùng {mai} đọc và nối đúng đôi.',
      'Giờ ôn bài buổi chiều trên rẫy hoa diễn ra thật vui và trật tự. Bạn hãy đọc và ghép đủ sáu cặp.',
    ],
    RT: [
      'Trên mặt bàn gỗ trước trạm Rừng Tràm có xếp mười hai tấm thẻ úp. Bạn hãy lật mở và đọc ghép cặp.',
      'Foxie đặt các cặp thẻ con vật và tên tiếng Anh nằm xen kẽ nhau. Bạn hãy đọc kỹ để tìm đúng đôi.',
      '{minh} vừa mở được hai tấm thẻ trùng khớp ngay lượt lật đầu tiên. Bạn hãy cùng {minh} đọc hết bộ thẻ.',
      'Dưới bóng mát tán rừng tràm, trò chơi lật thẻ giúp nhớ từ rất lâu. Bạn hãy đọc cẩn thận từng tấm thẻ.',
    ],
  },
};

export function buildS1SeedIntros() {
  const rows = [];
  for (const code of S1_INTRO_CODES) {
    const codeKey = code.replace('-', '');
    for (const region of S1_INTRO_REGIONS) {
      const list = RAW_S1_INTROS[code]?.[region] || [];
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

export const S1_SEED_INTROS = buildS1SeedIntros();

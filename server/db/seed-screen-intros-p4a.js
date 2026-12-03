/**
 * 36 câu dẫn bản nháp (status = 'draft') cho Hệ thống Màn học Đợt 4a (STD-STORY-VOICE v2.0).
 * 3 mã mới (F-02, F-04, F-05) × 3 vùng (BD, TG, VS) × 4 câu = 36 dòng.
 * Giọng sách giáo khoa tiểu học thập niên 1990: ngôi thứ ba, mỗi câu ≤ 15 chữ,
 * cả lời dẫn ≤ 25 chữ, câu cuối bắt đầu bằng "Bạn hãy ", không từ đệm, không dấu "!".
 */

export const P4A_INTRO_CODES = ['F-02', 'F-04', 'F-05'];
export const P4A_INTRO_REGIONS = ['BD', 'TG', 'VS'];

const RAW_P4A_INTROS = {
  'F-02': {
    BD: [
      'Trên bến gỗ, các chữ cái trên bảng hiệu đã rời nhau. Bạn hãy viết lại đúng từng từ.',
      '{ong_tu} chuẩn bị sổ ghi tên hành khách sang sông. Bạn hãy giúp {ong_tu.title} viết đúng chính tả.',
      'Sương sớm làm mờ nét phấn trên cọc bến đò. Bạn hãy chạm chữ cái để viết lại từ.',
      'Trước giờ đò rời bến, thẻ tên hành lý còn thiếu chữ. Bạn hãy viết tiếp cho trọn vẹn.',
    ],
    TG: [
      'Gió mạnh dưới chân Tháp Gió làm xáo trộn các thẻ chữ. Bạn hãy viết lại từng từ cho đúng.',
      'Mimi nhặt lại những chữ cái rơi trên thảm cỏ xanh. Bạn hãy ghép chữ để viết đúng từ.',
      'Owlbert đặt xấp thẻ chính tả ngay ngắn trên bàn gỗ. Bạn hãy nghe âm rồi viết lại từ.',
      'Trên cánh đồng gió, bảng chỉ dẫn bị phai mất vài nét. Bạn hãy viết lại các từ còn thiếu.',
    ],
    VS: [
      'Trong sân Vườn Sữa, các thẻ chữ gỗ nằm xen kẽ nhau. Bạn hãy sắp chữ để viết đúng từ.',
      'Bamboo bày bộ chữ cái bên hiên nhà mái ngói đỏ. Bạn hãy nghe phát âm rồi viết lại từ.',
      'Bé {mai} đang tập đánh vần những từ tiếng Anh đầu tiên. Bạn hãy cùng {mai} viết đúng chính tả.',
      'Trên lối nhỏ cạnh rừng trúc có treo bảng từ mới. Bạn hãy chạm từng chữ để viết đúng từ.',
    ],
  },

  'F-04': {
    BD: [
      'Chiếc đò ngang đã ghé sát bậc gỗ bên bờ sông. Bạn hãy nghe mẫu rồi nói rõ từng câu.',
      'Sương mỏng còn giăng nhẹ trên mặt nước đầu bến đò. Bạn hãy nói to câu mẫu theo nhịp đếm.',
      '{ong_tu} đứng giữ chèo và lắng nghe tiếng học bài buổi sáng. Bạn hãy nói lại từng câu thật rõ.',
      'Bên bến sông yên ả, tiếng đọc bài vang đi rất xa. Bạn hãy nghe kỹ rồi nói theo mẫu.',
    ],
    TG: [
      'Cánh quạt lớn trên đỉnh Tháp Gió quay đều trong nắng sớm. Bạn hãy nghe mẫu rồi nói rõ câu.',
      'Mimi và Owlbert ngồi dưới chân tháp lắng nghe giờ luyện âm. Bạn hãy nói lại câu tiếng Anh.',
      'Gió đồng thổi mát rượi qua lối mòn lát đá dưới tháp. Bạn hãy theo nhịp đếm và nói to.',
      'Storm dừng cánh bên hiên tháp để nghe phát âm của lớp. Bạn hãy nói rõ ràng từng từ một.',
    ],
    VS: [
      'Dòng suối nhỏ bên Vườn Sữa chảy róc rách qua mấy phiến đá. Bạn hãy nói rõ câu theo mẫu.',
      'Bamboo đứng chờ bên cầu tre nhỏ dẫn vào rừng trúc. Bạn hãy nghe câu mẫu rồi nói lại.',
      'Buổi sáng trong vườn cây yên tĩnh, tiếng chim hót rất khẽ. Bạn hãy nói to từng từ tiếng Anh.',
      '{lan} đang tập phát âm mẫu câu mới trước hiên nhà. Bạn hãy cùng {lan} nói lại thật chuẩn.',
    ],
  },

  'F-05': {
    BD: [
      'Làn sương sớm trên bến đò che khuất vài chữ trong trang sách. Bạn hãy nghe và đọc lại đoạn văn.',
      '{ong_tu} mở tờ thông báo mới dán bên nhà chờ bến sông. Bạn hãy tìm chữ ẩn và đọc hết bài.',
      'Mặt sông buổi sớm bảng lảng sương mù làm mờ mấy từ khoá. Bạn hãy chạm mở sương rồi đọc bài.',
      'Trên chuyến đò sang cù lao có sẵn một mẩu chuyện ngắn. Bạn hãy mở các ô chữ và đọc kỹ.',
    ],
    TG: [
      'Mây mù bay ngang Tháp Gió che mất vài từ trong trang vở. Bạn hãy tìm từ khoá và đọc bài.',
      'Owlbert đánh dấu những chỗ còn mờ sương trong bài văn ngắn. Bạn hãy mở hết chữ rồi đọc lại.',
      'Mimi giữ trang sách không bị gió lật trên bàn đá ngoài sân. Bạn hãy chạm ô sương và đọc hiểu.',
      'Dưới bóng Tháp Gió, câu chuyện nhỏ còn ẩn mấy từ quan trọng. Bạn hãy mở từng ô và đọc bài.',
    ],
    VS: [
      'Sương mai ở Vườn Sữa vương nhẹ trên tấm bảng gỗ đầu vườn. Bạn hãy mở từ khoá và đọc bài.',
      'Bamboo đặt trang truyện ngắn bên khóm trúc xanh đầu ngõ. Bạn hãy chạm mở ô sương rồi đọc kỹ.',
      '{minh} đang tìm lại những từ vựng bị mờ trong sổ tay học tập. Bạn hãy giúp {minh} đọc trọn đoạn văn.',
      'Ánh nắng sớm dần chiếu qua tán cây xanh mát trong vườn. Bạn hãy mở hết các từ và đọc hiểu.',
    ],
  },
};

export function buildP4aSeedIntros() {
  const rows = [];
  for (const code of P4A_INTRO_CODES) {
    const codeKey = code.replace('-', '');
    for (const region of P4A_INTRO_REGIONS) {
      const list = RAW_P4A_INTROS[code]?.[region] || [];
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

export const P4A_SEED_INTROS = buildP4aSeedIntros();

/**
 * 36 câu dẫn bản nháp (status = 'draft') cho Hệ thống Màn học Đợt 4b (STD-STORY-VOICE v2.0).
 * 3 mã mới (F-07, F-10, F-11) × 3 vùng (BD, TG, VS) × 4 câu = 36 dòng.
 * Giọng sách giáo khoa tiểu học thập niên 1990: ngôi thứ ba, mỗi câu ≤ 15 chữ,
 * cả lời dẫn ≤ 25 chữ, câu cuối bắt đầu bằng "Bạn hãy ", không từ đệm, không dấu "!".
 */

export const P4B_INTRO_CODES = ['F-07', 'F-10', 'F-11'];
export const P4B_INTRO_REGIONS = ['BD', 'TG', 'VS'];

const RAW_P4B_INTROS = {
  'F-07': {
    BD: [
      'Một chiếc ghe hàng vừa cập sát bến gỗ đầu làng. Bạn hãy nghe khách dặn và chọn đúng giỏ.',
      'Khách đi đò nhờ chọn mấy món quà quê mang sang cù lao. Bạn hãy nghe kỹ số lượng từng món.',
      'Buổi sớm trên bến sông, tiếng gọi hàng vang lên rộn rã. Bạn hãy nghe đơn hàng và chọn giỏ.',
      '{ong_tu} phụ xếp các giỏ trái cây gọn gàng trên mũi đò. Bạn hãy nghe rõ tên món và số đếm.',
    ],
    TG: [
      'Dưới chân Tháp Gió có mở một quầy nông sản nhỏ buổi sáng. Bạn hãy nghe khách đặt và chọn giỏ.',
      'Mimi xếp bốn chiếc giỏ mây ngay ngắn trên mặt bàn gỗ. Bạn hãy nghe số lượng rồi chọn đúng giỏ.',
      'Owlbert cẩn thận kiểm lại từng món đồ trong phiếu đặt hàng. Bạn hãy nghe kỹ tên món và số lượng.',
      'Làn gió mát mang theo lời gọi món của khách qua sân tháp. Bạn hãy nghe rõ và chọn giỏ hàng.',
    ],
    VS: [
      'Trong sân Vườn Sữa, các giỏ quà nông trại đã bày sẵn sàng. Bạn hãy nghe khách đặt rồi chọn giỏ.',
      'Bamboo đặt bốn giỏ tre cạnh lối đi rợp bóng trúc xanh. Bạn hãy nghe kỹ số đếm của từng món.',
      '{lan} đang phụ thu xếp nông sản sạch cho buổi chợ sáng. Bạn hãy nghe đơn hàng để lấy đúng giỏ.',
      'Nắng lên ấm áp khắp khoảng sân gạch trước hiên Vườn Sữa. Bạn hãy nghe rõ lời dặn và chọn giỏ.',
    ],
  },

  'F-10': {
    BD: [
      '{ong_tu} ngồi bên bến gỗ trò chuyện thân mật cùng khách qua đò. Bạn hãy nghe và trả lời câu hỏi.',
      'Chiếc đò ngang trôi êm ả giữa dòng nước sông hiền hoà. Bạn hãy trả lời câu hỏi bằng tiếng Anh.',
      'Trên bến sông buổi sáng, mọi người gặp nhau đều hỏi thăm lễ phép. Bạn hãy nói câu trả lời phù hợp.',
      '{tom} đứng bên cầu tàu ôn lại mẫu hội thoại ngắn cùng học sinh. Bạn hãy trả lời {tom.title} thật rõ ràng.',
    ],
    TG: [
      'Dưới bóng cánh quạt Tháp Gió, cả nhóm cùng luyện đối đáp ngắn. Bạn hãy nghe và trả lời câu hỏi.',
      'Mimi và Owlbert đặt câu hỏi ôn bài dưới hiên tháp đá. Bạn hãy nói câu trả lời thật rõ ràng.',
      'Gió chiều thổi nhẹ qua dãy ghế gỗ ngoài sân Tháp Gió. Bạn hãy trả lời từng câu hỏi tiếng Anh.',
      '{khoa} ghé thăm câu lạc bộ và bắt chuyện bằng câu hỏi quen thuộc. Bạn hãy trả lời {khoa.title} theo gợi ý.',
    ],
    VS: [
      'Giữa Vườn Sữa yên bình, Bamboo mở đầu buổi trò chuyện buổi sáng. Bạn hãy nghe và trả lời câu hỏi.',
      'Bên rặng trúc xanh, {lan} và {minh} đang tập hỏi đáp theo cặp. Bạn hãy nói câu trả lời phù hợp.',
      'Trước hiên nhà mái đỏ, không khí buổi học nhóm thật ấm cúng. Bạn hãy trả lời từng câu bằng tiếng Anh.',
      'Bé {mai} mỉm cười đặt một câu hỏi nhỏ về bài học hôm nay. Bạn hãy trả lời {mai} thật lễ phép.',
    ],
  },

  'F-11': {
    BD: [
      'Trên bàn gỗ ở bến đò có đặt một xấp thẻ câu ngắn. Bạn hãy đọc kỹ rồi chọn Đúng hoặc Sai.',
      '{ong_tu} nhờ kiểm tra lại mấy dòng ghi chú trước giờ xuất bến. Bạn hãy đọc từng câu trên thẻ.',
      'Gió sông thổi mát qua mái hiên nhà chờ bên Bến Đò. Bạn hãy đọc cẩn thận để phân biệt đúng sai.',
      '{lan} cầm xấp thẻ ôn tập ngồi đợi chuyến đò sang cù lao. Bạn hãy cùng {lan} đọc và kiểm tra câu.',
    ],
    TG: [
      'Owlbert đặt xấp thẻ kiểm tra kiến thức ngay dưới chân Tháp Gió. Bạn hãy đọc câu rồi chọn đáp án.',
      'Mimi lật từng tấm thẻ nhỏ in sẵn một câu tiếng Anh ngắn. Bạn hãy đọc kỹ nghĩa của từng câu.',
      'Trên sân gạch Tháp Gió, buổi ôn bài diễn ra rất trật tự. Bạn hãy đọc và nhận biết câu đúng sai.',
      'Storm mang tới những tấm thẻ tổng hợp từ vựng vừa học xong. Bạn hãy đọc kỹ từng chữ trên thẻ.',
    ],
    VS: [
      'Dưới bóng mát Vườn Sữa, xấp thẻ câu hỏi đã xếp ngay ngắn. Bạn hãy đọc từng thẻ để chọn đáp án.',
      'Bamboo đặt bộ thẻ Đúng Sai lên chiếc chõng tre bên vườn trúc. Bạn hãy đọc kỹ câu tiếng Anh.',
      '{minh} đang rà lại từng câu nhận định trong phiếu bài tập nhỏ. Bạn hãy cùng {minh} đọc và chọn đúng sai.',
      'Buổi chiều ở Vườn Sữa nắng dịu và yên ả khắp lối vườn. Bạn hãy đọc kỹ từng câu rồi trả lời.',
    ],
  },
};

export function buildP4bSeedIntros() {
  const rows = [];
  for (const code of P4B_INTRO_CODES) {
    const codeKey = code.replace('-', '');
    for (const region of P4B_INTRO_REGIONS) {
      const list = RAW_P4B_INTROS[code]?.[region] || [];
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

export const P4B_SEED_INTROS = buildP4bSeedIntros();

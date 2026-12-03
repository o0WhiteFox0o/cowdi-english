// shared/story-season2.js — Kịch bản dẫn nhập Mùa 2 (STD-STORY-VOICE v2.0 — Giọng sách giáo khoa tiểu học).
// TÁCH DỮ LIỆU CHUẨN:
//  - Mỗi ải có trường riêng: intro_vi (lời dẫn truyện), dialogue: { speaker_id, text_en }, scene_id.
//  - KHÔNG khai báo boss riêng ở ải. Boss lấy từ REGIONS[region].boss, TRỪ tập kết mùa (finale: true)
//    được khai báo bossOverride: { pet_id, alt_pet_id } để không lặp Boss đã được giải sương ở tập trước.

import { REGIONS } from './regions.js';

export const NARRATOR_STAGE = 4; // C4 Super
export const BOSS_STAGE = 5;     // C5 Legendary
export const evolutionIndex = (cLevel) => Math.min(4, Math.max(0, cLevel - 1));

export const SEASON2_UNITS = {
  'int-u1': {
    region: 'BD',
    episodeVi: 'Tập 1 · Chuyến đò đầu tiên',
    premiseVi: '{tom} vừa cập Bến Đò Ông Tư. Sương Câm phủ kín bến, mọi người còn ngại mở lời chào khách.',
    seasonThreadVi: '{minh} lần đầu dám chào {tom} bằng tiếng Anh.',
    arrival: { by: 'ong_tu', vi: 'Sương phủ kín bến đò. {tom} mới tới mà chưa ai chào hỏi.', en: 'Hello! Welcome to the river.' },
    landmarks: ['Bến gỗ', 'Ghế khách trên đò', 'Cờ hiệu mũi đò', 'Cọc đếm khách'],
    bossStory: {
      lieVi: 'Hỏi lại là xấu hổ.',
      hushVi: 'Flippy ngược sông lên đón {tom}. Sương làm Flippy ngại hỏi lại, nên ai nói gì cũng gật đầu cho qua.',
      lines: {
        enter: { vi: 'Flippy đứng gật đầu trong sương: "Yes… yes…", nhưng mắt vẫn ngơ ngác.', en: 'Yes… yes… yes…' },
        hit: [
          { vi: 'Đúng rồi. Sương quanh Flippy đã mỏng đi.' },
          { vi: 'Rất tốt. Flippy ngẩng lên lắng nghe.' },
          { vi: 'Chính xác. Flippy không còn gật đầu cho qua nữa.' },
        ],
        wrong: [
          { vi: 'Chưa đúng. Sương quanh Flippy dày thêm một chút.' },
          { vi: 'Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau.' },
        ],
        retreat: { vi: 'Flippy lặn xuống sông. Sương quanh bến tan thêm một khúc.' },
        freed: { vi: 'Flippy mỉm cười: "Chưa hiểu thì hỏi lại, có gì đâu mà ngại."', en: 'Could you say that again?' },
        fail: { vi: 'Flippy vẫn đứng gật đầu trong sương. Bạn hãy ôn lại rồi quay lại sau.' },
      },
      clueVi: 'Sương rút về phía tây, nơi Rừng Tràm. Xa xa có tiếng hú rất khẽ rồi tắt.',
    },
    epilogue: { by: 'ong_tu', vi: 'Nhờ các cháu, {ong_tu.title} cũng học được chữ "Hello".', en: 'Thank you! See you later!' },
  },

  'int-u2': {
    region: 'TG',
    episodeVi: 'Tập 2 · Lá thư không tới',
    premiseVi: 'Tháp Gió là nơi gửi thư của cù lao. Thư của lớp {tom} kẹt trên đỉnh tháp vì lỗi chính tả.',
    seasonThreadVi: '{minh} gửi được lá thư tiếng Anh đầu tiên dù còn lỗi.',
    arrival: { by: 'storm', vi: 'Gió thổi đều mà thư chưa bay đi. Sương đang phủ kín đỉnh tháp.', en: "Let's do it together." },
    landmarks: ['Hòm thư lớp học', 'Chong chóng đo gió', 'Bảng tin nghề nghiệp', 'Sân tập dưới chân tháp'],
    bossStory: {
      lieVi: 'Đúng luật là đủ.',
      hushVi: 'Owlbert là thủ thư Tháp Gió. Sương khiến Owlbert gạch đỏ mọi chữ sai nên cả tháp im lặng.',
      lines: {
        enter: { vi: 'Owlbert cầm bút đỏ, khẽ nói: "Sai… sai…", cả tháp im phăng phắc.', en: 'Wrong… wrong… wrong…' },
        hit: [
          { vi: 'Đúng rồi. Owlbert hạ cây bút đỏ xuống.' },
          { vi: 'Rất tốt. Một lá thư vừa bay khỏi tháp.' },
          { vi: 'Chính xác. Owlbert gật đầu, không gạch chữ nào.' },
        ],
        wrong: [
          { vi: 'Chưa đúng. Owlbert gạch thêm một nét đỏ.' },
          { vi: 'Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau.' },
        ],
        retreat: { vi: 'Owlbert bay vào thư viện, mang theo một lá thư chưa gạch.' },
        freed: { vi: 'Owlbert gác bút đỏ xuống và lắng nghe ý người viết trước.', en: 'What do you mean?' },
        fail: { vi: 'Sương vẫn bao quanh đỉnh tháp. Bạn hãy ôn lại rồi quay lại sau.' },
      },
      clueVi: 'Trong chồng thư có một lá không ghi tên. Nét chữ giống vết cào trên thân tràm.',
    },
    epilogue: { by: 'storm', vi: 'Những lá thư đã bay đi khắp cù lao. Ai cũng vui mừng nhận tin.', en: "Let's do it together!" },
  },

  'int-u3': {
    region: 'VS',
    episodeVi: 'Tập 3 · Rừng trúc không lên tiếng',
    premiseVi: 'Sương Câm lấy mất tiếng của Linh Trúc sau Vườn Sữa. Cả rặng trúc đứng lặng im.',
    seasonThreadVi: '{minh} mời {lan} về nhà mới và trò chuyện bằng tiếng Anh.',
    arrival: { by: 'bamboo', vi: 'Rừng trúc sau vườn bỗng im ắng lạ thường. Lá trúc đứng yên trong gió.', en: 'How do you feel?' },
    homecoming: { by: 'cowdi', vi: 'Cả nhóm đã về tới Vườn Sữa. Hôm nay rặng trúc im lặng khác thường.', en: 'Tell me more!' },
    landmarks: ['Dây phơi đồ', 'Ngôi nhà mái đỏ', 'Lối vào rừng trúc', 'Sân hội cuối tuần'],
    bossStory: {
      lieVi: 'Rừng cần im lặng mới bình yên.',
      hushVi: 'Linh Trúc nghĩ rằng rừng phải im mới yên bình. Sương lấy mất tiếng gọi nhau của cả khu rừng.',
      lines: {
        enter: { vi: 'Linh Trúc mở miệng mà không ra tiếng. Lá trúc đứng im.', en: '…' },
        hit: [
          { vi: 'Đúng rồi. Cả rặng trúc rung lá.' },
          { vi: 'Rất tốt. Linh Trúc quay sang nhìn bạn.' },
          { vi: 'Chính xác. Lá trúc bắt đầu rì rào.' },
        ],
        wrong: [
          { vi: 'Chưa đúng. Lá trúc lại đứng im.' },
          { vi: 'Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau.' },
        ],
        retreat: { vi: 'Linh Trúc lùi vào sâu trong rừng. Lá trúc đã bắt đầu rì rào.' },
        freed: { vi: 'Linh Trúc cất tiếng trong trẻo. Rừng xanh sống nhờ tiếng gọi nhau.', en: 'Can you hear me?' },
        fail: { vi: 'Rừng trúc vẫn còn im lặng. Bạn hãy ôn lại rồi quay lại sau.' },
      },
      clueVi: 'Sương rút về phía Rừng Tràm. Lần này tiếng hú nghe gần hơn rồi lại tắt.',
    },
    epilogue: { by: 'bamboo', vi: 'Cả khu rừng đã rì rào trở lại trong nắng sớm.', en: 'How do you feel now?' },
  },

  'int-u4': {
    region: 'CNS',
    episodeVi: 'Tập 4 · Những chữ nhỏ trên bia đá',
    premiseVi: 'Lớp {tom} đi dã ngoại ở Chín Nhánh Sông. Sương Câm che khuất những chữ nhỏ trên bia đá cổ.',
    seasonThreadVi: '{minh} dám đặt câu hỏi bằng tiếng Anh trước cả lớp.',
    arrival: { by: 'draco', vi: 'Chín nhánh sông lưu giữ những chữ cổ của cù lao. Hôm nay sương phủ kín bia đá.', en: 'The old words are gone.' },
    homecoming: { by: 'sparky', vi: 'Đoàn thuyền đã tới Chín Nhánh Sông. Bờ bãi hiện ra sau màn sương mỏng.', en: 'Here I go!' },
    landmarks: ['Kho đồ thất lạc trên ghe', 'Đài ngắm trăng', 'Tiệm sách ven sông', 'Mái đình cổ', 'Bãi đua ghe'],
    bossStory: {
      lieVi: 'Phải chuẩn bị thật kỹ mới được nói.',
      hushVi: 'Sparky mê học quy tắc ngữ pháp. Sương làm Sparky tin rằng chưa thuộc hết sách thì chưa được nói.',
      lines: {
        enter: { vi: 'Sparky đứng nhẩm quy tắc trong sương, môi mấp máy mà chưa thành câu.', en: 'Not yet… not yet…' },
        hit: [
          { vi: 'Đúng rồi. Một chữ cổ hiện lại trên bia đá.' },
          { vi: 'Rất tốt. Đốm lửa trên đuôi Sparky sáng lên.' },
          { vi: 'Chính xác. Sparky thôi lẩm nhẩm và quay sang nhìn bạn.' },
        ],
        wrong: [
          { vi: 'Chưa đúng. Bia đá mờ thêm một chút.' },
          { vi: 'Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau.' },
        ],
        retreat: { vi: 'Sparky lùi về nhánh sông xa. Cuốn sổ quy tắc đã khép lại.' },
        freed: { vi: 'Sparky mỉm cười: "Cứ mạnh dạn mở lời, sai đâu sửa đó."', en: 'Here I go!' },
        fail: { vi: 'Sương vẫn phủ mờ bia đá. Bạn hãy ôn lại rồi quay lại sau.' },
      },
      clueVi: 'Sau bia đá có một hàng dấu cào mảnh hướng thẳng về phía Rừng Tràm.',
    },
    epilogue: { by: 'draco', vi: 'Những dòng chữ trên bia đá cổ đã sáng rõ trở lại.', en: 'Interesting… very interesting.' },
  },

  'int-u5': {
    region: 'CN',
    episodeVi: 'Tập 5 · Phiên chợ im tiếng',
    premiseVi: 'Chợ Nổi họp từ sớm trên mặt sông. Foxie lúc nào cũng đòi phần thắng nên mọi ghe hàng ngại trò chuyện.',
    seasonThreadVi: '{minh} lần đầu chỉ đường cho du khách bằng tiếng Anh.',
    arrival: { by: 'minh', vi: 'Chợ Nổi đông ghe thuyền mà im ắng khác thường. Chưa ai mở lời hỏi giá.', en: 'Excuse me, how much is it?' },
    landmarks: ['Quán trà trên ghe', 'Đồng hồ đầu bến', 'Bưu điện bên chợ', 'Cây bẹo sạp quà'],
    bossStory: {
      lieVi: 'Nói chuyện là phải thắng.',
      hushVi: 'Foxie từ Rừng Tràm xuống chợ. Sương khiến Foxie mặc cả gay gắt làm cả chợ ngại mở lời.',
      lines: {
        enter: { vi: 'Foxie đứng chắn giữa chợ: "Giá đó không được." Cả dãy ghe im lặng.', en: 'No deal! I always win!' },
        hit: [
          { vi: 'Đúng rồi. Một ghe hàng cất tiếng rao trở lại.' },
          { vi: 'Rất tốt. Foxie vểnh tai lắng nghe.' },
          { vi: 'Chính xác. Chợ nổi đông vui thêm một chút.' },
        ],
        wrong: [
          { vi: 'Chưa đúng. Foxie cụp tai lại.' },
          { vi: 'Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau.' },
        ],
        retreat: { vi: 'Foxie lùi về cuối chợ. Tiếng rao hàng vang lên rộn ràng.' },
        freed: { vi: 'Foxie mỉm cười ôn tồn: "Biết lắng nghe nhau mới thật là trò chuyện."', en: 'What do you think?' },
        fail: { vi: 'Phiên chợ vẫn còn im ắng. Bạn hãy ôn lại rồi quay lại sau.' },
      },
      clueVi: 'Foxie kể rằng đêm nào ở Rừng Tràm cũng vang lên một tiếng hú buồn rồi tắt.',
    },
    epilogue: { by: 'tom', vi: '{minh} đã chỉ đường rất rõ ràng. {tom} mỉm cười khen ngợi học trò.', en: 'Well done, {minh.name_en}!' },
  },

  'int-u6': {
    region: 'BS',
    episodeVi: 'Tập 6 · Những dòng chữ trên cát',
    premiseVi: 'Bến Sóng đón khách từ khắp nơi. Từ khi sương kéo về, Pingu chỉ viết chữ lên cát rồi xoá đi.',
    seasonThreadVi: '{lan} kể lại chuyến đi của gia đình bằng tiếng Anh trước lớp.',
    arrival: { by: 'leafy', vi: 'Sóng biển vỗ đều vào bờ cát. Bến cảng vắng tiếng hát quen thuộc của Pingu.', en: 'Little by little.' },
    homecoming: { by: 'flippy', vi: 'Thuyền nhỏ đã cập Bến Sóng. Gió biển thổi mát rượi dọc bờ cát.', en: 'Could you say that again?' },
    landmarks: ['Quán đầu sóng', 'Nhà chờ đón khách', 'Ngọn hải đăng', 'Bếp lửa nhà chài', 'Bãi cát viết chữ'],
    bossStory: {
      lieVi: 'Nói ra thì bị cười; viết thì an toàn.',
      hushVi: 'Pingu từng hát hay nhất Bến Sóng. Một lần hát nhầm bị chê cười, Pingu chỉ viết lên cát rồi xoá.',
      lines: {
        enter: { vi: 'Pingu cặm cụi viết lên cát. Sóng vỗ tới xoá sạch từng dòng chữ.', en: 'Shh…' },
        hit: [
          { vi: 'Đúng rồi. Sóng ngân lên một nốt trong trẻo.' },
          { vi: 'Rất tốt. Pingu lắc lư theo nhịp sóng.' },
          { vi: 'Chính xác. Một khúc sương trên sóng vừa tan.' },
        ],
        wrong: [
          { vi: 'Chưa đúng. Sóng xô lệch một nhịp.' },
          { vi: 'Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau.' },
        ],
        retreat: { vi: 'Pingu lùi ra mép nước và khẽ ngân nga theo tiếng sóng.' },
        freed: { vi: 'Pingu cất tiếng hát trong trẻo bên bờ biển đầy nắng.', en: 'Let me try again.' },
        fail: { vi: 'Bến Sóng vẫn còn vắng tiếng hát. Bạn hãy ôn lại rồi quay lại sau.' },
      },
      clueVi: 'Cạnh dòng chữ trên cát có hàng dấu chân sói hướng về phía Rừng Tràm.',
    },
    epilogue: { by: 'leafy', vi: 'Tiếng hát đã vang lại khắp Bến Sóng lúc chiều buông.', en: 'Little by little, we sing again.' },
  },

  'int-u7': {
    region: 'RM',
    episodeVi: 'Tập 7 · Mầm non không dám nhú',
    premiseVi: 'Mùa xuân về mà mầm non ở Rẫy Mầm chưa chịu nhú lên. Cây nhỏ còn rụt rè dưới làn sương.',
    seasonThreadVi: '{minh} hiểu rằng một việc giúp đỡ nhỏ cũng rất đáng quý.',
    arrival: { by: 'paddy', vi: 'Đất rẫy đã ẩm mềm sau cơn mưa nhỏ. Những mầm cây vẫn nằm yên dưới đất.', en: 'The seeds are still sleeping.' },
    homecoming: { by: 'sprout', vi: 'Con đường đất dẫn về Rẫy Mầm xanh mát. Sương sớm còn đọng trên lá non.', en: 'I can do a little.' },
    landmarks: ['Vườn hoa đầu rẫy', 'Chòi học tập trên rẫy', 'Chợ phiên đầu làng', 'Trạm xá làng'],
    bossStory: {
      lieVi: 'Phải lớn mới làm được.',
      hushVi: 'Sprout là mầm măng nhỏ nhất rẫy. Sương khiến Sprout nghĩ rằng cây nhỏ chưa làm được việc gì.',
      lines: {
        enter: { vi: 'Sprout co mình trong sương: "Cháu còn nhỏ lắm, chưa giúp được ai."', en: 'I am too small…' },
        hit: [
          { vi: 'Đúng rồi. Sprout nhú cao thêm một chút.' },
          { vi: 'Rất tốt. Một lá non vừa mở ra trên rẫy.' },
          { vi: 'Chính xác. Sprout ngẩng lên, mắt sáng rỡ.' },
        ],
        wrong: [
          { vi: 'Chưa đúng. Mầm non vẫn còn cúi đầu.' },
          { vi: 'Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau.' },
        ],
        retreat: { vi: 'Sprout lùi về luống đất ấm, thân măng đã cao hơn hôm qua.' },
        freed: { vi: 'Sprout vươn thẳng lên đón nắng. Việc nhỏ mấy cũng có ích.', en: 'I can do a little.' },
        fail: { vi: 'Sương sớm vẫn phủ trên rẫy. Bạn hãy ôn lại rồi quay lại sau.' },
      },
      clueVi: 'Bà Ginseng kể rằng xưa kia Rừng Tràm có một tiếng hú rất hay rồi bỗng tắt hẳn.',
    },
    epilogue: { by: 'ginseng', vi: 'Cả rẫy mầm non đã vươn lá xanh tươi dưới nắng mai.', en: 'Once upon a time…' },
  },

  'int-u8': {
    region: 'RT',
    episodeVi: 'Tập 8 · Tiếng hú cuối cùng',
    premiseVi: 'Lớp {tom} đi thực tế ở Rừng Tràm. Khu rừng im ắng, còn thủ lĩnh Leo đứng lặng ở bìa rừng.',
    seasonThreadVi: '{minh} và {lan} chuẩn bị bài thuyết trình đầu tiên trước trường.',
    arrival: { by: 'foxie', vi: 'Lối mòn dẫn vào Rừng Tràm phủ đầy lá khô. Hôm nay cả lớp cùng vào rừng tìm hiểu.', en: 'What do you think it is?' },
    homecoming: { by: 'leo', vi: 'Hàng tràm cao vút soi bóng xuống mặt nước phẳng lặng.', en: "I don't know yet." },
    landmarks: ['Lều trại của lớp', 'Tháp canh lửa', 'Bục đá giữa rừng'],
    bossStory: {
      lieVi: 'Thủ lĩnh không được nói không biết.',
      hushVi: 'Leo là thủ lĩnh Rừng Tràm. Sương khiến Leo ngại thú nhận rằng chính Leo cũng chưa rõ nguyên nhân.',
      lines: {
        enter: { vi: 'Leo đứng chắn lối vào rừng: "Mọi việc vẫn bình thường, đừng hỏi thêm."', en: 'Everything is fine. No questions!' },
        hit: [
          { vi: 'Đúng rồi. Leo dừng bước và ngẫm nghĩ.' },
          { vi: 'Rất tốt. Sương trước mặt Leo mỏng đi.' },
          { vi: 'Chính xác. Leo nhìn bạn lâu hơn một chút.' },
        ],
        wrong: [
          { vi: 'Chưa đúng. Leo bước tới thêm một bước.' },
          { vi: 'Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau.' },
        ],
        retreat: { vi: 'Leo lùi vào bóng tràm. Ánh mắt vị thủ lĩnh đã dịu lại.' },
        freed: { vi: 'Leo điềm đạm gật đầu: "Chưa biết thì thành thật nói chưa biết."', en: "I don't know yet." },
        fail: { vi: 'Rừng tràm vẫn còn chìm trong sương. Bạn hãy ôn lại rồi quay lại sau.' },
      },
      clueVi: 'Cả nhóm lặng yên lắng nghe. Một tiếng hú vang lên, rồi Shadow chậm rãi bước ra khỏi rừng.',
    },
    epilogue: { by: 'shadow', vi: 'Xưa kia bị chê tiếng hú dở, Shadow im lặng mãi nên làn sương mới sinh ra.', en: 'Can I say something?' },
  },

  'int-u9': {
    region: 'DDL',
    episodeVi: 'Tập 9 · Đêm hội đèn lồng',
    premiseVi: 'Đồi Đèn Lồng chuẩn bị mở hội lớn. Pumpkin còn ngại kể về phong tục quê nhà vì sợ khác lạ.',
    seasonThreadVi: 'Shadow tập cất tiếng trở lại, còn cả cù lao học cách lắng nghe.',
    arrival: { by: 'monk', vi: 'Đêm hội trên đồi sắp bắt đầu. Gió chiều thổi nhẹ qua những dãy đèn lồng.', en: 'Breathe, then speak.' },
    homecoming: { by: 'pumpkin', vi: 'Con dốc nhỏ dẫn lên Đồi Đèn Lồng rực sáng ánh chiều.', en: 'In my country, we…' },
    landmarks: ['Bãi cỏ chân đồi', 'Bảng tin đầu đồi', 'Con đường đèn lồng'],
    bossStory: {
      lieVi: 'Lễ của mình lạ, đừng kể.',
      hushVi: 'Pumpkin tới từ phương xa. Sương làm Pumpkin sợ lễ hội quê nhà khác lạ nên tắt đèn ngồi yên.',
      lines: {
        enter: { vi: 'Pumpkin tắt đèn lồng và nép sau làn sương dưới chân đồi.', en: 'It is too strange…' },
        hit: [
          { vi: 'Đúng rồi. Thêm một chiếc đèn lồng sáng lên.' },
          { vi: 'Rất tốt. Pumpkin ló đầu ra khỏi sương.' },
          { vi: 'Chính xác. Đêm hội sáng thêm một góc.' },
        ],
        wrong: [
          { vi: 'Chưa đúng. Một chiếc đèn lồng chập chờn.' },
          { vi: 'Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau.' },
        ],
        retreat: { vi: 'Pumpkin lùi về cuối đồi, hai tay ôm chiếc đèn lồng ấm sáng.' },
        freed: { vi: 'Pumpkin thắp đèn lồng sáng rực và vui vẻ kể chuyện quê hương.', en: 'In my country, we…' },
        fail: { vi: 'Con đường đèn lồng vẫn còn tối. Bạn hãy ôn lại rồi quay lại sau.' },
      },
      clueVi: 'Dưới chân đồi, Shadow khẽ ngân tiếng theo nhịp trống hội trong sự trân trọng của mọi người.',
    },
    epilogue: { by: 'monk', vi: 'Mọi người trên đồi đều chăm chú lắng nghe câu chuyện của nhau.', en: 'Thank you for listening.' },
  },

  'int-u10': {
    region: 'CN',
    finale: true,
    bossOverride: { pet_id: 'paddy', alt_pet_id: 'mimi' },
    episodeVi: 'Tập 10 · Hướng dẫn viên nhí ở Chợ Nổi',
    premiseVi: 'Chợ Nổi mở hội lớn đón du khách. Paddy còn e dè vì nghĩ tiếng Anh chỉ dành cho người phương xa.',
    seasonThreadVi: '{minh} tự tin làm hướng dẫn viên nhí đón khách tại Chợ Nổi.',
    arrival: { by: 'tom', vi: 'Hội chợ năm nay đón rất đông du khách. {tom} tin tưởng giao nhiệm vụ cho {minh}.', en: 'You can do it, {minh.name_en}!' },
    landmarks: ['Văn phòng hội chợ', 'Gian hàng khoa học', 'Bến đón khách cuối chợ'],
    bossStory: {
      lieVi: 'Tiếng Anh là của người khác.',
      hushVi: 'Paddy quen làm việc ngoài đồng lúa. Sương khiến Paddy ngại ngần, đứng nhìn du khách mà chưa dám chào.',
      lines: {
        enter: { vi: 'Paddy đứng lặng ở đầu bến: "Tiếng Anh là tiếng của người xứ khác."', en: 'English is not for me…' },
        hit: [
          { vi: 'Đúng rồi. Paddy ngẩng lên nhìn bạn.' },
          { vi: 'Rất tốt. Một du khách vẫy tay chào Paddy.' },
          { vi: 'Chính xác. Sương quanh cù lao tan thêm một khúc.' },
        ],
        wrong: [
          { vi: 'Chưa đúng. Paddy lại cúi đầu.' },
          { vi: 'Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau.' },
        ],
        retreat: { vi: 'Paddy lùi về bến sông, miệng khẽ nhẩm lại câu chào tiếng Anh.' },
        freed: { vi: 'Paddy mỉm cười chào khách phương xa bằng cả tiếng Anh lẫn tiếng Việt.', en: 'In Vietnamese, we say "xin chào".' },
        fail: { vi: 'Sương vẫn còn vương trên bến chợ. Bạn hãy ôn lại rồi quay lại sau.' },
      },
      clueVi: 'Shadow cất tiếng hú vang dài. Cả cù lao lắng nghe và làn sương tan hết.',
    },
    epilogue: { by: 'minh', vi: '{minh} đã tự tin trò chuyện cùng du khách trên bến sông quê nhà.', en: 'Thank you for coming with me!' },
  },
};

// Mỗi ải tách bạch: intro_vi (lời dẫn truyện), dialogue ({ speaker_id, text_en }), scene_id.
export const SEASON2_LESSONS = {
  // ── int-u1 · Bến Đò Ông Tư (Câu mẫu chuẩn Sonny duyệt) ──────────────────
  greetings: {
    unit: 'int-u1', landmark: 0, scene_id: 'bd_ben_go',
    intro_vi: 'Sáng sớm, {tom} theo đò sang làng. Trên bến, chưa ai dám chào {tom.title}. Bạn hãy chào {tom.title} thật lễ phép.',
    dialogue: { speaker_id: 'ong_tu', text_en: 'Good morning! Nice to meet you.' },
    slots: {
      intro:  { vi: 'Hello, hi, good morning là những lời chào đầu tiên. Bạn hãy làm quen với từng lời chào.', en: 'Hello! Hi! Good morning!' },
      listen: { vi: 'Một vị khách bước lên đò và hỏi {ong_tu}. {ong_tu.title} nghe không rõ. Bạn hãy nghe và cho {ong_tu.title} biết khách nói gì.', en: 'Nice to meet you!' },
      read:   { vi: 'Tấm bảng ở bến đò đã cũ, chữ mờ đi nhiều. Bạn hãy đọc lại lời chào trên tấm bảng.', en: 'Welcome! Please sit here.' },
      write:  { vi: '{ong_tu} muốn viết lại lời chào lên tấm bảng gỗ. Bạn hãy viết giúp {ong_tu.title}.', en: 'Good morning, {tom.en}!' },
      speak:  { vi: '{tom} đang đứng trước mặt bạn. Bạn hãy chào {tom.title} bằng tiếng Anh.', en: "Hello! I'm {minh.name_en}." },
      boss:   { vi: 'Xa xa, có bóng ai đứng gật đầu mãi trong sương. Bạn hãy lại gần hỏi thăm.', en: 'Excuse me, are you okay?' },
    },
    afterVi: 'Bến gỗ sáng lên. {tom} mỉm cười chào lại mọi người.',
  },
  family: {
    unit: 'int-u1', landmark: 1, scene_id: 'bd_ghe_khach',
    intro_vi: 'Trên đò, {lan} cho {minh} xem tấm ảnh gia đình. Sương làm mờ mấy gương mặt. Bạn hãy gọi tên từng người.',
    dialogue: { speaker_id: 'lan', text_en: 'This is my mother.' },
    slots: {
      intro:  { vi: 'Bố, mẹ, anh, chị là những người thân trong gia đình. Bạn hãy học tên gọi từng người.', en: 'Father, mother, brother, sister.' },
      listen: { vi: '{lan} chỉ vào từng người trong ảnh và kể. Bạn hãy nghe xem đó là ai.', en: 'This is my father.' },
      read:   { vi: 'Mặt sau tấm ảnh có ghi tên từng người. Bạn hãy đọc xem ai là ai.', en: 'My grandfather and grandmother.' },
      write:  { vi: '{lan} muốn viết vài dòng giới thiệu gia đình gửi {tom}. Bạn hãy ghép câu giúp {lan}.', en: 'I have one brother.' },
      speak:  { vi: '{ong_tu} nhìn tấm ảnh và hỏi: "Ai đây cháu?" Bạn hãy trả lời giúp {lan}.', en: 'She is my mother.' },
      boss:   { vi: 'Ở mũi đò, một bóng ai đứng lặng im trong sương. Bạn hãy lại xem đó là ai.', en: 'Who is that?' },
    },
    afterVi: 'Ghế khách trên đò sáng lên. {ong_tu} đã nhớ tên cả nhà {lan}.',
  },
  colors: {
    unit: 'int-u1', landmark: 2, scene_id: 'bd_co_hieu',
    intro_vi: 'Lá cờ hiệu trên mũi đò đã bạc hết màu. Bạn hãy cùng {lan} gọi lại tên từng màu.',
    dialogue: { speaker_id: 'lan', text_en: 'What color do you like?' },
    slots: {
      intro:  { vi: 'Đỏ, xanh, vàng, tím đều có tên tiếng Anh. Bạn hãy học tên từng màu.', en: 'Red, blue, yellow, green.' },
      listen: { vi: 'Cô bán áo trên đò đang rao từng màu áo. Bạn hãy nghe xem cô rao màu gì.', en: 'I like the blue shirt.' },
      read:   { vi: 'Bảng giá áo đã phai, chỉ còn vài dòng đọc được. Bạn hãy đọc và tìm màu áo trên bảng.', en: 'It is a pink T-shirt.' },
      write:  { vi: 'Bé {mai} thích áo màu hồng và màu tím. Bạn hãy ghép câu giúp {lan} ghi lại.', en: '{mai.name_en} loves pink and purple.' },
      speak:  { vi: 'Cả lớp muốn biết {tom} thích màu gì. Bạn hãy hỏi {tom.title} bằng tiếng Anh.', en: 'What color do you like?' },
      boss:   { vi: 'Cờ vừa có màu thì sương xám lại kéo về. Bạn hãy ra mũi đò xem có chuyện gì.', en: 'Where are the colors?' },
    },
    afterVi: 'Cờ hiệu tung bay đủ màu. Chiếc đò rực rỡ giữa dòng sông.',
  },
  numbers: {
    unit: 'int-u1', landmark: 3, scene_id: 'bd_coc_dem',
    intro_vi: 'Khách lên đò mỗi lúc một đông. {ong_tu} đếm mãi không xong. Bạn hãy giúp {ong_tu.title} đếm khách.',
    dialogue: { speaker_id: 'ong_tu', text_en: 'How many people are there?' },
    slots: {
      intro:  { vi: 'One, two, three là cách đếm bằng tiếng Anh. Bạn hãy cùng đếm từng số.', en: 'One, two, three…' },
      listen: { vi: 'Một vị khách nói số vé, nhưng gió sông thổi bạt tiếng. Bạn hãy nghe xem khách mua mấy vé.', en: 'Two tickets, please.' },
      read:   { vi: 'Cuốn sổ đếm khách của {ong_tu.title} bị nước sông làm ướt. Bạn hãy đọc lại số khách.', en: 'There are twelve people.' },
      write:  { vi: '{ong_tu} cần ghi số khách lên cọc gỗ. Bạn hãy viết giúp {ong_tu.title}.', en: 'Fifteen people on the boat.' },
      speak:  { vi: 'Bé {mai} hỏi bạn năm nay bao nhiêu tuổi. Bạn hãy trả lời bằng tiếng Anh.', en: 'I am ten years old.' },
      boss:   { vi: 'Đò ra giữa sông lại gặp bóng ai gật đầu trong sương. Bạn hãy lại gần chào hỏi.', en: 'Hello? Are you okay?' },
    },
    afterVi: 'Cọc đếm khách sáng lên. Đò rời bến, sương mỏng dần.',
  },

  // ── int-u2 · Tháp Gió ───────────────────────────────────────────────────
  school: {
    unit: 'int-u2', landmark: 0, scene_id: 'tg_hom_thu',
    intro_vi: 'Gió trên Tháp Gió thổi bay giấy ghi chú của lớp {tom}. Bạn hãy thu xếp lại từng tờ giấy.',
    dialogue: { speaker_id: 'tom', text_en: 'Open your notebooks, please!' },
    slots: {
      intro:  { vi: 'Book, pencil, desk là những đồ dùng quen thuộc ở trường. Bạn hãy học tên từng đồ vật.', en: 'Book, pencil, notebook.' },
      listen: { vi: '{tom} đọc thời khoá biểu cho cả lớp giữa tiếng gió. Bạn hãy nghe xem {minh} thích môn học nào.', en: 'English is my favorite subject.' },
      read:   { vi: 'Lá thư {tom.title} gửi cả lớp bị mờ vài chữ. Bạn hãy đọc xem thư viện nằm ở đâu.', en: 'The library is next to the classroom.' },
      write:  { vi: 'Storm đang chờ nhận thư mới để mang lên tháp. Bạn hãy ghép câu giúp {tom.title}.', en: 'The pencil is on the desk.' },
      speak:  { vi: '{lan} tìm chưa thấy chiếc bút chì trên bàn. Bạn hãy nói cho {lan} biết chỗ để bút.', en: 'Your pencil is on the desk.' },
      boss:   { vi: 'Trên đỉnh tháp phủ sương, có bóng ai đang cầm bút đỏ gạch chữ. Bạn hãy lên tháp tìm hiểu.', en: 'Who is in the tower?' },
    },
    afterVi: 'Tập ghi chú của lớp đã ngay ngắn. Storm cất cánh mang thư đi.',
  },
  weather: {
    unit: 'int-u2', landmark: 1, scene_id: 'tg_chong_chong',
    intro_vi: 'Trên đỉnh Tháp Gió, nắng mưa thay đổi từng buổi. Bạn hãy cùng Owlbert theo dõi thời tiết hôm nay.',
    dialogue: { speaker_id: 'owlbert', text_en: "What's the weather like today?" },
    slots: {
      intro:  { vi: 'Sunny, rainy, windy, cloudy là các từ chỉ thời tiết. Bạn hãy làm quen với từng từ.', en: 'Sunny, rainy, windy, cloudy.' },
      listen: { vi: 'Chiếc chong chóng trên tháp quay đều và báo tin. Bạn hãy nghe xem hôm nay trời thế nào.', en: 'It is sunny and warm.' },
      read:   { vi: 'Bảng dự báo trên tháp chỉ còn rõ vài dòng. Bạn hãy đọc xem ngày Chủ nhật thời tiết ra sao.', en: 'Sunday may be cloudy.' },
      write:  { vi: 'Mimi cần chép bản tin thời tiết vào sổ trực. Bạn hãy viết lại câu này giúp Mimi.', en: 'It is windy today.' },
      speak:  { vi: 'Mimi muốn biết bạn yêu thích mùa nào trong năm. Bạn hãy trả lời bằng tiếng Anh.', en: 'I like spring.' },
      boss:   { vi: 'Gió đổi chiều kéo theo làn sương xám quanh đỉnh tháp. Bạn hãy bước lên kiểm tra.', en: 'The fog is coming!' },
    },
    afterVi: 'Chong chóng tre quay đều trong nắng. Mimi đã nhớ tên bốn mùa.',
  },
  jobs: {
    unit: 'int-u2', landmark: 2, scene_id: 'tg_bang_tin',
    intro_vi: 'Dưới chân Tháp Gió, các cô chú làm nhiều nghề đang chờ nhận thư. Bạn hãy cùng {khoa} phân loại thư.',
    dialogue: { speaker_id: 'khoa', text_en: 'What does your father do?' },
    slots: {
      intro:  { vi: 'Doctor, nurse, farmer là tên gọi những nghề nghiệp quanh làng. Bạn hãy học tên từng nghề.', en: 'Doctor, nurse, farmer.' },
      listen: { vi: 'Storm đọc danh sách người nhận thư dưới chân tháp. Bạn hãy nghe xem chú ấy làm nghề gì.', en: 'He is an engineer.' },
      read:   { vi: 'Mấy tấm thẻ nghề nghiệp trên bảng tin bị gió thổi lệch. Bạn hãy đọc xem bác nông dân làm việc gì.', en: 'A farmer grows rice.' },
      write:  { vi: '{khoa} muốn gửi tấm thiệp cảm ơn cô y tá ở trạm xá. Bạn hãy ghép câu giúp {khoa.title}.', en: 'She is a nurse.' },
      speak:  { vi: '{khoa} hỏi về nghề nghiệp mơ ước của bạn sau này. Bạn hãy trả lời {khoa.title} bằng tiếng Anh.', en: 'I want to be a pilot.' },
      boss:   { vi: 'Tấm thiệp vừa viết xong lại có vết gạch đỏ trong sương. Bạn hãy đi tìm người đã gạch.', en: 'Is it wrong?' },
    },
    afterVi: 'Bảng tin dưới chân tháp sáng rõ. Mọi người đều nhận đúng thư của mình.',
  },
  body: {
    unit: 'int-u2', landmark: 3, scene_id: 'tg_san_tap',
    intro_vi: 'Buổi sáng dưới chân tháp không khí mát lành. {tom} hướng dẫn cả lớp tập thể dục. Bạn hãy tập cùng {lan}.',
    dialogue: { speaker_id: 'lan', text_en: 'Raise your arm, please.' },
    slots: {
      intro:  { vi: 'Head, arm, leg là tên các bộ phận trên cơ thể. Bạn hãy làm quen với từng từ.', en: 'Head, eye, ear, nose.' },
      listen: { vi: '{tom} đọc nhịp từng động tác khởi động buổi sáng. Bạn hãy nghe xem {tom.title} nhắc xoay bộ phận nào.', en: 'Turn your head slowly.' },
      read:   { vi: 'Bảng hướng dẫn thể dục đặt ngay đầu sân tập. Bạn hãy đọc xem động tác tiếp theo là gì.', en: 'Stretch your legs.' },
      write:  { vi: '{lan} chép lại lời dặn giữ vệ sinh sau giờ tập. Bạn hãy ghép câu giúp {lan}.', en: 'Wash your hands.' },
      speak:  { vi: '{minh} bị mỏi bàn chân sau quãng đường đi bộ. Bạn hãy nói giúp {minh} với {tom.title}.', en: 'My foot hurts.' },
      boss:   { vi: 'Bài khởi động vừa xong thì sương lại phủ quanh cầu thang tháp. Bạn hãy cùng cả lớp bước lên.', en: "Let's go up the tower!" },
    },
    afterVi: 'Sân tập tràn ngập nắng sớm. Cả lớp khoẻ khoắn bước lên cầu thang tháp.',
  },

  // ── int-u3 · Vườn Sữa ───────────────────────────────────────────────────
  clothing: {
    unit: 'int-u3', landmark: 0, scene_id: 'vs_day_phoi',
    intro_vi: 'Sáng nay bé {mai} ra Vườn Sữa thăm Cowdi. Bạn hãy giúp {mai} chọn trang phục gọn gàng.',
    dialogue: { speaker_id: 'mai', text_en: 'What should I wear today?' },
    slots: {
      intro:  { vi: 'Shirt, jeans, socks, hat là tên các món trang phục hàng ngày. Bạn hãy học tên từng món.', en: 'Shirt, jeans, socks, hat.' },
      listen: { vi: '{minh} dặn em gái chuẩn bị đồ trước khi đi. Bạn hãy nghe xem {mai} cần mang mấy đôi tất.', en: 'Two pairs of socks, please.' },
      read:   { vi: 'Mẹ để lại mảnh giấy dặn dò trước chuyến đi xa. Bạn hãy đọc xem thời tiết ban đêm ra sao.', en: 'Da Lat gets cold at night.' },
      write:  { vi: '{mai} muốn dán mảnh giấy nhắc chỗ để giày bên cửa. Bạn hãy viết câu này giúp {mai}.', en: 'My shoes are by the door.' },
      speak:  { vi: '{mai} nhìn sang và hỏi: "Hôm nay bạn mặc áo gì?" Bạn hãy trả lời {mai} bằng tiếng Anh.', en: 'I am wearing a T-shirt.' },
      boss:   { vi: 'Từ phía rừng trúc, một làn gió lạnh kèm sương trắng thổi về. Bạn hãy đi tới bìa rừng quan sát.', en: 'Why is it so quiet?' },
    },
    afterVi: 'Khoảng sân phơi nắng vàng ươm. Bé {mai} đã chọn xong bộ quần áo gọn đẹp.',
  },
  house: {
    unit: 'int-u3', landmark: 1, scene_id: 'vs_nha_mai_do',
    intro_vi: 'Gia đình {minh} vừa chuyển về ngôi nhà mái đỏ cạnh Vườn Sữa. Bạn hãy cùng {minh} đón {lan} tới thăm nhà.',
    dialogue: { speaker_id: 'minh', text_en: 'Welcome to our new house!' },
    slots: {
      intro:  { vi: 'Kitchen, bedroom, living room là tên các căn phòng trong nhà. Bạn hãy làm quen với từng phòng.', en: 'Kitchen, bedroom, living room.' },
      listen: { vi: '{minh} dẫn bạn đi thăm từng gian phòng mới. Bạn hãy nghe xem phòng bếp nằm cạnh phòng nào.', en: 'The kitchen is next to the living room.' },
      read:   { vi: 'Sơ đồ ngôi nhà có ghi tên đồ đạc từng phòng. Bạn hãy đọc xem trong phòng khách có món đồ gì.', en: 'There is a big sofa.' },
      write:  { vi: '{minh} viết tấm thiệp mời bạn qua dùng bữa cơm trưa. Bạn hãy ghép câu giúp {minh}.', en: 'There are six chairs.' },
      speak:  { vi: '{lan} chưa biết lối lên phòng ngủ trên gác. Bạn hãy nói lời chỉ dẫn cho {lan}.', en: 'Walk up the stairs.' },
      boss:   { vi: 'Nhìn qua khung cửa sổ, rặng trúc đứng lặng trong làn sương mỏng. Bạn hãy ra sau vườn xem thử.', en: 'Listen… nothing.' },
    },
    afterVi: 'Ngôi nhà mái đỏ ấm áp ánh đèn. {lan} rất thích mảnh vườn nhỏ trước hiên.',
  },
  emotions: {
    unit: 'int-u3', landmark: 2, scene_id: 'vs_loi_vao_truc',
    intro_vi: 'Bên lối vào rừng trúc, mỗi bạn học sinh có một tâm trạng riêng. Bạn hãy cùng Bamboo tìm hiểu.',
    dialogue: { speaker_id: 'bamboo', text_en: 'How do you feel today?' },
    slots: {
      intro:  { vi: 'Happy, sad, nervous, proud là những từ diễn tả cảm xúc. Bạn hãy học từng từ mới.', en: 'Happy, sad, nervous, proud.' },
      listen: { vi: 'Một bạn nhỏ đang tâm sự với Bamboo dưới bóng trúc. Bạn hãy nghe xem bạn ấy cảm thấy thế nào.', en: 'I feel nervous.' },
      read:   { vi: 'Trang nhật ký của {lan} viết trước buổi phát biểu đầu tuần. Bạn hãy đọc xem {lan} biết ơn điều gì.', en: 'I am grateful for your support.' },
      write:  { vi: 'Bamboo muốn gửi một dòng khích lệ tinh thần cho {lan}. Bạn hãy ghép câu giúp Bamboo.', en: 'Stay calm and be confident.' },
      speak:  { vi: 'Bamboo quay sang hỏi thăm cảm xúc của bạn hôm nay. Bạn hãy trả lời Bamboo bằng tiếng Anh.', en: 'I feel happy today.' },
      boss:   { vi: 'Giữa làn sương trong rừng trúc vừa vang lên một tiếng động khẽ. Bạn hãy lần theo lối nhỏ vào rừng.', en: 'Did you hear that?' },
    },
    afterVi: 'Lối trúc xanh mát rì rào tiếng lá. Ai cũng biết cách gọi tên cảm xúc của bản thân.',
  },
  hobbies: {
    unit: 'int-u3', landmark: 3, scene_id: 'vs_san_hoi',
    intro_vi: 'Cuối tuần, sân Vườn Sữa mở ngày hội câu lạc bộ năng khiếu. Bạn hãy cùng Cowdi tham gia ngày hội.',
    dialogue: { speaker_id: 'cowdi', text_en: 'What do you like doing?' },
    slots: {
      intro:  { vi: 'Reading, cooking, swimming là các hoạt động giải trí lành mạnh. Bạn hãy làm quen với từng sở thích.', en: 'Reading, cooking, swimming.' },
      listen: { vi: 'Các bạn nhỏ lần lượt giới thiệu môn giải trí yêu thích. Bạn hãy nghe xem bạn ấy thích trò chơi gì.', en: 'I enjoy playing chess.' },
      read:   { vi: 'Phiếu đăng ký câu lạc bộ đặt ngay trên bàn gỗ. Bạn hãy đọc xem {lan} yêu thích hoạt động nào.', en: '{lan.name_en} loves reading and drawing.' },
      write:  { vi: 'Cowdi đang ghi danh sách môn thể thao của các thành viên. Bạn hãy viết câu đăng ký giúp Cowdi.', en: 'I am good at swimming.' },
      speak:  { vi: 'Cowdi muốn biết ngày Chủ nhật bạn thường làm việc gì. Bạn hãy trả lời Cowdi bằng tiếng Anh.', en: 'I go cycling on Sunday.' },
      boss:   { vi: 'Sân vườn đã đông vui, riêng rặng trúc phía sau vẫn phủ sương. Bạn hãy bước vào rừng trúc giải sương.', en: "Let's go into the forest." },
    },
    afterVi: 'Sân hội Vườn Sữa rộn rã tiếng cười. Các câu lạc bộ đã tuyển đủ thành viên.',
  },

  // ── int-u4 · Chín Nhánh Sông ────────────────────────────────────────────
  pronouns: {
    unit: 'int-u4', landmark: 0, scene_id: 'cns_kho_do',
    intro_vi: 'Sau chuyến dã ngoại, trên ghe còn lại mấy món đồ chưa rõ người nhận. Bạn hãy giúp lớp trao trả đúng người.',
    dialogue: { speaker_id: 'lan', text_en: 'Is this notebook yours?' },
    slots: {
      intro:  { vi: 'I, you, he, she là các đại từ xưng hô cơ bản. Bạn hãy làm quen với từng đại từ.', en: 'I, you, he, she, we, they.' },
      listen: { vi: '{minh} cầm cuốn vở hỏi thăm người đánh rơi. Bạn hãy nghe xem bạn học cùng lớp đáp lại ra sao.', en: 'No, mine is blue.' },
      read:   { vi: 'Tờ danh sách đồ đạc có ghi màu cặp của từng bạn. Bạn hãy đọc xem chiếc cặp màu xanh thuộc về ai.', en: 'His bag is green.' },
      write:  { vi: '{lan} cần ghi thẻ đánh dấu sách vở cá nhân. Bạn hãy ghép câu giúp {lan}.', en: 'This book is mine.' },
      speak:  { vi: 'Trên mũi ghe có một chú mèo nhỏ lông trắng muốt. Bạn hãy nói câu miêu tả bộ lông chú mèo.', en: 'Its fur is snow white.' },
      boss:   { vi: 'Phía sau tấm bia đá mờ sương có tiếng nhẩm bài khe khẽ. Bạn hãy đi vòng ra sau bia đá.', en: 'Who is behind the stone?' },
    },
    afterVi: 'Kho đồ trên ghe đã gọn gàng. Mọi món đồ đều trở về đúng tay người học.',
  },
  articles: {
    unit: 'int-u4', landmark: 1, scene_id: 'cns_dai_ngam_trang',
    intro_vi: 'Tối nay ở đài ngắm trăng, tấm bảng bị mờ mất mạo từ. Bạn hãy cùng {minh} khôi phục lại.',
    dialogue: { speaker_id: 'minh', text_en: 'The moon is bright tonight.' },
    slots: {
      intro:  { vi: 'A, an, the là ba mạo từ thường đứng trước danh từ. Bạn hãy học cách dùng từng mạo từ.', en: 'A book, an apple, the sun.' },
      listen: { vi: '{lan} kể lại bữa điểm tâm sáng trước chuyến đi. Bạn hãy nghe xem {lan} đã ăn những món gì.', en: 'I had bread and an apple.' },
      read:   { vi: 'Tấm bảng thiên văn trên đài cao ghi chuyển động của Trái Đất. Bạn hãy đọc câu văn trên bảng.', en: 'The Earth travels around the sun.' },
      write:  { vi: 'Mẹ dặn {minh} mang theo chiếc ô phòng cơn mưa chiều. Bạn hãy ghép câu ghi lại lời mẹ dặn.', en: 'Take an umbrella, please.' },
      speak:  { vi: 'Bé {mai} ngước nhìn bầu trời đêm và hỏi: "Vật gì sáng trên cao?" Bạn hãy trả lời {mai}.', en: 'It is the moon.' },
      boss:   { vi: 'Ánh trăng vừa tỏ thì làn sương mỏng lại che ngang bia đá. Bạn hãy lại gần bia đá kiểm tra.', en: 'Where did the words go?' },
    },
    afterVi: 'Đài ngắm trăng sáng vằng vặc bên bờ sông. Các mạo từ trên bảng đã đầy đủ.',
  },
  'prepositions-place': {
    unit: 'int-u4', landmark: 2, scene_id: 'cns_tiem_sach',
    intro_vi: '{lan} để quên chìa khoá xe đạp ở tiệm sách ven sông. Bạn hãy cùng {minh} tìm lại chìa khoá.',
    dialogue: { speaker_id: 'lan', text_en: 'I cannot find my bike key!' },
    slots: {
      intro:  { vi: 'In, on, under, next to là những giới từ chỉ vị trí. Bạn hãy học nghĩa từng giới từ.', en: 'In, on, under, next to.' },
      listen: { vi: '{minh} vừa nhìn thấy chùm chìa khoá trong góc phòng đọc. Bạn hãy nghe xem chìa khoá nằm ở đâu.', en: 'Look under the chair.' },
      read:   { vi: 'Sơ đồ khu phố ven sông treo ngay lối ra vào. Bạn hãy đọc xem tiệm sách nằm đối diện cửa hiệu nào.', en: 'The bookstore is opposite the bakery.' },
      write:  { vi: '{lan} viết mẩu giấy hẹn chỗ đón bạn trước cổng tiệm. Bạn hãy ghép câu giúp {lan}.', en: 'I will wait at the gate.' },
      speak:  { vi: 'Một em học sinh hỏi thăm vị trí tiệm sách ven sông. Bạn hãy nói lời chỉ dẫn cho em ấy.', en: 'It is next to the bank.' },
      boss:   { vi: 'Ngoài sân mái đình cổ, làn sương đang che khuất bậc thềm đá. Bạn hãy bước ra sân đình xem xét.', en: 'Something is moving in the fog.' },
    },
    afterVi: 'Tiệm sách ven sông sáng đèn ấm áp. {lan} đã cất chùm chìa khoá vào cặp.',
  },
  'wh-questions': {
    unit: 'int-u4', landmark: 3, scene_id: 'cns_mai_dinh',
    intro_vi: 'Câu lạc bộ tiếng Anh sinh hoạt dưới mái đình cổ. {lan} chuẩn bị phỏng vấn {minh} cho tờ báo tường.',
    dialogue: { speaker_id: 'lan', text_en: 'May I ask you a few questions?' },
    slots: {
      intro:  { vi: 'What, where, when, who, why là các từ dùng để đặt câu hỏi. Bạn hãy làm quen với từng từ.', en: 'What, where, when, who, why?' },
      listen: { vi: '{minh} trả lời câu hỏi đầu tiên của buổi trò chuyện. Bạn hãy nghe xem {minh} thường tự học ở đâu.', en: 'I study in the library after class.' },
      read:   { vi: 'Sổ tay phóng viên của {lan} ghi sẵn danh sách câu hỏi. Bạn hãy đọc xem {lan} hỏi về kỹ năng nào.', en: 'Which skill do you enjoy most?' },
      write:  { vi: '{lan} cần bổ sung câu hỏi về thời gian luyện tập hàng ngày. Bạn hãy ghép câu giúp {lan}.', en: 'When do you practice English?' },
      speak:  { vi: 'Đến lượt bạn đặt câu hỏi phỏng vấn cho {minh}. Bạn hãy hỏi cách {minh} đi tới câu lạc bộ.', en: 'How do you get to the club?' },
      boss:   { vi: 'Nghe tiếng hỏi bài, bóng nhỏ sau cột đình vội lùi vào màn sương. Bạn hãy tiến lại hỏi chuyện.', en: 'Why are you hiding, Sparky?' },
    },
    afterVi: 'Mái đình cổ vang tiếng trao đổi sôi nổi. Bài báo tường của lớp đã hoàn thành.',
  },
  'numbers-basic': {
    unit: 'int-u4', landmark: 4, scene_id: 'cns_bai_dua_ghe',
    intro_vi: 'Nhà trường tổ chức hội thao lần thứ hai mươi bên bãi sông. Bạn hãy phụ {minh} ghi chép bảng điểm.',
    dialogue: { speaker_id: 'minh', text_en: 'Welcome to our twentieth sports day!' },
    slots: {
      intro:  { vi: 'Twenty, hundred, first, second gồm số đếm và số thứ tự. Bạn hãy học cách phân biệt hai loại số.', en: 'Twenty, hundred, first, second.' },
      listen: { vi: 'Loa phát thanh đầu bãi đang công bố kết quả lượt thi chạy. Bạn hãy nghe xem ai về đích đầu tiên.', en: '{mai.name_en} finished first in her group.' },
      read:   { vi: 'Tờ thông báo của nhà trường nêu tổng số học sinh dự hội thao. Bạn hãy đọc con số trên bảng.', en: 'Over one thousand students are here today.' },
      write:  { vi: '{minh} ghi lại thứ hạng của đội nhà vào sổ tổng kết. Bạn hãy viết câu này giúp {minh}.', en: 'I came second in the race.' },
      speak:  { vi: '{lan} hẹn cả nhóm tập trung sau lễ trao giải. Bạn hãy nói địa điểm hẹn gặp cho các bạn.', en: 'Let us meet on the second floor.' },
      boss:   { vi: 'Cuối bãi sông còn một khoảng sương che bóng Sparky. Bạn hãy lại gần mời Sparky ra chung vui.', en: 'Sparky, it is your turn!' },
    },
    afterVi: 'Bãi đua ghe rộn ràng tiếng vỗ tay cổ vũ. Buổi hội thao khép lại thật tốt đẹp.',
  },

  // ── int-u5 · Chợ Nổi ────────────────────────────────────────────────────
  'daily-phrases': {
    unit: 'int-u5', landmark: 0, scene_id: 'cn_quan_tra',
    intro_vi: 'Một vị khách nước ngoài ghé quán trà trên ghe hỏi thăm. Bạn hãy cùng {lan} tiếp đón khách chu đáo.',
    dialogue: { speaker_id: 'lan', text_en: 'Can you speak slowly, please?' },
    slots: {
      intro:  { vi: 'Hello, thank you, excuse me là những câu giao tiếp lịch sự hàng ngày. Bạn hãy học từng câu.', en: 'Hello, thank you, excuse me.' },
      listen: { vi: 'Vị khách mỉm cười chọn món trà đặc sản của vùng sông nước. Bạn hãy nghe xem khách gọi trà gì.', en: 'I would like a cup of lotus tea.' },
      read:   { vi: 'Tấm biển gỗ treo trước mũi ghe ghi lời chúc thượng lộ bình an. Bạn hãy đọc dòng chữ trên biển.', en: "You're welcome! Have a great trip!" },
      write:  { vi: '{lan} viết mẩu thiệp nhỏ cảm ơn vị khách quý. Bạn hãy ghép câu giúp {lan}.', en: 'Thank you very much!' },
      speak:  { vi: 'Vị khách nói hơi nhanh nên {lan} chưa nghe kịp. Bạn hãy nói lời đề nghị khách nhắc lại.', en: "Sorry, I don't understand. Can you repeat?" },
      boss:   { vi: 'Giữa dòng sông phủ sương có tiếng tranh luận khá lớn từ dãy ghe trước. Bạn hãy chèo ghe lại xem.', en: 'Who is shouting at the market?' },
    },
    afterVi: 'Quán trà trên ghe thơm ngát hương sen. Vị khách gật đầu cảm ơn sự hiếu khách.',
  },
  'time-and-date': {
    unit: 'int-u5', landmark: 1, scene_id: 'cn_dong_ho_ben',
    intro_vi: 'Chợ Nổi nhóm họp từ sáng sớm theo giờ con nước. Chiếc đồng hồ đầu bến vừa được chỉnh lại kim.',
    dialogue: { speaker_id: 'minh', text_en: 'What time is it now?' },
    slots: {
      intro:  { vi: 'Monday, Tuesday và cách đọc giờ giúp sắp xếp công việc đúng hẹn. Bạn hãy làm quen với từng mẫu câu.', en: "Monday, Tuesday, seven o'clock." },
      listen: { vi: '{lan} nhìn đồng hồ đầu bến và báo giờ cho cả tổ. Bạn hãy nghe xem lúc này là mấy giờ.', en: 'It is quarter past four.' },
      read:   { vi: 'Tờ lịch treo trên cột gỗ đầu bến ghi ngày họp chợ tuần này. Bạn hãy đọc xem hôm nay là thứ mấy.', en: 'Today is Wednesday.' },
      write:  { vi: '{minh} ghi ngày hẹn học nhóm cuối tuần vào sổ tay. Bạn hãy ghép câu giúp {minh}.', en: 'Let us meet on Saturday.' },
      speak:  { vi: 'Một bác lái đò ngang qua hỏi thăm giờ giấc hiện tại. Bạn hãy trả lời bác bằng tiếng Anh.', en: "It is seven o'clock." },
      boss:   { vi: 'Ngay ngã ba sông mờ sương, Foxie đang chắn lối các ghe hàng. Bạn hãy tiến lại trò chuyện ôn tồn.', en: 'It is time to talk.' },
    },
    afterVi: 'Chiếc đồng hồ đầu bến gõ nhịp đều đặn. Các ghe thuyền nối đuôi nhau vào chợ đúng giờ.',
  },
  directions: {
    unit: 'int-u5', landmark: 2, scene_id: 'cn_buu_dien',
    intro_vi: 'Một du khách cầm tấm bản đồ đứng tần ngần bên cầu tàu. Hôm nay {minh} tập hướng dẫn đường đi cho khách.',
    dialogue: { speaker_id: 'minh', text_en: 'Go straight, then turn left.' },
    slots: {
      intro:  { vi: 'Go straight, turn left, turn right là các cụm từ chỉ hướng đi. Bạn hãy học từng cụm từ.', en: 'Go straight, turn left, turn right.' },
      listen: { vi: 'Du khách lễ phép hỏi thăm đường tới một địa điểm gần chợ. Bạn hãy nghe xem khách muốn tới đâu.', en: 'How do I get to the post office?' },
      read:   { vi: 'Bản đồ du lịch bên bến sông ghi rõ các công trình chính. Bạn hãy đọc xem bưu điện đối diện nơi nào.', en: 'The post office is opposite the park.' },
      write:  { vi: '{minh} ghi lại lộ trình qua ngã tư cho khách dễ nhớ. Bạn hãy ghép câu giúp {minh}.', en: 'Cross the street at the traffic lights.' },
      speak:  { vi: 'Du khách hỏi đoạn đường đầu tiên cần đi như thế nào. Bạn hãy nói lời chỉ đường giúp {minh}.', en: 'Go straight for one block.' },
      boss:   { vi: 'Trước lối rẽ vào bưu điện, sương trắng còn giăng ngang mặt nước. Bạn hãy cùng {minh} bước tới mở lối.', en: 'Excuse me, may I pass?' },
    },
    afterVi: 'Bưu điện bên chợ hiện ra khang trang. Vị du khách vui vẻ gửi bưu thiếp về quê nhà.',
  },
  'money-prices': {
    unit: 'int-u5', landmark: 3, scene_id: 'cn_cay_beo',
    intro_vi: 'Cây bẹo trước mũi ghe treo đủ loại trái cây và quà quê. {lan} muốn mua một món quà tặng em gái.',
    dialogue: { speaker_id: 'lan', text_en: 'How much is this green T-shirt?' },
    slots: {
      intro:  { vi: 'Cash, card, price, change là các từ thường gặp khi mua bán. Bạn hãy làm quen với từng từ.', en: 'Cash, card, price, change.' },
      listen: { vi: 'Cô bán hàng trên ghe niềm nở báo giá chiếc áo thun xanh. Bạn hãy nghe xem chiếc áo giá bao nhiêu.', en: 'It is twelve dollars.' },
      read:   { vi: 'Phiếu thanh toán ghi rõ tổng số tiền của các món hàng. Bạn hãy đọc xem hết bao nhiêu tiền.', en: 'Your total is fifteen dollars.' },
      write:  { vi: '{lan} muốn hỏi xem gian hàng có chương trình ưu đãi hôm nay không. Bạn hãy ghép câu giúp {lan}.', en: 'Are these T-shirts on sale today?' },
      speak:  { vi: 'Cô bán hàng hỏi {lan} muốn thanh toán bằng tiền mặt hay thẻ. Bạn hãy trả lời giúp {lan}.', en: 'I will pay in cash.' },
      boss:   { vi: 'Bên sạp quà trong làn sương mỏng, Foxie vẫn khăng khăng giữ ý riêng. Bạn hãy lại gần phân giải.', en: 'My price, or no deal!' },
    },
    afterVi: 'Ghe quà quê rộn ràng tiếng mua bán thuận hoà. Phiên chợ nổi ấm áp tình người.',
  },

  // ── int-u6 · Bến Sóng ───────────────────────────────────────────────────
  'at-restaurant': {
    unit: 'int-u6', landmark: 0, scene_id: 'bs_quan_dau_song',
    intro_vi: '{lan} dẫn người bạn phương xa dùng bữa tối tại quán nhỏ đầu sóng. Khách ăn chay và kiêng lạc rang.',
    dialogue: { speaker_id: 'lan', text_en: 'A table for two, please.' },
    slots: {
      intro:  { vi: 'Menu, main course, dessert là những từ vựng trong thực đơn nhà hàng. Bạn hãy học tên từng phần.', en: 'Menu, main course, dessert.' },
      listen: { vi: 'Người bạn dặn nhân viên phục vụ về món ăn cần kiêng. Bạn hãy nghe xem khách dị ứng với thực phẩm nào.', en: "I'm allergic to peanuts." },
      read:   { vi: 'Quyển thực đơn ghi thành phần từng món ăn chay của quán. Bạn hãy đọc và tìm món cuốn thanh đạm.', en: 'The tofu rolls are not spicy.' },
      write:  { vi: '{lan} gọi nồi lẩu nấm nóng hổi cho bữa tối bên bờ biển. Bạn hãy ghép câu gọi món giúp {lan}.', en: "I'd like the mushroom hotpot, please." },
      speak:  { vi: 'Bữa ăn tối đã kết thúc tốt đẹp. Bạn hãy nói câu đề nghị thanh toán hoá đơn lịch sự.', en: 'Could we have the bill, please?' },
      boss:   { vi: 'Ngoài bãi biển mờ sương chỉ nghe tiếng sóng vỗ đơn độc. Bạn hãy bước ra bờ cát lắng nghe.', en: 'Why is the beach so quiet?' },
    },
    afterVi: 'Quán nhỏ đầu sóng lên đèn vàng ấm cúng. Ai nấy đều hài lòng với bữa cơm quê biển.',
  },
  'at-airport': {
    unit: 'int-u6', landmark: 1, scene_id: 'bs_nha_cho',
    intro_vi: '{minh} theo bố ra sân bay cho chuyến công tác Hà Nội. Hôm nay {minh} tập tự làm thủ tục lên tàu bay.',
    dialogue: { speaker_id: 'minh', text_en: 'Could I have a window seat, please?' },
    slots: {
      intro:  { vi: 'Passport, boarding pass, luggage là những từ cần thiết tại sân bay. Bạn hãy làm quen với từng từ.', en: 'Passport, boarding pass, luggage.' },
      listen: { vi: 'Loa thông báo trong nhà chờ vừa phát tin về giờ khởi hành. Bạn hãy nghe xem chuyến bay lùi mấy phút.', en: 'It is delayed by twenty minutes.' },
      read:   { vi: 'Màn hình điện tử hiển thị số cửa ra tàu bay rất rõ. Bạn hãy đọc xem hai bố con cần tới cửa số mấy.', en: 'Please go to gate twelve.' },
      write:  { vi: '{minh} gửi dòng tin nhắn báo cho các bạn ở lớp yên tâm. Bạn hãy ghép câu tin nhắn giúp {minh}.', en: 'We are flying to Hanoi.' },
      speak:  { vi: 'Cô nhân viên quầy thủ tục hỏi số kiện hành lý ký gửi. Bạn hãy trả lời giúp {minh} bằng tiếng Anh.', en: 'Just one suitcase, please.' },
      boss:   { vi: 'Nhìn qua ô cửa kính nhà chờ, một dải sương còn vương trên bờ biển. Bạn hãy quay về bến cảng kiểm tra.', en: 'I can see the fog below.' },
    },
    afterVi: 'Nhà chờ sân bay sáng sủa và trật tự. Chuyến bay của hai bố con cất cánh đúng lộ trình.',
  },
  'daily-routine': {
    unit: 'int-u6', landmark: 2, scene_id: 'bs_hai_dang',
    intro_vi: 'Chiều nào Leafy cũng thắp ngọn đèn biển đúng giờ quy định. Nề nếp sinh hoạt giúp công việc luôn suôn sẻ.',
    dialogue: { speaker_id: 'leafy', text_en: 'What is your daily routine like?' },
    slots: {
      intro:  { vi: 'Wake up, brush, get dressed là các hoạt động thường nhật buổi sáng. Bạn hãy học từng cụm từ.', en: 'Wake up, brush, get dressed.' },
      listen: { vi: '{lan} kể cho Leafy nghe giờ thức dậy mỗi sáng đi học. Bạn hãy nghe xem đồng hồ báo thức reo lúc mấy giờ.', en: 'My alarm rings at six.' },
      read:   { vi: 'Sổ tay rèn luyện của lớp ghi các thói quen tốt trước giờ tới trường. Bạn hãy đọc dòng ghi chú đầu trang.', en: 'I always eat breakfast before school.' },
      write:  { vi: 'Leafy ghi lại thói quen nghỉ trưa điều độ của {minh}. Bạn hãy ghép câu giúp Leafy.', en: '{minh.name_en} usually takes a short nap.' },
      speak:  { vi: 'Leafy hỏi bạn thường dành buổi tối để làm công việc gì. Bạn hãy trả lời Leafy bằng tiếng Anh.', en: 'I study English in the evening.' },
      boss:   { vi: 'Ánh đèn biển chiếu xuống bãi cát mờ sương có bóng người đang viết chữ. Bạn hãy đi xuống chân tháp.', en: 'Someone is writing on the sand.' },
    },
    afterVi: 'Ngọn hải đăng toả ánh sáng dẫn đường cho tàu cá về bến an toàn.',
  },
  food: {
    unit: 'int-u6', landmark: 3, scene_id: 'bs_bep_nha_chai',
    intro_vi: 'Trong bếp nhỏ xóm chài, {lan} nấu bữa trưa theo sổ tay của bà. Bạn hãy phụ bếp cùng {lan}.',
    dialogue: { speaker_id: 'lan', text_en: 'Something smells wonderful!' },
    slots: {
      intro:  { vi: 'Rice, chicken, soup, fruit là tên các thực phẩm quen thuộc trong bữa cơm. Bạn hãy làm quen với từng từ.', en: 'Rice, chicken, soup, fruit.' },
      listen: { vi: '{minh} nếm thử muỗng canh nóng vừa chín tới trên bếp. Bạn hãy nghe lời nhận xét của {minh}.', en: 'This soup tastes delicious!' },
      read:   { vi: 'Trang sổ nấu ăn của bà ghi nguyên liệu cần có cho bữa trưa. Bạn hãy đọc xem cần chuẩn bị những gì.', en: 'We need some rice and vegetables.' },
      write:  { vi: '{lan} rót cốc nước mát mời bạn sau lúc phụ bếp. Bạn hãy ghép câu mời nước lịch sự giúp {lan}.', en: 'Would you like some water?' },
      speak:  { vi: '{minh} hỏi về các loại quả tráng miệng đặt trên bàn ăn. Bạn hãy trả lời giúp {lan} bằng tiếng Anh.', en: 'Sweet mango and banana!' },
      boss:   { vi: 'Ngoài bãi cát phủ sương, những nét chữ viết vội lại bị sóng cuốn trôi. Bạn hãy ra bờ biển tìm Pingu.', en: 'Who wrote these words?' },
    },
    afterVi: 'Gian bếp xóm chài đỏ lửa ấm áp. Bữa cơm trưa giản dị mà thơm ngon.',
  },
  travel: {
    unit: 'int-u6', landmark: 4, scene_id: 'bs_bai_cat',
    intro_vi: '{lan} chuẩn bị kể về chuyến thăm Đà Nẵng và phố cổ Hội An. Bạn hãy ôn lại cùng {lan}.',
    dialogue: { speaker_id: 'lan', text_en: 'We visited Da Nang and Hoi An!' },
    slots: {
      intro:  { vi: 'Hotel, ticket, map, souvenir là những từ thường dùng trong chuyến đi xa. Bạn hãy học từng từ mới.', en: 'Hotel, ticket, map, souvenir.' },
      listen: { vi: '{minh} hỏi thăm phương tiện di chuyển của gia đình {lan} mùa hè trước. Bạn hãy nghe câu trả lời của {lan}.', en: 'We traveled there by train.' },
      read:   { vi: 'Sổ lưu niệm ghi lại nơi nghỉ chân của gia đình bên biển. Bạn hãy đọc dòng nhật ký đó.', en: 'We stayed at a hotel near the beach.' },
      write:  { vi: '{lan} viết thêm một câu kể về món quà mua tặng chị gái. Bạn hãy ghép câu giúp {lan}.', en: 'I bought a lantern for my sister.' },
      speak:  { vi: 'Đã tới tiết sinh hoạt kể chuyện trước tập thể lớp. Bạn hãy nói câu mở đầu bài kể giúp {lan}.', en: 'Last summer, we visited Hoi An.' },
      boss:   { vi: 'Trên bãi cát trắng mờ sương, Pingu vừa viết chữ vừa xoá vội. Bạn hãy lại gần động viên Pingu cất tiếng.', en: 'Pingu, can you sing it?' },
    },
    afterVi: 'Bãi cát bên Bến Sóng tràn ngập nắng vàng. {lan} hoàn thành bài kể chuyện thật trôi chảy.',
  },

  // ── int-u7 · Rẫy Mầm ────────────────────────────────────────────────────
  nature: {
    unit: 'int-u7', landmark: 0, scene_id: 'rm_vuon_hoa',
    intro_vi: 'Ở vườn hoa đầu rẫy, {lan} mở tập ảnh phong cảnh của chú tặng. Bạn hãy cùng cả nhóm xem ảnh.',
    dialogue: { speaker_id: 'lan', text_en: "Look at my uncle's nature album!" },
    slots: {
      intro:  { vi: 'Mountain, river, forest, waterfall là tên gọi các cảnh đẹp thiên nhiên. Bạn hãy làm quen với từng từ.', en: 'Mountain, river, forest, waterfall.' },
      listen: { vi: '{lan} dừng lại ở bức ảnh bầu trời sau cơn mưa rào. Bạn hãy nghe xem trên bầu trời hiện ra cảnh gì.', en: 'There is a rainbow across the sky.' },
      read:   { vi: 'Chú thích dưới ảnh so sánh độ sâu giữa đại dương và sông. Bạn hãy đọc câu chú thích đó.', en: 'The ocean is deeper than the river.' },
      write:  { vi: '{minh} viết lời cảm nhận về thung lũng xanh yên ả trong tập ảnh. Bạn hãy ghép câu giúp {minh}.', en: 'This valley is the most peaceful place.' },
      speak:  { vi: '{lan} hỏi bạn yêu thích bức ảnh phong cảnh nào nhất. Bạn hãy trả lời {lan} bằng tiếng Anh.', en: 'I like the sunny island.' },
      boss:   { vi: 'Bên luống đất đầu rẫy có một mầm cây nhỏ đứng nép trong sương. Bạn hãy bước lại gần thăm hỏi.', en: 'Who is hiding in the field?' },
    },
    afterVi: 'Vườn hoa đầu rẫy nở rộ khoe sắc. Cả nhóm đã thuộc tên nhiều danh lam thắng cảnh.',
  },
  technology: {
    unit: 'int-u7', landmark: 1, scene_id: 'rm_choi_hoc',
    intro_vi: 'Ở chòi học tập, điện thoại của cô phụ trách chạy rất chậm. {minh} lễ phép phụ cô kiểm tra máy.',
    dialogue: { speaker_id: 'minh', text_en: 'First, connect to the Wi-Fi.' },
    slots: {
      intro:  { vi: 'Computer, password, download, upload là các thuật ngữ tin học thông dụng. Bạn hãy học nghĩa từng từ.', en: 'Computer, password, download, upload.' },
      listen: { vi: '{minh} hướng dẫn từng bước bảo trì thiết bị điện tử. Bạn hãy nghe xem cần cập nhật phần nào trước.', en: 'Please update your software.' },
      read:   { vi: 'Màn hình điện thoại hiển thị dòng nhắc nhở về nguồn pin. Bạn hãy đọc nội dung thông báo trên màn hình.', en: 'You need to charge the battery soon.' },
      write:  { vi: '{minh} ghi quy tắc bảo mật tài khoản lên góc bảng tin chòi học. Bạn hãy ghép câu giúp {minh}.', en: "Don't share your password with anyone." },
      speak:  { vi: 'Mọi người hỏi cách cất giữ hình ảnh kỷ niệm không bị thất lạc. Bạn hãy nói câu hướng dẫn giúp {minh}.', en: 'Upload your photos to the cloud.' },
      boss:   { vi: 'Ngoài hiên chòi phủ sương, Sprout vẫn rụt rè chưa dám vươn lá. Bạn hãy ra hiên động viên mầm nhỏ.', en: 'I am too small to help.' },
    },
    afterVi: 'Chòi học tập sáng đèn gọn gàng. Thiết bị học tập của lớp đã hoạt động ổn định.',
  },
  shopping: {
    unit: 'int-u7', landmark: 2, scene_id: 'rm_cho_phien',
    intro_vi: 'Chợ phiên đầu làng mở gian hàng đồng phục cho năm học mới. {lan} ghé chọn một đôi giày thể thao.',
    dialogue: { speaker_id: 'lan', text_en: 'May I try on these sneakers?' },
    slots: {
      intro:  { vi: 'Price, size, discount, receipt là các từ cần biết khi mua sắm ở cửa hàng. Bạn hãy làm quen với từng từ.', en: 'Price, size, discount, receipt.' },
      listen: { vi: 'Bác bán hàng hỏi cỡ chân để lấy đúng đôi giày vừa vặn. Bạn hãy nghe câu hỏi của bác bán hàng.', en: 'What size do you wear?' },
      read:   { vi: 'Bảng nội quy gian hàng ghi điều kiện đổi sản phẩm trong tuần. Bạn hãy đọc xem người mua cần giữ giấy tờ gì.', en: 'Keep the receipt for a refund.' },
      write:  { vi: 'Đôi giày đang thử hơi chật mũi nên {lan} xin đổi cỡ lớn hơn. Bạn hãy ghép câu đề nghị giúp {lan}.', en: 'Can I exchange it for size thirty-eight?' },
      speak:  { vi: 'Bác bán hàng hỏi cảm giác của {lan} khi đi thử đôi giày đầu tiên. Bạn hãy trả lời giúp {lan}.', en: 'It feels too tight.' },
      boss:   { vi: 'Cuối dãy chợ phiên còn một vạt sương che khuất luống măng non. Bạn hãy rảo bước tới đó kiểm tra.', en: 'Are you shy, little one?' },
    },
    afterVi: 'Chợ phiên đầu làng đông vui tấp nập. {lan} đã mua được đôi giày ưng ý cho năm học mới.',
  },
  health: {
    unit: 'int-u7', landmark: 3, scene_id: 'rm_tram_xa',
    intro_vi: 'Sau cơn mưa chiều, {minh} bị sốt nhẹ và ho. Sáng nay {minh} tới trạm xá làng khám bệnh.',
    dialogue: { speaker_id: 'minh', text_en: 'I have a fever and a cough.' },
    slots: {
      intro:  { vi: 'Fever, cough, headache, medicine là những từ vựng về chăm sóc sức khoẻ. Bạn hãy học tên từng triệu chứng.', en: 'Fever, cough, headache, medicine.' },
      listen: { vi: 'Bác sĩ ân cần dặn dò chế độ nghỉ ngơi tại nhà cho {minh}. Bạn hãy nghe xem {minh} cần nghỉ mấy ngày.', en: 'You should rest for two days.' },
      read:   { vi: 'Tờ hướng dẫn trên túi thuốc ghi rõ thời điểm uống thuốc mỗi sáng. Bạn hãy đọc kỹ lời dặn của bác sĩ.', en: 'Take this medicine after breakfast.' },
      write:  { vi: '{minh} chép lời khuyên khám sức khoẻ định kỳ vào sổ tay gia đình. Bạn hãy ghép câu giúp {minh}.', en: 'Everyone should get a regular check-up.' },
      speak:  { vi: 'Bác sĩ hỏi thăm xem {minh} có tiền sử dị ứng loại thuốc nào không. Bạn hãy trả lời bác sĩ giúp {minh}.', en: 'No allergies, doctor.' },
      boss:   { vi: 'Ngoài cánh đồng rẫy còn phủ sương, Sprout đang chờ nắng ấm lên. Bạn hãy bước ra rẫy tiếp sức cho mầm non.', en: 'Little steps make us stronger.' },
    },
    afterVi: 'Trạm xá làng thoáng đãng sạch sẽ. Nhờ nghỉ ngơi điều độ, {minh} đã mau chóng bình phục.',
  },

  // ── int-u8 · Rừng Tràm ──────────────────────────────────────────────────
  tenses: {
    unit: 'int-u8', landmark: 0, scene_id: 'rt_leu_trai',
    intro_vi: 'Cả lớp dựng trại nghiên cứu tự nhiên ở bìa Rừng Tràm. {lan} và {minh} cùng rà soát tiến độ bài báo cáo.',
    dialogue: { speaker_id: 'lan', text_en: 'Have you finished our poster yet?' },
    slots: {
      intro:  { vi: 'Yesterday, tomorrow, already, yet là các trạng từ gắn với thì động từ. Bạn hãy học cách nhận biết từng từ.', en: 'Yesterday, tomorrow, already, just, yet.' },
      listen: { vi: '{minh} báo cáo phần kiểm tra chú thích hình ảnh vừa hoàn tất. Bạn hãy nghe câu trả lời của {minh}.', en: 'I have just checked every caption.' },
      read:   { vi: 'Bảng kế hoạch treo trước cửa lều ghi mốc khởi động dự án học tập. Bạn hãy đọc xem nhóm bắt đầu từ khi nào.', en: 'We started this project two weeks ago.' },
      write:  { vi: '{lan} nhận chuẩn bị thêm tài liệu trình chiếu cho buổi sáng mai. Bạn hãy ghép câu giúp {lan}.', en: 'I will bring the extra slides tomorrow.' },
      speak:  { vi: '{minh} hỏi thăm tâm trạng của {lan} trước lần đầu phát biểu dưới cờ. Bạn hãy trả lời giúp {lan}.', en: 'No, I am still a little nervous.' },
      boss:   { vi: 'Chiều muộn, làn sương trắng bao phủ các lối mòn sâu trong rừng tràm. Bạn hãy cầm đèn pin cùng nhóm tiến vào.', en: 'Why is the forest so quiet?' },
    },
    afterVi: 'Khu lều trại của lớp ấm ánh đèn. Tập tài liệu thuyết trình đã hoàn chỉnh từng trang.',
  },
  comparisons: {
    unit: 'int-u8', landmark: 1, scene_id: 'rt_thap_canh',
    intro_vi: 'Trên chòi canh rừng, tổ trắc địa cần chọn một chiếc máy tính bảng. Máy mới phải gọn nhẹ dễ mang.',
    dialogue: { speaker_id: 'minh', text_en: 'Model B runs faster than Model A.' },
    slots: {
      intro:  { vi: 'Bigger, lighter, better, the best là các dạng so sánh của tính từ. Bạn hãy làm quen với từng cấp độ.', en: 'Bigger, lighter, better, the best.' },
      listen: { vi: '{lan} đọc bảng thông số kích thước và trọng lượng của hai mẫu máy. Bạn hãy nghe xem mẫu nào mỏng nhẹ hơn.', en: 'Model A is thinner and lighter.' },
      read:   { vi: 'Phiếu đánh giá kỹ thuật ghi rõ độ bền pin khi đi rừng dài ngày. Bạn hãy đọc xem mẫu máy nào tốt hơn.', en: 'Model B has a better battery.' },
      write:  { vi: '{minh} ghi kết luận lựa chọn thiết bị phù hợp nhất vào biên bản nhóm. Bạn hãy ghép câu giúp {minh}.', en: 'It is the most reliable choice.' },
      speak:  { vi: '{lan} đề nghị bạn nêu nhận xét so sánh giữa hai mẫu thiết bị. Bạn hãy nói câu so sánh bằng tiếng Anh.', en: 'Model B is better than Model A.' },
      boss:   { vi: 'Từ chòi canh nhìn xuống, bóng Leo đứng lặng giữa màn sương rừng tràm. Bạn hãy xuống chòi hỏi thăm sự tình.', en: 'Leo, what is in the forest?' },
    },
    afterVi: 'Chòi canh rừng lộng gió mát. Nhóm thực địa đã chọn xong thiết bị tra cứu đường rừng.',
  },
  'communication-skills': {
    unit: 'int-u8', landmark: 2, scene_id: 'rt_buc_da',
    intro_vi: 'Bên phiến đá giữa rừng tràm, {lan} và {minh} tập trao đổi lịch sự. Cả hai rèn cách đặt câu hỏi.',
    dialogue: { speaker_id: 'lan', text_en: 'Could you clarify one thing?' },
    slots: {
      intro:  { vi: 'Presentation, interview, clarify, confirm là các từ vựng về kỹ năng giao tiếp. Bạn hãy học nghĩa từng từ.', en: 'Presentation, interview, clarify, confirm.' },
      listen: { vi: '{minh} nhắc việc xác nhận lại thời hạn nộp bài với thầy giáo. Bạn hãy nghe câu đề nghị của {minh}.', en: 'Let us confirm the deadline first.' },
      read:   { vi: 'Mẩu giấy chương trình buổi họp nhóm đặt ngay trên bàn đá. Bạn hãy đọc câu hỏi của thành viên mới.', en: "Could you tell me today's agenda?" },
      write:  { vi: '{lan} tập viết lời cáo lỗi lịch sự khi trùng lịch học sáng thứ Bảy. Bạn hãy ghép câu giúp {lan}.', en: "I'm afraid I'll have to decline." },
      speak:  { vi: 'Trong lúc thảo luận có một chi tiết chưa thật rõ nghĩa. Bạn hãy nói lời đề nghị giải thích rõ hơn.', en: 'Could you clarify that, please?' },
      boss:   { vi: 'Trước phiến đá phủ sương, Leo vẫn chưa chịu nói rõ nỗi băn khoăn. Bạn hãy bước tới trò chuyện chân thành.', en: 'Leo, do you know why?' },
    },
    afterVi: 'Khoảng rừng quanh bục đá bừng sáng. Hai bạn học sinh đã nắm vững phép lịch sự khi trao đổi.',
  },

  // ── int-u9 · Đồi Đèn Lồng ───────────────────────────────────────────────
  environment: {
    unit: 'int-u9', landmark: 0, scene_id: 'ddl_bai_co',
    intro_vi: 'Trước đêm hội rằm, học sinh toàn trường dọn sạch bãi cỏ chân đồi. Cả trường hưởng ứng Ngày Chủ nhật Xanh.',
    dialogue: { speaker_id: 'lan', text_en: 'What ideas do you have?' },
    slots: {
      intro:  { vi: 'Pollution, recycle, solar, habitat là những từ vựng về bảo vệ môi trường. Bạn hãy làm quen với từng từ.', en: 'Pollution, recycle, solar, habitat.' },
      listen: { vi: '{minh} trình bày sáng kiến giảm thiểu đồ nhựa dùng một lần trong lễ hội. Bạn hãy nghe ý kiến của {minh}.', en: 'Single-use plastic should be replaced.' },
      read:   { vi: 'Tấm pa-nô tuyên truyền đầu đồi nêu tác hại của việc chặt phá rừng. Bạn hãy đọc dòng thông điệp chính.', en: 'Deforestation harms endangered wildlife.' },
      write:  { vi: '{lan} kẻ dòng hướng dẫn phân loại rác dán lên thùng thu gom. Bạn hãy viết câu hướng dẫn giúp {lan}.', en: 'Plastic bottles are recycled here.' },
      speak:  { vi: '{minh} hỏi thói quen tiết kiệm và giữ gìn vệ sinh môi trường của bạn. Bạn hãy trả lời bằng tiếng Anh.', en: 'I carry a reusable bottle.' },
      boss:   { vi: 'Bãi cỏ đã sạch nhưng sương chiều còn che dãy đèn đỉnh đồi. Bạn hãy theo lối bậc thang đi lên.', en: 'Who turned off the lanterns?' },
    },
    afterVi: 'Bãi cỏ chân đồi xanh mướt sạch đẹp. Mọi người đều có ý thức giữ gìn cảnh quan chung.',
  },
  media: {
    unit: 'int-u9', landmark: 1, scene_id: 'ddl_bang_tin',
    intro_vi: 'Trên đồi xuất hiện lời đồn thất thiệt khiến nhiều bạn hoang mang. {lan} và {minh} cùng tìm nguồn tin xác thực.',
    dialogue: { speaker_id: 'lan', text_en: 'Wait, do not share it yet!' },
    slots: {
      intro:  { vi: 'News, headline, comment, fake news là các từ vựng về truyền thông và bản tin. Bạn hãy học nghĩa từng từ.', en: 'News, headline, comment, fake news.' },
      listen: { vi: '{lan} nhắc lại bài học về cách nhận diện tin tức chưa kiểm chứng. Bạn hãy nghe đặc điểm của tin giả.', en: 'Fake news spreads very quickly.' },
      read:   { vi: 'Tờ thông báo dán vội trên bảng tin thiếu hẳn phần ký tên tác giả. Bạn hãy đọc nhận xét của nhóm biên tập.', en: 'There is no real reporter listed.' },
      write:  { vi: '{minh} soạn quy tắc kiểm chứng nguồn tin để treo tại góc học tập. Bạn hãy ghép câu giúp {minh}.', en: 'Check the facts before you share.' },
      speak:  { vi: 'Một bạn nhỏ sắp kể lại câu chuyện chưa rõ thực hư cho người khác. Bạn hãy nói lời khuyên ngăn kịp thời.', en: 'Wait, check it first, please.' },
      boss:   { vi: 'Lời đồn đã sáng tỏ, nhưng Pumpkin vẫn nép trong vạt sương cuối đồi. Bạn hãy lại gần gọi tên Pumpkin.', en: 'Pumpkin, are you there?' },
    },
    afterVi: 'Bảng tin đầu đồi ngay ngắn minh bạch. Học sinh trên cù lao đều nhớ kiểm tra sự thật trước khi loan tin.',
  },
  culture: {
    unit: 'int-u9', landmark: 2, scene_id: 'ddl_duong_den_long',
    intro_vi: 'Đêm hội trăng rằm đã tới. {lan} kể chuyện Tết cổ truyền rồi nghe bạn bè kể phong tục.',
    dialogue: { speaker_id: 'lan', text_en: 'My favorite festival is Tet.' },
    slots: {
      intro:  { vi: 'Festival, tradition, costume, heritage là những từ nói về bản sắc văn hoá. Bạn hãy làm quen với từng từ.', en: 'Festival, tradition, costume, heritage.' },
      listen: { vi: '{lan} trang trọng giới thiệu truyền thống tưởng nhớ tổ tiên mỗi dịp đầu xuân. Bạn hãy nghe câu kể của {lan}.', en: 'Families honor their ancestors.' },
      read:   { vi: 'Bảng giới thiệu triển lãm ảnh ghi nét đẹp của đô thị cổ Hội An. Bạn hãy đọc dòng thuyết minh dưới ảnh.', en: 'Hoi An is a famous heritage town.' },
      write:  { vi: '{lan} viết lời giới thiệu nghề thủ công làm đèn lồng tre truyền thống. Bạn hãy ghép câu giúp {lan}.', en: 'People used to make lanterns by hand.' },
      speak:  { vi: 'Pumpkin thân thiện hỏi bạn yêu thích ngày lễ truyền thống nào nhất trong năm. Bạn hãy trả lời bằng tiếng Anh.', en: 'I love the Mid-Autumn Festival.' },
      boss:   { vi: 'Dọc con đường hội chỉ còn chiếc đèn của Pumpkin chưa thắp giữa màn sương. Bạn hãy tới mời Pumpkin góp chuyện.', en: 'Will you tell us your story?' },
    },
    afterVi: 'Con đường đèn lồng toả sáng lung linh. Mỗi nét phong tục quê hương đều được mọi người trân trọng.',
  },

  // ── int-u10 · Chợ Nổi (tập kết mùa) ─────────────────────────────────────
  business: {
    unit: 'int-u10', landmark: 0, scene_id: 'cn_van_phong_hoi',
    intro_vi: '{minh} nộp đơn vào đội tình nguyện hướng dẫn du khách trên cù lao. Hội chợ mùa xuân sắp khai mạc.',
    dialogue: { speaker_id: 'minh', text_en: 'Could you review my resume?' },
    slots: {
      intro:  { vi: 'Interview, resume, teamwork, experience là những từ vựng về công việc và phỏng vấn. Bạn hãy học từng từ.', en: 'Interview, resume, teamwork, experience.' },
      listen: { vi: 'Chị sinh viên tình nguyện chia sẻ kinh nghiệm chuẩn bị hồ sơ. Bạn hãy nghe lời kể của chị.', en: 'I spent all week updating my resume.' },
      read:   { vi: 'Thông báo của ban tổ chức hội chợ dán ngay trước cửa văn phòng. Bạn hãy đọc thời hạn nộp phiếu đăng ký.', en: 'Please apply before the deadline.' },
      write:  { vi: '{minh} viết một câu ngắn gọn nêu tinh thần hợp tác cùng tập thể. Bạn hãy ghép câu giúp {minh}.', en: 'I enjoy working with my team.' },
      speak:  { vi: 'Cô phụ trách hỏi lý do {minh} tham gia đội hướng dẫn viên nhí. Bạn hãy trả lời giúp {minh} bằng tiếng Anh.', en: 'I want to help our visitors.' },
      boss:   { vi: 'Vừa nhận thẻ tình nguyện viên thì một dải sương mỏng kéo qua bến chợ. Bạn hãy cùng {minh} bước ra bến.', en: 'The last fog is coming.' },
    },
    afterVi: 'Văn phòng hội chợ rộn ràng không khí chuẩn bị. {minh} tự hào đeo tấm thẻ hướng dẫn viên nhí trước ngực.',
  },
  science: {
    unit: 'int-u10', landmark: 1, scene_id: 'cn_gian_khoa_hoc',
    intro_vi: 'Câu lạc bộ khoa học trẻ trưng bày mô hình năng lượng sạch. Gian hàng đặt ngay giữa hội chợ.',
    dialogue: { speaker_id: 'lan', text_en: 'Welcome to our science fair booth!' },
    slots: {
      intro:  { vi: 'Experiment, robot, microscope, data là những từ vựng thuộc lĩnh vực khoa học. Bạn hãy làm quen với từng từ.', en: 'Experiment, robot, microscope, data.' },
      listen: { vi: '{lan} thuyết minh với khách tham quan về quá trình thử nghiệm mô hình. Bạn hãy nghe xem nhóm thử nghiệm bao lâu.', en: 'We have been testing it for three weeks.' },
      read:   { vi: 'Tấm bảng quy trình nghiên cứu ghi rõ các bước thực hiện tuần tự. Bạn hãy đọc bước mở đầu trên bảng.', en: 'First, we wrote a hypothesis.' },
      write:  { vi: '{minh} viết dòng giới thiệu nguồn điện sạch vận hành chú rô-bốt nhỏ. Bạn hãy ghép câu giúp {minh}.', en: 'Our robot runs on clean electricity.' },
      speak:  { vi: '{lan} hỏi ước mơ nghiên cứu của bạn nếu làm nhà thiên văn. Bạn hãy trả lời bằng tiếng Anh.', en: 'I would study distant planets.' },
      boss:   { vi: 'Cách gian hàng không xa, Paddy đứng ngập ngừng trong làn sương mỏng. Bạn hãy sang bắt chuyện cùng Paddy.', en: 'Paddy, say hello!' },
    },
    afterVi: 'Gian hàng khoa học thu hút đông đảo du khách dừng chân tìm hiểu.',
  },
  education: {
    unit: 'int-u10', landmark: 2, scene_id: 'cn_ben_don_khach',
    intro_vi: 'Chiều cuối mùa hội, {minh} dẫn đoàn du khách tham quan bến đón khách. Ai cũng mỉm cười thân thiện.',
    dialogue: { speaker_id: 'minh', text_en: 'Welcome to the floating market!' },
    slots: {
      intro:  { vi: 'University, scholarship, lecture, major là những từ vựng về con đường học vấn. Bạn hãy học nghĩa từng từ.', en: 'University, scholarship, lecture, major.' },
      listen: { vi: '{lan} trò chuyện với đoàn khách về ngành học bảo vệ thiên nhiên mơ ước. Bạn hãy nghe câu chia sẻ của {lan}.', en: 'I love environmental science!' },
      read:   { vi: 'Sổ lưu bút trên bàn ghi ước nguyện học tập của anh chị khoá trên. Bạn hãy đọc dòng lưu bút.', en: 'I wish I had a scholarship.' },
      write:  { vi: '{minh} ghi lại kỷ niệm tham gia câu lạc bộ hùng biện của trường. Bạn hãy ghép câu nhật ký giúp {minh}.', en: 'I joined the debate club.' },
      speak:  { vi: 'Một vị du khách mỉm cười hỏi mong ước rèn luyện tiếng Anh của {minh}. Bạn hãy trả lời giúp {minh}.', en: 'I wish I spoke English more fluently.' },
      boss:   { vi: 'Tại bến đón khách cuối chợ, vạt sương cuối cùng vẫn vây quanh Paddy. Bạn hãy cùng cả lớp tới chào Paddy.', en: 'This is the last fog!' },
    },
    afterVi: 'Bến sông rực nắng chiều vàng. Tiếng chào hỏi thân thiện vang khắp cù lao trù phú.',
  },
};

// ── Hàm dùng chung ─────────────────────────────────────────────────────────

export function narratorStage(petId, companionId, companionC) {
  if (petId === companionId) return companionC;
  return NARRATOR_STAGE;
}

// Định nghĩa Boss của unit: bossOverride (chỉ tập kết mùa) hoặc REGIONS[unit.region].boss.
export function getUnitBossDef(unitId) {
  const unit = SEASON2_UNITS[unitId];
  if (!unit) return null;
  if (unit.finale && unit.bossOverride?.pet_id) return unit.bossOverride;
  return REGIONS[unit.region]?.boss || null;
}

// Boss của unit (đổi sang alt_pet_id nếu trùng pet đồng hành).
export function unitBoss(unitId, companionId) {
  const unit = SEASON2_UNITS[unitId];
  if (!unit) return null;
  const regBoss = getUnitBossDef(unitId);
  if (!regBoss) return null;
  const petId = regBoss.pet_id === companionId ? regBoss.alt_pet_id : regBoss.pet_id;
  return {
    ...(unit.bossStory || {}),
    pet_id: petId,
    alt_pet_id: regBoss.alt_pet_id,
    pet: petId,
    stage: BOSS_STAGE,
  };
}

export function lessonSlotIntro(lessonId, slot) {
  return SEASON2_LESSONS[lessonId]?.slots?.[slot] || null;
}

export function bossFogLevel(unitId, passedLessonIds = [], checkpointPassed = false) {
  if (checkpointPassed) return 0;
  const ids = Object.entries(SEASON2_LESSONS).filter(([, l]) => l.unit === unitId).map(([id]) => id);
  if (!ids.length) return 1;
  const done = ids.filter((id) => passedLessonIds.includes(id)).length;
  return Math.max(0.15, 1 - done / ids.length);
}

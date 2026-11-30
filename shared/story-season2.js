// shared/story-season2.js — Kịch bản dẫn nhập Mùa 2 "Trò chuyện", unit int-u1..int-u10 (trọn Mùa 2).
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
    premiseVi: '{tom} vừa cập Bến Đò Ông Tư. Sương Câm phủ bến, ai cũng ngại mở lời chào người lạ.',
    seasonThreadVi: '{minh} lần đầu dám chào {tom} bằng tiếng Anh.',
    arrival: { by: 'ong_tu', vi: 'Sương phủ kín bến. {tom} mới tới mà chưa ai dám chào.', en: 'Hello! Welcome to the river.' },
    landmarks: ['Bến gỗ', 'Ghế khách trên đò', 'Cờ hiệu mũi đò', 'Cọc đếm khách'],
    // Kịch bản thoại cho Boss của vùng BD (pet_id lấy từ REGIONS.BD.boss, không khai báo cứng ở đây)
    bossStory: {
      lieVi: 'Hỏi lại là xấu hổ.',
      hushVi: 'Flippy ngược sông lên đón {tom}. Sương làm Flippy ngại hỏi lại, nên ai nói gì cũng gật đầu cho qua dù không hiểu.',
      lines: {
        enter: { vi: 'Flippy gật gù trong sương: "Yes… yes…", mà mắt thì ngơ ngác.', en: 'Yes… yes… yes…' },
        hit: [
          { vi: 'Đúng rồi! Sương quanh Flippy mỏng đi một chút.' },
          { vi: 'Flippy ngẩng lên lắng nghe bạn.' },
          { vi: 'Flippy thôi gật bừa rồi!' },
        ],
        wrong: [
          { vi: 'Chưa đúng, nhưng không sao. Mình nói lại nha!' },
          { vi: 'Sương dày thêm chút xíu. Thử lại nào!' },
        ],
        retreat: { vi: 'Flippy lặn xuống sông. Sương quanh bến tan thêm một khúc.' },
        freed: { vi: 'Flippy cười toe: "Hỏi lại thì có gì mà ngại!"', en: 'Could you say that again?' },
        fail: { vi: 'Flippy vẫn gật gù trong sương. Ôn lại rồi mình quay lại nha!' },
      },
      clueVi: 'Sương rút về phía tây, nơi Rừng Tràm. Xa xa có tiếng hú rất khẽ, rồi tắt.',
    },
    epilogue: { by: 'ong_tu', vi: 'Nhờ các bạn, {ong_tu.title} cũng học được chữ "Hello". Vui ghê!', en: 'Thank you! See you later!' },
  },

  'int-u2': {
    region: 'TG',
    episodeVi: 'Tập 2 · Lá thư không tới',
    premiseVi: 'Tháp Gió là nơi gửi thư của cù lao. Thư lớp {tom} kẹt trên đỉnh tháp vì ai viết sai một chữ cũng bị gạch đỏ.',
    seasonThreadVi: '{minh} gửi được lá thư tiếng Anh đầu tiên dù còn lỗi.',
    arrival: { by: 'storm', vi: 'Gió vẫn thổi mà thư không bay được. Sương kẹt trên đỉnh tháp rồi!', en: "Let's do it together." },
    landmarks: ['Hòm thư lớp học', 'Chong chóng đo gió', 'Bảng tin nghề nghiệp', 'Sân tập dưới chân tháp'],
    bossStory: {
      lieVi: 'Đúng luật là đủ.',
      hushVi: 'Owlbert là thủ thư Tháp Gió. Sương làm Owlbert gạch đỏ mọi chữ sai, nên không ai dám viết thư nữa và tháp im lặng.',
      lines: {
        enter: { vi: 'Owlbert cầm bút đỏ, lẩm bẩm: "Sai… sai… sai…" Cả tháp im phăng phắc.', en: 'Wrong… wrong… wrong…' },
        hit: [
          { vi: 'Đúng ý rồi! Mắt Owlbert sáng lên một chút.' },
          { vi: 'Owlbert dừng bút, đọc lại câu của bạn kìa.' },
          { vi: 'Một lá thư vừa bay khỏi tháp!' },
        ],
        wrong: [
          { vi: 'Owlbert gạch một nét. Không sao, mình viết tiếp nha!' },
          { vi: 'Sai một chút thôi, ý của bạn vẫn rõ mà. Thử lại nào!' },
        ],
        retreat: { vi: 'Owlbert bay vào thư viện, ôm theo một lá thư chưa gạch.' },
        freed: { vi: 'Owlbert gác bút đỏ: hỏi ý người viết trước, rồi mới sửa.', en: 'What do you mean?' },
        fail: { vi: 'Sương còn quanh đỉnh tháp. Ôn lại rồi mình leo lên tiếp nha!' },
      },
      clueVi: 'Trong chồng thư có một lá không tên, nét chữ như vết cào trên thân tràm.',
    },
    epilogue: { by: 'storm', vi: 'Thư bay hết rồi! Lần sau mình cùng đi đưa thư nha.', en: "Let's do it together!" },
  },

  'int-u3': {
    region: 'VS',
    episodeVi: 'Tập 3 · Rừng trúc không lên tiếng',
    premiseVi: 'Sương Câm lấy mất tiếng của Linh Trúc, linh hồn rừng trúc sau Vườn Sữa. Bamboo nói liên tục để khỏi nghe sự im lặng.',
    seasonThreadVi: '{minh} mời {lan} về nhà mới và nói tiếng Anh cả buổi.',
    arrival: { by: 'bamboo', vi: 'Rừng trúc im quá, mình phải nói liên tục cho đỡ sợ!', en: 'How do you feel?' },
    homecoming: { by: 'cowdi', vi: 'Về nhà rồi! Mà sao Vườn Sữa im ắng vậy ta?', en: 'Tell me more!' },
    landmarks: ['Dây phơi đồ', 'Ngôi nhà mái đỏ', 'Lối vào rừng trúc', 'Sân hội cuối tuần'],
    bossStory: {
      lieVi: 'Rừng cần im lặng mới bình yên.',
      hushVi: 'Linh Trúc tin rằng rừng phải im mới yên. Sương lấy mất tiếng của Linh Trúc, cả rừng không ai gọi nhau nữa.',
      lines: {
        enter: { vi: 'Linh Trúc mở miệng mà không ra tiếng. Lá trúc đứng im.', en: '…' },
        hit: [
          { vi: 'Bạn nói rồi! Một cây trúc rung lá đáp lại.' },
          { vi: 'Nghe kìa, có tiếng lá rì rào!' },
          { vi: 'Linh Trúc quay về phía tiếng của bạn.' },
        ],
        wrong: [
          { vi: 'Lá trúc còn im. Nói tiếp nha, sai cũng được!' },
          { vi: 'Không sao đâu. Tiếng nhỏ cũng là tiếng mà!' },
        ],
        retreat: { vi: 'Linh Trúc lùi vào rừng, nhưng lá trúc đã bắt đầu rì rào.' },
        freed: { vi: 'Linh Trúc cất tiếng: rừng sống nhờ tiếng gọi nhau.', en: 'Can you hear me?' },
        fail: { vi: 'Rừng vẫn còn im. Ôn lại rồi mình quay lại gọi nha!' },
      },
      clueVi: 'Sương rút về phía Rừng Tràm. Lần này tiếng hú gần hơn, rồi lại tắt.',
    },
    epilogue: { by: 'bamboo', vi: 'Mình im một chút… và nghe thấy cả rừng. Cảm ơn bạn!', en: 'How do you feel now?' },
  },
  'int-u4': {
    region: 'CNS',
    episodeVi: 'Tập 4 · Những chữ nhỏ trên bia đá',
    premiseVi: 'Lớp {tom} đi dã ngoại ở Chín Nhánh Sông. Sương Câm xoá những chữ nhỏ trên bia đá cổ, câu nào cũng rời rạc.',
    seasonThreadVi: '{minh} dám đặt câu hỏi bằng tiếng Anh dù chưa chắc đúng ngữ pháp.',
    arrival: { by: 'draco', vi: 'Chín nhánh sông này giữ những chữ cổ nhất cù lao. Nay sương đã phủ kín bia đá.', en: 'The old words are gone.' },
    homecoming: { by: 'sparky', vi: 'Về Chín Nhánh Sông rồi! Lần này mình sẽ nói luôn, không chờ nữa.', en: 'Here I go!' },
    landmarks: ['Kho đồ thất lạc trên ghe', 'Đài ngắm trăng', 'Tiệm sách ven sông', 'Mái đình cổ', 'Bãi đua ghe'],
    bossStory: {
      lieVi: 'Phải chuẩn bị thật kỹ mới được nói.',
      hushVi: 'Sparky là chú rồng nhỏ mê học luật. Sương làm Sparky tin rằng chưa thuộc hết luật thì chưa được mở lời.',
      lines: {
        enter: { vi: 'Sparky lẩm nhẩm luật ngữ pháp trong sương, môi mấp máy mà chưa nói thành câu.', en: 'Not yet… not yet…' },
        hit: [
          { vi: 'Bạn nói trọn câu rồi! Đốm lửa trên đuôi Sparky sáng lên.' },
          { vi: 'Sparky ngừng lẩm nhẩm để lắng nghe câu của bạn.' },
          { vi: 'Một chữ nhỏ vừa hiện lại trên bia đá!' },
        ],
        wrong: [
          { vi: 'Chỉ sai một chữ nhỏ thôi, cả câu vẫn rõ nghĩa. Mình thử lại nhé!' },
          { vi: 'Không sao cả. Nói sai rồi sửa cũng là đang học!' },
        ],
        retreat: { vi: 'Sparky lùi về nhánh sông xa, cuốn sổ luật trong tay đã mỏng bớt.' },
        freed: { vi: 'Sparky phun một vệt lửa nhỏ: cứ nói đi, sai thì mình sửa!', en: 'Here I go!' },
        fail: { vi: 'Sương vẫn phủ bia đá. Mình ôn lại rồi quay lại nhé!' },
      },
      clueVi: 'Sau bia đá có một hàng chữ cào rất mảnh, hướng về Rừng Tràm, như muốn nhắn điều gì.',
    },
    epilogue: { by: 'draco', vi: 'Câu của bạn chưa tròn trịa, vậy mà bia đá đã sáng lại. Lạ thật…', en: 'Interesting… very interesting.' },
  },

  'int-u5': {
    region: 'CN',
    episodeVi: 'Tập 5 · Phiên chợ im tiếng',
    premiseVi: 'Chợ Nổi là nơi mọi ngả đường gặp nhau. Foxie mặc cả với ai cũng phải thắng, nên người mua lẫn người bán đều ngại lên tiếng.',
    seasonThreadVi: '{minh} lần đầu làm hướng dẫn viên nhí: chỉ đường cho một du khách.',
    // Assumption: chủ nhà CN là Bánh Bao (bun) nhưng repo chưa có ảnh C4/C5 → tạm dùng Minh. Có ảnh thì đổi by: 'bun'.
    arrival: { by: 'minh', vi: 'Chợ Nổi đông ghe mà im lặng lạ thường. Chẳng ai dám hỏi giá nữa.', en: 'Excuse me, how much is it?' },
    landmarks: ['Quán trà trên ghe', 'Đồng hồ đầu bến', 'Bưu điện bên chợ', 'Cây bẹo sạp quà'],
    bossStory: {
      lieVi: 'Nói chuyện là phải thắng.',
      hushVi: 'Foxie từ Rừng Tràm xuống chợ. Sương làm Foxie mặc cả với ai cũng phải thắng, nên cả chợ thôi trò chuyện.',
      lines: {
        enter: { vi: 'Foxie đứng chắn giữa chợ: "Giá đó à? Không được!" Cả dãy ghe im bặt.', en: 'No deal! I always win!' },
        hit: [
          { vi: 'Bạn hỏi thật lịch sự! Foxie vểnh tai lắng nghe.' },
          { vi: 'Một chiếc ghe vừa cất tiếng rao hàng trở lại.' },
          { vi: 'Foxie ngập ngừng, rồi khẽ gật đầu với bạn.' },
        ],
        wrong: [
          { vi: 'Chưa đúng lắm, nhưng bạn đã dám hỏi. Mình thử lại nhé!' },
          { vi: 'Không sao cả. Cả chợ vẫn đang chờ nghe bạn nói tiếp!' },
        ],
        retreat: { vi: 'Foxie lùi về cuối chợ, tiếng rao hàng rộn ràng thêm một quãng.' },
        freed: { vi: 'Foxie bật cười: hỏi ý người khác mới thật là trò chuyện!', en: 'What do you think?' },
        fail: { vi: 'Chợ vẫn còn im tiếng. Mình ôn lại rồi quay lại nhé!' },
      },
      clueVi: 'Foxie kể: đêm nào ở Rừng Tràm cũng có một tiếng hú rất buồn, rồi im bặt. Chưa ai dám hỏi đó là ai.',
    },
    epilogue: { by: 'tom', vi: '{minh} chỉ đường rất rõ ràng. {tom.title} rất tự hào về em.', en: 'Well done, {minh.name_en}!' },
  },

  'int-u6': {
    region: 'BS',
    episodeVi: 'Tập 6 · Những dòng chữ trên cát',
    premiseVi: 'Bến Sóng đón khách từ khắp nơi. Pingu từng hát hay nhất bến, nhưng từ khi sương tới, Pingu chỉ dám viết lên cát rồi xoá đi.',
    seasonThreadVi: '{lan} dám kể chuyến đi của mình bằng tiếng Anh trước cả lớp.',
    arrival: { by: 'leafy', vi: 'Sóng vẫn vỗ đều mà bến im quá. Pingu không còn hát nữa.', en: 'Little by little.' },
    homecoming: { by: 'flippy', vi: 'Về Bến Sóng rồi! Lần này, chưa hiểu là mình hỏi lại ngay.', en: 'Could you say that again?' },
    landmarks: ['Quán đầu sóng', 'Nhà chờ đón khách', 'Ngọn hải đăng', 'Bếp lửa nhà chài', 'Bãi cát viết chữ'],
    bossStory: {
      lieVi: 'Nói ra thì bị cười; viết thì an toàn.',
      hushVi: 'Pingu từng là ca sĩ của Bến Sóng. Một lần hát sai bị cười, Pingu chỉ còn viết lên cát rồi xoá, cả bến thôi hát theo.',
      lines: {
        enter: { vi: 'Pingu cặm cụi viết lên cát, sóng tới lại xoá sạch. Pingu vẫn không cất tiếng.', en: 'Shh…' },
        hit: [
          { vi: 'Bạn nói to và rõ! Pingu ngẩng lên nhìn bạn.' },
          { vi: 'Một con sóng vừa ngân theo câu của bạn.' },
          { vi: 'Pingu khe khẽ ngân nga một nốt nhạc.' },
        ],
        wrong: [
          { vi: 'Sai một chút thôi, không ai cười bạn đâu. Mình thử lại nhé!' },
          { vi: 'Sóng đã xoá chữ sai đi rồi. Bạn nói lại nào!' },
        ],
        retreat: { vi: 'Pingu lùi ra mép nước, nhưng đã khe khẽ hát theo tiếng sóng.' },
        freed: { vi: 'Pingu cất tiếng hát: sai thì mình thử lại!', en: 'Let me try again.' },
        fail: { vi: 'Bến Sóng vẫn còn im tiếng. Mình ôn lại rồi quay lại nhé!' },
      },
      clueVi: 'Cạnh dòng chữ Pingu viết có một hàng dấu chân sói, đi về phía Rừng Tràm rồi dừng lại.',
    },
    epilogue: { by: 'leafy', vi: 'Từng chút một, cả bến lại cất tiếng hát. Cảm ơn bạn đã kiên nhẫn!', en: 'Little by little, we sing again.' },
  },
  'int-u7': {
    region: 'RM',
    episodeVi: 'Tập 7 · Mầm non không dám nhú',
    premiseVi: 'Mùa này, mầm non ở Rẫy Mầm không chịu nhú lên. Sương Câm khiến cây nào cũng tin rằng mình còn quá nhỏ để làm được gì.',
    seasonThreadVi: '{minh} nhận ra giúp một việc nhỏ cũng có ích, kể cả lúc đang ốm.',
    arrival: { by: 'paddy', vi: 'Mùa này mầm non chẳng chịu nhú lên. Cây nào cũng bảo mình còn nhỏ quá.', en: 'The seeds are still sleeping.' },
    homecoming: { by: 'sprout', vi: 'Về Rẫy Mầm rồi! Lần này mình sẽ nhú lên, dù chỉ một chút thôi.', en: 'I can do a little.' },
    landmarks: ['Vườn hoa đầu rẫy', 'Chòi học tập trên rẫy', 'Chợ phiên đầu làng', 'Trạm xá làng'],
    bossStory: {
      lieVi: 'Phải lớn mới làm được.',
      hushVi: 'Sprout là mầm măng nhỏ nhất Rẫy Mầm. Sương làm Sprout tin rằng mình còn quá nhỏ, chưa làm được gì, nên cả rẫy thôi nhú mầm.',
      lines: {
        enter: { vi: 'Sprout co mình trong sương: "Mình còn nhỏ lắm, chưa nói được đâu…"', en: 'I am too small…' },
        hit: [
          { vi: 'Bạn nói được rồi! Sprout nhú lên thêm một chút.' },
          { vi: 'Một chiếc lá non vừa mở ra trên rẫy.' },
          { vi: 'Sprout ngẩng lên, đôi mắt sáng lấp lánh.' },
        ],
        wrong: [
          { vi: 'Sai một chút thôi, mầm nào cũng lớn từ từ. Mình thử lại nhé!' },
          { vi: 'Không sao cả. Mỗi lần thử là lớn thêm một chút!' },
        ],
        retreat: { vi: 'Sprout lùi vào luống đất, nhưng đã nhú cao hơn hôm qua.' },
        freed: { vi: 'Sprout vươn lên: bắt đầu nhỏ cũng là bắt đầu!', en: 'I can do a little.' },
        fail: { vi: 'Rẫy vẫn còn sương phủ. Mình ôn lại rồi quay lại nhé!' },
      },
      clueVi: 'Bà Ginseng kể: ngày xưa Rừng Tràm có một tiếng hú hay nhất cù lao. Rồi một hôm, tiếng hú ấy im bặt.',
    },
    epilogue: { by: 'ginseng', vi: 'Chuyện cũ còn dài lắm. Lần sau tới Rừng Tràm, bà kể tiếp cho bạn nghe.', en: 'Once upon a time…' },
  },

  'int-u8': {
    region: 'RT',
    episodeVi: 'Tập 8 · Tiếng hú cuối cùng',
    premiseVi: 'Lớp {tom} đi thực tế ở Rừng Tràm. Cả khu rừng im phăng phắc, còn Leo, thủ lĩnh của rừng, không chịu nói vì sao.',
    seasonThreadVi: '{minh} và {lan} chuẩn bị bài thuyết trình đầu tiên trước cả trường.',
    // Câu Tới vùng tóm lại các manh mối trước, cho người vào thẳng int-u8 nhờ kiểm tra đầu vào (không lộ twist).
    arrival: { by: 'foxie', vi: 'Lâu nay ai cũng nghe tiếng hú ở Rừng Tràm rồi im bặt. Hôm nay, mình vào tận nơi nhé!', en: 'What do you think it is?' },
    homecoming: { by: 'leo', vi: 'Về Rừng Tràm rồi! Lần này, chưa biết thì mình sẽ nói là chưa biết.', en: "I don't know yet." },
    landmarks: ['Lều trại của lớp', 'Tháp canh lửa', 'Bục đá giữa rừng'],
    bossStory: {
      lieVi: 'Thủ lĩnh không được nói không biết.',
      hushVi: 'Leo là thủ lĩnh Rừng Tràm. Leo không biết vì sao rừng im, nhưng sương khiến Leo tin rằng thủ lĩnh thì không được nói "không biết".',
      lines: {
        enter: { vi: 'Leo đứng chắn lối vào rừng: "Mọi chuyện vẫn ổn. Đừng hỏi nữa!"', en: 'Everything is fine. No questions!' },
        hit: [
          { vi: 'Bạn hỏi rất rõ ràng! Leo khựng lại một chút.' },
          { vi: 'Một khoảng sương trước mặt Leo vừa mỏng đi.' },
          { vi: 'Leo nhìn bạn, như đang suy nghĩ thật lâu.' },
        ],
        wrong: [
          { vi: 'Sai một chút thôi, câu hỏi của bạn vẫn rất hay. Mình thử lại nhé!' },
          { vi: 'Không sao cả. Bạn cứ hỏi tiếp, Leo đang nghe đấy!' },
        ],
        retreat: { vi: 'Leo lùi vào bóng tràm, nhưng ánh mắt đã bớt cứng rắn.' },
        freed: { vi: 'Leo thở ra: nói "chưa biết" cũng là dũng cảm.', en: "I don't know yet." },
        fail: { vi: 'Rừng tràm vẫn còn im. Mình ôn lại rồi quay lại nhé!' },
      },
      // Twist Mùa 2 (Story Bible 5.5): lộ ở cảnh giải sương của int-u8.
      clueVi: 'Cả nhóm im lặng lắng nghe. Một tiếng hú vang lên thật rõ, rồi Shadow chậm rãi bước ra khỏi rừng tràm.',
    },
    epilogue: { by: 'shadow', vi: 'Ngày xưa, tiếng hú của mình bị chê dở. Mình thôi hú, và làn sương đầu tiên sinh ra từ đó.', en: 'Can I say something?' },
  },

  'int-u9': {
    region: 'DDL',
    episodeVi: 'Tập 9 · Đêm hội đèn lồng',
    premiseVi: 'Đồi Đèn Lồng chuẩn bị đêm hội lớn. Pumpkin có một lễ hội riêng ở quê nhà nhưng không dám kể, vì sợ mọi người thấy lạ.',
    seasonThreadVi: 'Shadow tập cất tiếng trở lại, còn cả cù lao học cách lắng nghe.',
    arrival: { by: 'monk', vi: 'Đêm hội sắp tới rồi. Trước khi nói, mình cùng hít thở thật sâu nhé.', en: 'Breathe, then speak.' },
    homecoming: { by: 'pumpkin', vi: 'Về Đồi Đèn Lồng rồi! Lần này mình sẽ kể về lễ hội quê mình.', en: 'In my country, we…' },
    landmarks: ['Bãi cỏ chân đồi', 'Bảng tin đầu đồi', 'Con đường đèn lồng'],
    bossStory: {
      lieVi: 'Lễ của mình lạ, đừng kể.',
      hushVi: 'Pumpkin đến Đồi Đèn Lồng từ một nơi rất xa. Sương làm Pumpkin tin rằng lễ hội quê mình kỳ lạ, nên Pumpkin tắt đèn lồng và im lặng.',
      lines: {
        enter: { vi: 'Pumpkin tắt đèn lồng, nép sau làn sương, không kể gì về quê nhà.', en: 'It is too strange…' },
        hit: [
          { vi: 'Bạn kể hay quá! Đèn lồng của Pumpkin sáng lên một chút.' },
          { vi: 'Pumpkin ló đầu ra khỏi sương để nghe bạn.' },
          { vi: 'Một chiếc đèn lồng nữa vừa được thắp lên.' },
        ],
        wrong: [
          { vi: 'Sai một chút thôi, câu chuyện của bạn vẫn rất hay. Mình thử lại nhé!' },
          { vi: 'Không sao cả. Đêm hội vẫn đang chờ nghe bạn kể!' },
        ],
        retreat: { vi: 'Pumpkin lùi về cuối đồi, tay vẫn ôm chiếc đèn lồng đã sáng.' },
        freed: { vi: 'Pumpkin thắp đèn: lễ hội của mình cũng đáng được kể!', en: 'In my country, we…' },
        fail: { vi: 'Con đường đèn lồng vẫn còn tối. Mình ôn lại rồi quay lại nhé!' },
      },
      clueVi: 'Dưới chân đồi, Shadow khẽ hú theo tiếng trống hội. Lần này, không ai cười cả.',
    },
    epilogue: { by: 'monk', vi: 'Mọi người đã biết lắng nghe. Tiếng nói của ai cũng đáng được nghe.', en: 'Thank you for listening.' },
  },

  'int-u10': {
    region: 'CN',
    finale: true,
    // Tập kết mùa: Foxie (Boss vùng CN) đã được giải sương ở int-u5 → dùng Boss riêng.
    bossOverride: { pet_id: 'paddy', alt_pet_id: 'mimi' },
    episodeVi: 'Tập 10 · Hướng dẫn viên nhí ở Chợ Nổi',
    premiseVi: 'Chợ Nổi mở hội lớn đón khách khắp nơi. Sương cuối cùng kéo về, khiến ai cũng nghĩ tiếng Anh là của người nơi khác.',
    seasonThreadVi: '{minh} trả lời câu hỏi của cả mùa: dám làm hướng dẫn viên nhí ở Chợ Nổi.',
    arrival: { by: 'tom', vi: 'Hội chợ năm nay có rất nhiều du khách. {tom.title} tin {minh} làm được.', en: 'You can do it, {minh.name_en}!' },
    landmarks: ['Văn phòng hội chợ', 'Gian hàng khoa học', 'Bến đón khách cuối chợ'],
    bossStory: {
      lieVi: 'Tiếng Anh là của người khác.',
      hushVi: 'Paddy là cậu bé ruộng lúa. Sương cuối cùng làm Paddy tin rằng tiếng Anh là của người nơi khác, nên Paddy chỉ đứng nhìn du khách mà không dám chào.',
      lines: {
        enter: { vi: 'Paddy đứng lặng giữa chợ: "Tiếng Anh đâu phải của mình…"', en: 'English is not for me…' },
        hit: [
          { vi: 'Bạn nói tiếng Anh rõ ràng quá! Paddy ngẩng lên nghe.' },
          { vi: 'Một du khách mỉm cười, chào lại Paddy.' },
          { vi: 'Paddy khẽ nhắc theo câu của bạn.' },
        ],
        wrong: [
          { vi: 'Sai một chút thôi, tiếng Anh cũng là của bạn mà. Mình thử lại nhé!' },
          { vi: 'Không sao cả. Nói sai rồi sửa, ai cũng như vậy!' },
        ],
        retreat: { vi: 'Paddy lùi về bến, môi vẫn lẩm nhẩm câu chào tiếng Anh.' },
        freed: { vi: 'Paddy cười tươi: tiếng Anh cũng là của mình, còn tiếng Việt vẫn là nhà!', en: 'In Vietnamese, we say "xin chào".' },
        fail: { vi: 'Sương vẫn còn trên chợ. Mình ôn lại rồi quay lại nhé!' },
      },
      clueVi: 'Shadow cất tiếng hú thật dài. Cả cù lao im lặng lắng nghe, và Sương Câm tan hết.',
    },
    epilogue: { by: 'minh', vi: 'Mình vẫn còn nói sai, nhưng mình đã dám nói. Cảm ơn bạn đã đi cùng mình!', en: 'Thank you for coming with me!' },
  },

};

// Mỗi ải tách bạch: intro_vi (lời dẫn truyện), dialogue ({ speaker_id, text_en }), scene_id.
export const SEASON2_LESSONS = {
  // ── int-u1 · Bến Đò Ông Tư ──────────────────────────────────────────────
  greetings: {
    unit: 'int-u1', landmark: 0, scene_id: 'bd_ben_go',
    intro_vi: 'Sáng nay {tom} cập bến thăm làng. {tom.title} mới đến, chẳng ai dám chào {tom.title} trước. Mình chào nhé?',
    dialogue: { speaker_id: 'ong_tu', text_en: 'Good morning! Nice to meet you.' },
    slots: {
      intro:  { vi: 'Hello, hi, good morning… Đây là những lời chào đầu tiên. Mình cùng làm quen nhé.', en: 'Hello! Hi! Good morning!' },
      listen: { vi: 'Một vị khách vừa nói gì đó với {ong_tu}, mà {ong_tu.title} nghe không rõ. Bạn nghe giúp {ong_tu.title} nhé.', en: 'Nice to meet you!' },
      read:   { vi: 'Tấm bảng chào khách ở bến đã mờ gần hết chữ. Bạn đọc giúp nhé.', en: 'Welcome! Please sit here.' },
      write:  { vi: '{ong_tu} muốn viết lại lời chào lên tấm bảng gỗ. Bạn viết giúp {ong_tu.title} nhé.', en: 'Good morning, {tom.en}!' },
      speak:  { vi: '{tom} đang đứng ngay trước mặt. Bạn chào {tom.title} thật to nhé!', en: "Hello! I'm {minh.name_en}." },
      boss:   { vi: 'Xa xa, có ai đứng gật gù mãi trong sương. Mình lại gần hỏi thử nhé.', en: 'Excuse me, are you okay?' },
    },
    afterVi: 'Bến gỗ sáng lên. {tom} chào lại cả lớp!',
  },
  family: {
    unit: 'int-u1', landmark: 1, scene_id: 'bd_ghe_khach',
    intro_vi: 'Trên đò, {lan} khoe với {minh} tấm ảnh gia đình. Sương làm mờ mất mấy gương mặt. Mình gọi tên từng người nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'This is my mother.' },
    slots: {
      intro:  { vi: 'Bố, mẹ, anh, chị… Trong ảnh có những ai? Mình làm quen với tên gọi từng người nhé.', en: 'Father, mother, brother, sister.' },
      listen: { vi: '{lan} chỉ vào từng người trong ảnh và kể. Bạn nghe xem đó là ai nhé.', en: 'This is my father.' },
      read:   { vi: 'Mặt sau tấm ảnh có ghi tên từng người. Bạn đọc xem ai là ai nhé.', en: 'My grandfather and grandmother.' },
      write:  { vi: '{lan} muốn viết vài dòng giới thiệu gia đình gửi {tom}. Bạn ghép câu giúp {lan} nhé.', en: 'I have one brother.' },
      speak:  { vi: '{ong_tu} ghé nhìn tấm ảnh: "Ai đây con?" Bạn trả lời giúp {lan} nhé.', en: 'She is my mother.' },
      boss:   { vi: 'Ở mũi đò, một bóng ai đứng im lìm trong sương. Mình lại xem là ai nhé.', en: 'Who is that?' },
    },
    afterVi: 'Ghế khách trên đò sáng lên. {ong_tu} đã nhớ tên cả nhà {lan}.',
  },
  colors: {
    unit: 'int-u1', landmark: 2, scene_id: 'bd_co_hieu',
    intro_vi: 'Lá cờ hiệu trên mũi đò đã bạc hết màu. Mình cùng {lan} gọi từng màu về lại nhé!',
    dialogue: { speaker_id: 'lan', text_en: 'What color do you like?' },
    slots: {
      intro:  { vi: 'Đỏ, xanh, vàng, tím… Màu nào cũng có tên tiếng Anh. Mình học từng màu nhé.', en: 'Red, blue, yellow, green.' },
      listen: { vi: 'Cô bán áo trên đò đang rao từng màu áo. Bạn nghe xem cô rao màu gì nhé.', en: 'I like the blue shirt.' },
      read:   { vi: 'Bảng giá áo phai chữ, chỉ còn đọc được vài dòng. Bạn tìm giúp màu áo trên bảng nhé.', en: 'It is a pink T-shirt.' },
      write:  { vi: 'Bé {mai} thích áo màu hồng và màu tím. Bạn ghép câu giúp {lan} ghi lại nhé.', en: '{mai.name_en} loves pink and purple.' },
      speak:  { vi: '{tom} thích màu gì nhỉ? Bạn hỏi {tom.title} bằng tiếng Anh nhé!', en: 'What color do you like?' },
      boss:   { vi: 'Cờ vừa có màu, sương xám lại cuộn về. Mình ra mũi đò xem sao nhé.', en: 'Where are the colors?' },
    },
    afterVi: 'Cờ hiệu tung bay đủ màu. Chiếc đò rực rỡ giữa sông.',
  },
  numbers: {
    unit: 'int-u1', landmark: 3, scene_id: 'bd_coc_dem',
    intro_vi: 'Khách lên đò mỗi lúc một đông, {ong_tu} đếm mãi không xong. Bạn phụ {ong_tu.title} đếm nhé?',
    dialogue: { speaker_id: 'ong_tu', text_en: 'How many people are there?' },
    slots: {
      intro:  { vi: 'One, two, three… Mình cùng đếm bằng tiếng Anh nhé!', en: 'One, two, three…' },
      listen: { vi: 'Một vị khách nói số vé, nhưng gió sông thổi bạt mất. Bạn nghe xem khách mua mấy vé nhé.', en: 'Two tickets, please.' },
      read:   { vi: 'Cuốn sổ đếm khách của {ong_tu.title} bị nước sông làm ướt. Bạn đọc lại số khách giúp {ong_tu.title} nhé.', en: 'There are twelve people.' },
      write:  { vi: '{ong_tu} cần ghi số khách lên cọc gỗ. Bạn viết giúp {ong_tu.title} nhé.', en: 'Fifteen people on the boat.' },
      speak:  { vi: 'Bé {mai} hỏi bạn năm nay mấy tuổi. Bạn trả lời bằng tiếng Anh nhé!', en: 'I am ten years old.' },
      boss:   { vi: 'Đò ra giữa sông lại gặp bóng ai gật gù trong sương. Mình lại gần chào thử nhé.', en: 'Hello? Are you okay?' },
    },
    afterVi: 'Cọc đếm khách sáng lên. Đò rời bến, sương mỏng dần.',
  },

  // ── int-u2 · Tháp Gió ───────────────────────────────────────────────────
  school: {
    unit: 'int-u2', landmark: 0, scene_id: 'tg_hom_thu',
    intro_vi: 'Gió trên Tháp Gió thổi bay hết ghi chú của lớp {tom}. Mình nhặt lại từng chữ nhé?',
    dialogue: { speaker_id: 'tom', text_en: 'Open your notebooks, please!' },
    slots: {
      intro:  { vi: 'Book, pencil, desk… Đây là đồ dùng quen thuộc ở trường. Mình học tên từng món nhé.', en: 'Book, pencil, notebook.' },
      listen: { vi: '{tom} đọc lịch học cho cả lớp, nhưng gió thổi mạnh quá. Bạn nghe xem môn yêu thích của {minh} là môn gì nhé.', en: 'English is my favorite subject.' },
      read:   { vi: 'Lá thư {tom.title} gửi cả lớp bị sương phủ mấy chỗ. Bạn đọc xem thư viện nằm ở đâu nhé.', en: 'The library is next to the classroom.' },
      write:  { vi: 'Storm đang chờ thư mới để mang lên tháp. Bạn ghép câu giúp {tom.title} nhé.', en: 'The pencil is on the desk.' },
      speak:  { vi: '{lan} tìm mãi không thấy cây bút chì. Bạn chỉ cho {lan} bút đang ở đâu nhé.', en: 'Your pencil is on the desk.' },
      boss:   { vi: 'Thư lên tới đỉnh tháp thì bị giữ lại, có ai đang gạch đỏ từng chữ trong sương. Mình lên xem nhé.', en: 'Who is in the tower?' },
    },
    afterVi: 'Ghi chú của lớp đã gọn gàng trở lại. Storm cất cánh mang thư đi.',
  },
  weather: {
    unit: 'int-u2', landmark: 1, scene_id: 'tg_chong_chong',
    intro_vi: 'Trên đỉnh Tháp Gió, trời đổi liên tục: lúc nắng, lúc mưa. Mình cùng Owlbert xem thời tiết hôm nay nhé?',
    dialogue: { speaker_id: 'owlbert', text_en: "What's the weather like today?" },
    slots: {
      intro:  { vi: 'Sunny, rainy, windy, cloudy… Mỗi kiểu trời có một tên riêng. Mình học từng tên nhé.', en: 'Sunny, rainy, windy, cloudy.' },
      listen: { vi: 'Chiếc chong chóng trên tháp quay tít và báo thời tiết. Bạn nghe xem hôm nay trời thế nào nhé.', en: 'It is sunny and warm.' },
      read:   { vi: 'Bảng dự báo trên tháp chỉ còn vài dòng đọc được. Bạn đọc xem Chủ nhật trời ra sao nhé.', en: 'Sunday may be cloudy.' },
      write:  { vi: 'Mimi muốn ghi thời tiết hôm nay vào sổ tay. Bạn ghép câu giúp Mimi nhé.', en: 'It is windy today.' },
      speak:  { vi: 'Mimi hỏi bạn thích mùa nào nhất trong năm. Bạn trả lời Mimi nhé!', en: 'I like spring.' },
      boss:   { vi: 'Gió bỗng đổi hướng, kéo sương phủ kín đỉnh tháp. Mình bám chắc rồi đi lên nhé.', en: 'The fog is coming!' },
    },
    afterVi: 'Chong chóng quay tít! Mimi đã nhớ đủ bốn mùa.',
  },
  jobs: {
    unit: 'int-u2', landmark: 2, scene_id: 'tg_bang_tin',
    intro_vi: 'Dưới chân Tháp Gió, các cô chú làm đủ nghề đang chờ nhận thư. Mình cùng {khoa} tìm hiểu từng nghề nhé?',
    dialogue: { speaker_id: 'khoa', text_en: 'What does your father do?' },
    slots: {
      intro:  { vi: 'Doctor, nurse, farmer… Ai cũng có một công việc. Mình học tên từng nghề nhé.', en: 'Doctor, nurse, farmer.' },
      listen: { vi: 'Storm đọc to lá thư mời các cô chú làm nghề. Bạn nghe xem chú ấy làm nghề gì nhé.', en: 'He is an engineer.' },
      read:   { vi: 'Mấy tấm thẻ nghề trên bảng tin bị gió thổi lật ngược. Bạn đọc xem bác nông dân làm gì nhé.', en: 'A farmer grows rice.' },
      write:  { vi: '{khoa} muốn viết thiệp cảm ơn cô y tá ở trạm xá. Bạn ghép câu giúp {khoa.title} nhé.', en: 'She is a nurse.' },
      speak:  { vi: '{khoa} hỏi lớn lên bạn muốn làm nghề gì. Bạn trả lời {khoa.title} nhé!', en: 'I want to be a pilot.' },
      boss:   { vi: 'Tấm thiệp vừa viết xong đã bị gạch đỏ một nét trong sương. Mình đi tìm xem ai gạch nhé.', en: 'Is it wrong?' },
    },
    afterVi: 'Bảng tin nghề sáng lên! Ai cũng nhận được thư của mình.',
  },
  body: {
    unit: 'int-u2', landmark: 3, scene_id: 'tg_san_tap',
    intro_vi: 'Gió trên Tháp Gió mát rượi, {tom} cho cả lớp khởi động trước khi leo tháp. Mình tập cùng {lan} nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'Raise your arm, please.' },
    slots: {
      intro:  { vi: 'Head, arm, leg… Đây là tên các bộ phận cơ thể. Mình chỉ vào từng bộ phận và gọi tên nhé.', en: 'Head, eye, ear, nose.' },
      listen: { vi: '{tom} hô từng động tác khởi động. Bạn nghe xem {tom.title} bảo xoay phần nào nhé.', en: 'Turn your head slowly.' },
      read:   { vi: 'Tấm bảng hướng dẫn khởi động dán ở sân tập. Bạn đọc xem bước tiếp theo là gì nhé.', en: 'Stretch your legs.' },
      write:  { vi: '{lan} ghi lại lời {tom.title} dặn sau giờ tập. Bạn ghép câu giúp {lan} nhé.', en: 'Wash your hands.' },
      speak:  { vi: '{minh} bị đau chân mà ngại nói. Bạn nói giúp {minh} với {tom.title} nhé.', en: 'My foot hurts.' },
      boss:   { vi: 'Khởi động xong, cả lớp leo lên đỉnh tháp đầy sương. Mình đi sát nhau nhé!', en: "Let's go up the tower!" },
    },
    afterVi: 'Sân tập sáng lên! Cả lớp đã sẵn sàng leo tháp.',
  },

  // ── int-u3 · Vườn Sữa ───────────────────────────────────────────────────
  clothing: {
    unit: 'int-u3', landmark: 0, scene_id: 'vs_day_phoi',
    intro_vi: 'Hôm nay bé {mai} ra Vườn Sữa thăm Cowdi mà chưa biết mặc gì. Mình chọn đồ cùng {mai} nhé?',
    dialogue: { speaker_id: 'mai', text_en: 'What should I wear today?' },
    slots: {
      intro:  { vi: 'Shirt, jeans, socks, hat… Dây phơi đầy quần áo. Mình gọi tên từng món nhé.', en: 'Shirt, jeans, socks, hat.' },
      listen: { vi: 'Anh {minh} dặn {mai} mang theo vài món đồ. Bạn nghe xem {mai} cần mang mấy đôi tất nhé.', en: 'Two pairs of socks, please.' },
      read:   { vi: 'Mẹ viết cho {mai} một tờ giấy dặn dò trước chuyến đi Đà Lạt. Bạn đọc xem mẹ dặn gì nhé.', en: 'Da Lat gets cold at night.' },
      write:  { vi: '{mai} muốn viết tờ ghi chú dán lên cửa phòng. Bạn ghép câu giúp {mai} nhé.', en: 'My shoes are by the door.' },
      speak:  { vi: '{mai} hỏi: "Anh đang mặc gì vậy?" Bạn trả lời {mai} nhé!', en: 'I am wearing a T-shirt.' },
      boss:   { vi: 'Gió từ rừng trúc thổi tới, lạnh và im lặng lạ thường trong sương. Mình đi về phía rừng trúc nhé.', en: 'Why is it so quiet?' },
    },
    afterVi: 'Dây phơi sáng lên! {mai} đã chọn được bộ đồ thật ưng ý.',
  },
  house: {
    unit: 'int-u3', landmark: 1, scene_id: 'vs_nha_mai_do',
    intro_vi: 'Nhà {minh} vừa dọn về gần Vườn Sữa. {minh} mời {lan} sang chơi và muốn giới thiệu từng phòng. Mình đi cùng nhé?',
    dialogue: { speaker_id: 'minh', text_en: 'Welcome to our new house!' },
    slots: {
      intro:  { vi: 'Kitchen, bedroom, living room… Mỗi phòng một tên. Mình học tên phòng và đồ đạc nhé.', en: 'Kitchen, bedroom, living room.' },
      listen: { vi: '{minh} kể phòng nào nằm cạnh phòng nào. Bạn nghe xem nhà bếp ở đâu nhé.', en: 'The kitchen is next to the living room.' },
      read:   { vi: 'Bản vẽ ngôi nhà mới có ghi chú từng phòng. Bạn đọc xem phòng khách có gì nhé.', en: 'There is a big sofa.' },
      write:  { vi: '{minh} viết thiệp mời {lan} sang ăn cơm. Bạn ghép câu giúp {minh} nhé.', en: 'There are six chairs.' },
      speak:  { vi: '{lan} hỏi phòng ngủ ở đâu. Bạn chỉ đường cho {lan} nhé!', en: 'Walk up the stairs.' },
      boss:   { vi: 'Nhìn qua cửa sổ, rừng trúc chìm trong sương, không một tiếng lá. Mình lắng nghe thử nhé.', en: 'Listen… nothing.' },
    },
    afterVi: 'Ngôi nhà sáng đèn ấm cúng! {lan} rất thích khu vườn nhỏ.',
  },
  emotions: {
    unit: 'int-u3', landmark: 2, scene_id: 'vs_loi_vao_truc',
    intro_vi: 'Bên rừng trúc, mỗi bạn nhỏ hôm nay mang một tâm trạng khác nhau. Mình cùng Bamboo gọi tên cảm xúc nhé?',
    dialogue: { speaker_id: 'bamboo', text_en: 'How do you feel today?' },
    slots: {
      intro:  { vi: 'Happy, sad, nervous, proud… Cảm xúc nào cũng có tên. Mình làm quen từng cảm xúc nhé.', en: 'Happy, sad, nervous, proud.' },
      listen: { vi: 'Lá trúc rì rào kể tâm trạng của từng bạn. Bạn nghe xem bạn ấy đang thấy thế nào nhé.', en: 'I feel nervous.' },
      read:   { vi: '{lan} viết nhật ký trước buổi thuyết trình đầu tiên. Bạn đọc xem {lan} biết ơn điều gì nhé.', en: 'I am grateful for your support.' },
      write:  { vi: 'Bamboo muốn viết vài lời động viên {lan}. Bạn ghép câu giúp Bamboo nhé.', en: 'Stay calm and be confident.' },
      speak:  { vi: 'Bamboo hỏi hôm nay bạn thấy thế nào. Bạn kể cho Bamboo nghe nhé!', en: 'I feel happy today.' },
      boss:   { vi: 'Suỵt… Bamboo vừa nghe thấy một tiếng gọi rất nhỏ trong sương. Mình đi theo tiếng gọi ấy nhé.', en: 'Did you hear that?' },
    },
    afterVi: 'Rừng trúc rì rào trở lại! Ai cũng gọi được tên cảm xúc của mình.',
  },
  hobbies: {
    unit: 'int-u3', landmark: 3, scene_id: 'vs_san_hoi',
    intro_vi: 'Cuối tuần, Vườn Sữa mở hội cho các bạn khoe sở thích. Cowdi tò mò lắm, mình kể cho Cowdi nghe nhé?',
    dialogue: { speaker_id: 'cowdi', text_en: 'What do you like doing?' },
    slots: {
      intro:  { vi: 'Reading, cooking, swimming… Ai cũng có một trò mình thích. Mình học tên các sở thích nhé.', en: 'Reading, cooking, swimming.' },
      listen: { vi: 'Các bạn ở hội lần lượt kể sở thích của mình. Bạn nghe xem bạn ấy thích chơi gì nhé.', en: 'I enjoy playing chess.' },
      read:   { vi: 'Tờ đăng ký câu lạc bộ đã có vài cái tên. Bạn đọc xem {lan} thích làm gì nhé.', en: '{lan.name_en} loves reading and drawing.' },
      write:  { vi: 'Cowdi muốn ghi sở thích của bạn vào cuốn sổ hội. Bạn ghép câu giúp Cowdi nhé.', en: 'I am good at swimming.' },
      speak:  { vi: 'Cowdi hỏi cuối tuần bạn hay làm gì. Bạn trả lời Cowdi bằng tiếng Anh nhé!', en: 'I go cycling on Sunday.' },
      boss:   { vi: 'Cả vườn đã lên tiếng, chỉ rừng trúc vẫn im lìm trong sương. Mình vào rừng nhé.', en: "Let's go into the forest." },
    },
    afterVi: 'Sân hội sáng lên! Đàn gà cũng ríu rít theo.',
  },
  // ── int-u4 · Chín Nhánh Sông ────────────────────────────────────────────
  pronouns: {
    unit: 'int-u4', landmark: 0, scene_id: 'cns_kho_do',
    intro_vi: 'Sau buổi dã ngoại, trên ghe còn sót lại nhiều đồ mà chẳng ghi tên ai. Mình trả đồ về đúng chủ nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'Is this notebook yours?' },
    slots: {
      intro:  { vi: 'I, you, he, she… Đây là các đại từ nhân xưng. Mình làm quen từng từ nhé.', en: 'I, you, he, she, we, they.' },
      listen: { vi: '{minh} giơ từng món đồ lên hỏi cả lớp. Bạn nghe xem bạn ấy trả lời thế nào nhé.', en: 'No, mine is blue.' },
      read:   { vi: 'Mảnh giấy dán ở kho đồ ghi đặc điểm của từng người. Bạn đọc xem cặp màu xanh là của ai nhé.', en: 'His bag is green.' },
      write:  { vi: '{lan} muốn dán nhãn tên lên từng món đồ. Bạn ghép câu giúp {lan} nhé.', en: 'This book is mine.' },
      speak:  { vi: 'Một chú mèo con lạc lên ghe. Bạn tả bộ lông của nó cho cả nhóm nghe nhé!', en: 'Its fur is snow white.' },
      boss:   { vi: 'Bia đá ven sông mất hết những chữ nhỏ, có ai đang lẩm nhẩm sau làn sương. Mình vòng ra sau bia đá nhé.', en: 'Who is behind the stone?' },
    },
    afterVi: 'Kho đồ thất lạc sáng lên! Món đồ nào cũng đã về đúng chủ.',
  },
  articles: {
    unit: 'int-u4', landmark: 1, scene_id: 'cns_dai_ngam_trang',
    intro_vi: 'Đêm trên cồn, lớp ngồi ngắm trăng. Tấm bảng ở đài ngắm trăng mất hết chữ a, an, the. Mình tìm lại nhé?',
    dialogue: { speaker_id: 'minh', text_en: 'The moon is bright tonight.' },
    slots: {
      intro:  { vi: 'A book, an apple, the sun… Ba chữ nhỏ mà rất quan trọng. Mình học cách dùng từng chữ nhé.', en: 'A book, an apple, the sun.' },
      listen: { vi: '{lan} kể về bữa sáng hôm nay. Bạn nghe xem {lan} đã ăn gì nhé.', en: 'I had bread and an apple.' },
      read:   { vi: 'Tấm bảng ở đài ngắm trăng còn thiếu vài chữ nhỏ. Bạn đọc rồi điền lại cho đủ nhé.', en: 'The Earth travels around the sun.' },
      write:  { vi: 'Trước khi ra cồn, mẹ dặn {minh} một câu. Bạn ghép câu giúp {minh} ghi lại nhé.', en: 'Take an umbrella, please.' },
      speak:  { vi: 'Bé {mai} chỉ lên trời hỏi: "Cái gì kia?" Bạn trả lời {mai} nhé!', en: 'It is the moon.' },
      boss:   { vi: 'Trăng vừa lên thì sương lại kéo tới phủ mờ bia đá. Mình ra bia đá xem sao nhé.', en: 'Where did the words go?' },
    },
    afterVi: 'Đài ngắm trăng sáng lên! Chữ a, an, the đã về đúng chỗ.',
  },
  'prepositions-place': {
    unit: 'int-u4', landmark: 2, scene_id: 'cns_tiem_sach',
    intro_vi: '{lan} làm rơi chìa khoá xe đạp đâu đó trong tiệm sách ven sông. Mình tìm giúp {lan} nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'I cannot find my bike key!' },
    slots: {
      intro:  { vi: 'In, on, under, next to… Đây là các từ chỉ vị trí. Mình học từng từ nhé.', en: 'In, on, under, next to.' },
      listen: { vi: '{minh} vừa thấy chiếc chìa khoá. Bạn nghe xem chìa khoá nằm ở đâu nhé.', en: 'Look under the chair.' },
      read:   { vi: 'Tấm bản đồ quanh tiệm sách ghi vị trí từng cửa hàng. Bạn đọc xem tiệm sách đối diện tiệm nào nhé.', en: 'The bookstore is opposite the bakery.' },
      write:  { vi: '{lan} muốn nhắn cho {minh} chỗ hẹn gặp. Bạn ghép câu giúp {lan} nhé.', en: 'I will wait at the gate.' },
      speak:  { vi: 'Một em nhỏ hỏi tiệm sách ở đâu. Bạn chỉ đường cho em ấy nhé!', en: 'It is next to the bank.' },
      boss:   { vi: 'Từ tiệm sách nhìn ra, sương đang vây kín mái đình cổ. Hình như có gì đó động đậy. Mình ra xem nhé.', en: 'Something is moving in the fog.' },
    },
    afterVi: 'Tiệm sách ven sông sáng lên! {lan} đã tìm lại được chìa khoá.',
  },
  'wh-questions': {
    unit: 'int-u4', landmark: 3, scene_id: 'cns_mai_dinh',
    intro_vi: 'Câu lạc bộ tiếng Anh họp dưới mái đình cổ. {lan} cần phỏng vấn {minh} cho bản tin. Mình đặt câu hỏi nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'May I ask you a few questions?' },
    slots: {
      intro:  { vi: 'What, where, when, who, why… Đây là các từ để hỏi. Mình học cách dùng từng từ nhé.', en: 'What, where, when, who, why?' },
      listen: { vi: '{minh} đang trả lời câu hỏi đầu tiên. Bạn nghe xem {minh} thường học ở đâu nhé.', en: 'I study in the library after class.' },
      read:   { vi: 'Bản nháp bản tin của {lan} có sẵn vài câu hỏi. Bạn đọc xem {lan} hỏi về điều gì nhé.', en: 'Which skill do you enjoy most?' },
      write:  { vi: '{lan} cần thêm một câu hỏi cho buổi phỏng vấn. Bạn ghép câu giúp {lan} nhé.', en: 'When do you practice English?' },
      speak:  { vi: 'Giờ đến lượt bạn làm phóng viên. Bạn hỏi {minh} đến câu lạc bộ bằng cách nào nhé!', en: 'How do you get to the club?' },
      boss:   { vi: 'Một câu hỏi vừa vang lên, Sparky giật mình lùi sâu vào sương. Mình hỏi Sparky vì sao nhé.', en: 'Why are you hiding, Sparky?' },
    },
    afterVi: 'Mái đình cổ sáng lên! Bản tin của câu lạc bộ đã đủ câu hỏi.',
  },
  'numbers-basic': {
    unit: 'int-u4', landmark: 4, scene_id: 'cns_bai_dua_ghe',
    intro_vi: 'Trường mở hội thao lần thứ hai mươi bên bãi đua ghe. Bảng điểm rối tung cả lên. Mình đọc số giúp {minh} nhé?',
    dialogue: { speaker_id: 'minh', text_en: 'Welcome to our twentieth sports day!' },
    slots: {
      intro:  { vi: 'Twenty, hundred, first, second… Có số để đếm và số để xếp hạng. Mình học cả hai nhé.', en: 'Twenty, hundred, first, second.' },
      listen: { vi: 'Loa đầu bãi đang đọc kết quả cuộc đua. Bạn nghe xem ai về nhất nhé.', en: '{mai.name_en} finished first in her group.' },
      read:   { vi: 'Bảng thông báo hội thao ghi số học sinh tham gia. Bạn đọc xem hôm nay có bao nhiêu bạn nhé.', en: 'Over one thousand students are here today.' },
      write:  { vi: '{minh} muốn ghi thứ hạng của mình vào sổ. Bạn ghép câu giúp {minh} nhé.', en: 'I came second in the race.' },
      speak:  { vi: '{lan} rủ cả nhóm đi ăn mừng. Bạn nói giúp {lan} chỗ gặp nhau nhé!', en: 'Let us meet on the second floor.' },
      boss:   { vi: 'Tiếng reo hò vang khắp bãi, Sparky hết chỗ trốn trong sương. Mình gọi Sparky ra nhé.', en: 'Sparky, it is your turn!' },
    },
    afterVi: 'Bãi đua ghe sáng lên! Không ai bỏ cuộc, kể cả người về cuối.',
  },

  // ── int-u5 · Chợ Nổi ────────────────────────────────────────────────────
  'daily-phrases': {
    unit: 'int-u5', landmark: 0, scene_id: 'cn_quan_tra',
    intro_vi: 'Một du khách ghé quán trà trên ghe, nói nhanh đến mức {lan} chưa kịp nghe. Mình đáp lời khách cùng {lan} nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'Can you speak slowly, please?' },
    slots: {
      intro:  { vi: 'Hello, thank you, excuse me… Đây là những câu mình nói mỗi ngày. Mình tập từng câu nhé.', en: 'Hello, thank you, excuse me.' },
      listen: { vi: 'Du khách gọi một món đồ uống. Bạn nghe xem khách muốn uống gì nhé.', en: 'I would like a cup of lotus tea.' },
      read:   { vi: 'Tấm bảng trên quán trà ghi lời chào khách. Bạn đọc xem quán chúc khách điều gì nhé.', en: "You're welcome! Have a great trip!" },
      write:  { vi: '{lan} muốn viết lời cảm ơn gửi du khách. Bạn ghép câu giúp {lan} nhé.', en: 'Thank you very much!' },
      speak:  { vi: 'Khách nói nhanh quá, {lan} chưa hiểu. Bạn giúp {lan} nhờ khách nói lại nhé!', en: "Sorry, I don't understand. Can you repeat?" },
      boss:   { vi: 'Từ giữa chợ vọng lại một giọng nói lấn át mọi tiếng rao hàng trong sương. Mình đi về phía giọng nói ấy nhé.', en: 'Who is shouting at the market?' },
    },
    afterVi: 'Quán trà trên ghe sáng lên! Du khách mỉm cười cảm ơn {lan}.',
  },
  'time-and-date': {
    unit: 'int-u5', landmark: 1, scene_id: 'cn_dong_ho_ben',
    intro_vi: 'Chợ Nổi họp từ tờ mờ sáng, mà chiếc đồng hồ đầu bến lại chạy lung tung. Mình xem giờ giúp {minh} nhé?',
    dialogue: { speaker_id: 'minh', text_en: 'What time is it now?' },
    slots: {
      intro:  { vi: 'Monday, Tuesday, seven o\'clock… Đây là cách nói ngày và giờ. Mình học từng cách nói nhé.', en: "Monday, Tuesday, seven o'clock." },
      listen: { vi: '{lan} xem đồng hồ và báo giờ cho cả nhóm. Bạn nghe xem bây giờ là mấy giờ nhé.', en: 'It is quarter past four.' },
      read:   { vi: 'Tờ lịch dán ở đầu bến đã cũ và phai màu. Bạn đọc giúp {minh} xem hôm nay là thứ mấy nhé.', en: 'Today is Wednesday.' },
      write:  { vi: '{minh} muốn ghi lịch hẹn cuối tuần vào sổ tay. Bạn ghép câu giúp {minh} nhé.', en: 'Let us meet on Saturday.' },
      speak:  { vi: 'Một bác lái ghe hỏi giờ. Bạn trả lời bác thật rõ nhé!', en: "It is seven o'clock." },
      boss:   { vi: 'Đúng lúc chợ đông nhất, Foxie chặn ngang dãy ghe trong sương. Mình lại nói chuyện với Foxie nhé.', en: 'It is time to talk.' },
    },
    afterVi: 'Đồng hồ đầu bến chạy đúng giờ! Ghe hàng đã kịp vào chợ.',
  },
  directions: {
    unit: 'int-u5', landmark: 2, scene_id: 'cn_buu_dien',
    intro_vi: 'Một du khách cầm bản đồ mà vẫn lạc. Hôm nay {minh} lần đầu làm hướng dẫn viên nhí. Mình đi cùng {minh} nhé?',
    dialogue: { speaker_id: 'minh', text_en: 'Go straight, then turn left.' },
    slots: {
      intro:  { vi: 'Go straight, turn left, turn right… Đây là những từ để chỉ đường. Mình tập chỉ đường nhé.', en: 'Go straight, turn left, turn right.' },
      listen: { vi: 'Du khách hỏi đường đến một nơi trong chợ. Bạn nghe xem khách muốn đi đâu nhé.', en: 'How do I get to the post office?' },
      read:   { vi: 'Tấm bản đồ của du khách rách mất một góc. Bạn đọc xem bưu điện nằm đối diện chỗ nào nhé.', en: 'The post office is opposite the park.' },
      write:  { vi: '{minh} muốn ghi lời chỉ đường ra mảnh giấy cho khách. Bạn ghép câu giúp {minh} nhé.', en: 'Cross the street at the traffic lights.' },
      speak:  { vi: 'Đã đến lúc {minh} lên tiếng. Bạn giúp {minh} chỉ đường cho du khách nhé!', en: 'Go straight for one block.' },
      boss:   { vi: 'Bưu điện ngay trước mặt, nhưng Foxie lại đứng chắn lối trong sương. Mình xin Foxie cho đi qua nhé.', en: 'Excuse me, may I pass?' },
    },
    afterVi: 'Bưu điện bên chợ sáng lên! Du khách đã tìm được đường.',
  },
  'money-prices': {
    unit: 'int-u5', landmark: 3, scene_id: 'cn_cay_beo',
    intro_vi: 'Cây bẹo sạp quà treo đủ thứ hàng, mà chẳng ai dám hỏi giá. Mình hỏi giá cùng {lan} nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'How much is this green T-shirt?' },
    slots: {
      intro:  { vi: 'Cash, card, price, change… Đây là những từ khi mua bán. Mình làm quen trước khi đi chợ nhé.', en: 'Cash, card, price, change.' },
      listen: { vi: 'Cô bán hàng báo giá chiếc áo {lan} thích. Bạn nghe xem áo giá bao nhiêu nhé.', en: 'It is twelve dollars.' },
      read:   { vi: 'Cô bán hàng đưa {lan} tờ hoá đơn. Bạn đọc xem tổng cộng bao nhiêu tiền nhé.', en: 'Your total is fifteen dollars.' },
      write:  { vi: '{lan} muốn hỏi sạp có đang giảm giá không. Bạn ghép câu giúp {lan} nhé.', en: 'Are these T-shirts on sale today?' },
      speak:  { vi: 'Cô bán hàng hỏi {lan} trả tiền bằng cách nào. Bạn trả lời giúp {lan} nhé!', en: 'I will pay in cash.' },
      boss:   { vi: 'Foxie bước tới sạp quà, nói lớn giữa làn sương: "Giá phải theo ý mình!" Mình thử mặc cả với Foxie nhé.', en: 'My price, or no deal!' },
    },
    afterVi: 'Cây bẹo sạp quà sáng lên! Người mua kẻ bán lại vui vẻ trò chuyện.',
  },

  // ── int-u6 · Bến Sóng ───────────────────────────────────────────────────
  'at-restaurant': {
    unit: 'int-u6', landmark: 0, scene_id: 'bs_quan_dau_song',
    intro_vi: '{lan} mời một du khách ăn tối ở quán đầu sóng. Khách ăn chay và dị ứng đậu phộng. Mình gọi món cùng {lan} nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'A table for two, please.' },
    slots: {
      intro:  { vi: 'Menu, main course, dessert… Đây là những từ dùng ở nhà hàng. Mình xem thực đơn nhé.', en: 'Menu, main course, dessert.' },
      listen: { vi: 'Du khách đang dặn người phục vụ một điều quan trọng. Bạn nghe xem khách dị ứng với gì nhé.', en: "I'm allergic to peanuts." },
      read:   { vi: 'Thực đơn của quán có ghi chú từng món. Bạn đọc giúp {lan} tìm món chay không cay nhé.', en: 'The tofu rolls are not spicy.' },
      write:  { vi: '{lan} muốn gọi món thật lịch sự. Bạn ghép câu giúp {lan} nhé.', en: "I'd like the mushroom hotpot, please." },
      speak:  { vi: 'Bữa tối đã xong. Bạn giúp {lan} xin hoá đơn nhé!', en: 'Could we have the bill, please?' },
      boss:   { vi: 'Ngoài bãi, sóng vẫn vỗ đều trong sương mà không có lấy một tiếng hát. Mình ra bãi biển nhé.', en: 'Why is the beach so quiet?' },
    },
    afterVi: 'Quán đầu sóng sáng đèn! Bữa tối thật ngon miệng.',
  },
  'at-airport': {
    unit: 'int-u6', landmark: 1, scene_id: 'bs_nha_cho',
    intro_vi: '{minh} và ba sắp bay ra Hà Nội. Đây là lần đầu {minh} tự làm thủ tục. Mình đi cùng {minh} nhé?',
    dialogue: { speaker_id: 'minh', text_en: 'Could I have a window seat, please?' },
    slots: {
      intro:  { vi: 'Passport, boarding pass, luggage… Đây là những từ ở sân bay. Mình làm quen từng từ nhé.', en: 'Passport, boarding pass, luggage.' },
      listen: { vi: 'Loa sân bay đang thông báo về chuyến bay của {minh}. Bạn nghe xem chuyến bay có bị trễ không nhé.', en: 'It is delayed by twenty minutes.' },
      read:   { vi: 'Bảng giờ bay chạy chữ liên tục. Bạn đọc giúp {minh} xem phải ra cửa số mấy nhé.', en: 'Please go to gate twelve.' },
      write:  { vi: '{minh} muốn nhắn tin báo {lan} về chuyến bay. Bạn ghép câu giúp {minh} nhé.', en: 'We are flying to Hanoi.' },
      speak:  { vi: 'Nhân viên hỏi {minh} gửi mấy kiện hành lý. Bạn trả lời giúp {minh} nhé!', en: 'Just one suitcase, please.' },
      boss:   { vi: 'Máy bay cất cánh. Nhìn xuống, cả bãi biển vẫn chìm trong sương. Mình quay về Bến Sóng nhé.', en: 'I can see the fog below.' },
    },
    afterVi: 'Nhà chờ đón khách sáng lên! {minh} đã sẵn sàng lên máy bay.',
  },
  'daily-routine': {
    unit: 'int-u6', landmark: 2, scene_id: 'bs_hai_dang',
    intro_vi: 'Ngày nào Leafy cũng thắp ngọn hải đăng đúng giờ. Leafy muốn biết một ngày của bạn diễn ra thế nào. Mình kể nhé?',
    dialogue: { speaker_id: 'leafy', text_en: 'What is your daily routine like?' },
    slots: {
      intro:  { vi: 'Wake up, brush, get dressed… Đây là những việc mình làm mỗi ngày. Mình học tên từng việc nhé.', en: 'Wake up, brush, get dressed.' },
      listen: { vi: '{lan} kể về buổi sáng của mình. Bạn nghe xem chuông báo thức reo lúc mấy giờ nhé.', en: 'My alarm rings at six.' },
      read:   { vi: 'Cuốn sổ của Leafy ghi thói quen của các bạn nhỏ trên bến. Bạn đọc xem việc gì làm trước giờ học nhé.', en: 'I always eat breakfast before school.' },
      write:  { vi: 'Leafy muốn ghi thói quen buổi trưa của {minh} vào sổ. Bạn ghép câu giúp Leafy nhé.', en: '{minh.name_en} usually takes a short nap.' },
      speak:  { vi: 'Leafy hỏi buổi tối bạn thường làm gì. Bạn trả lời Leafy nhé!', en: 'I study English in the evening.' },
      boss:   { vi: 'Hải đăng vừa sáng, Leafy nghe tiếng sột soạt trên bãi cát đầy sương. Mình xuống bãi xem nhé.', en: 'Someone is writing on the sand.' },
    },
    afterVi: 'Ngọn hải đăng sáng đúng giờ! Từng chút một, ngày nào cũng đều đặn.',
  },
  food: {
    unit: 'int-u6', landmark: 3, scene_id: 'bs_bep_nha_chai',
    intro_vi: '{lan} nấu bữa trưa theo công thức của bà trong căn bếp nhà chài. Mình vào bếp phụ {lan} nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'Something smells wonderful!' },
    slots: {
      intro:  { vi: 'Rice, chicken, soup, fruit… Đây là tên các món ăn quen thuộc. Mình học từng món nhé.', en: 'Rice, chicken, soup, fruit.' },
      listen: { vi: '{minh} vừa nếm thử nồi canh. Bạn nghe xem {minh} khen thế nào nhé.', en: 'This soup tastes delicious!' },
      read:   { vi: 'Công thức của bà viết tay trên một tờ giấy cũ. Bạn đọc xem cần chuẩn bị những gì nhé.', en: 'We need some rice and vegetables.' },
      write:  { vi: '{lan} muốn mời {minh} uống nước. Bạn ghép câu giúp {lan} nhé.', en: 'Would you like some water?' },
      speak:  { vi: '{minh} hỏi hôm nay có món tráng miệng gì. Bạn trả lời giúp {lan} nhé!', en: 'Sweet mango and banana!' },
      boss:   { vi: 'Ăn xong, cả nhóm ra bãi cát. Trong sương, từng dòng chữ cứ hiện lên rồi biến mất. Mình đi theo dòng chữ nhé.', en: 'Who wrote these words?' },
    },
    afterVi: 'Bếp lửa nhà chài sáng lên! Bữa trưa theo công thức của bà thật đậm đà.',
  },
  travel: {
    unit: 'int-u6', landmark: 4, scene_id: 'bs_bai_cat',
    intro_vi: '{lan} muốn kể chuyến đi Đà Nẵng và Hội An bằng tiếng Anh trước cả lớp. Mình giúp {lan} chuẩn bị nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'We visited Da Nang and Hoi An!' },
    slots: {
      intro:  { vi: 'Hotel, ticket, map, souvenir… Đây là những từ khi đi du lịch. Mình xếp từng từ vào vali nhé.', en: 'Hotel, ticket, map, souvenir.' },
      listen: { vi: '{minh} hỏi {lan} về kỳ nghỉ hè vừa rồi. Bạn nghe xem {lan} đi bằng phương tiện gì nhé.', en: 'We traveled there by train.' },
      read:   { vi: 'Cuốn nhật ký chuyến đi của {lan} kể về từng ngày. Bạn đọc xem cả nhà nghỉ ở đâu nhé.', en: 'We stayed at a hotel near the beach.' },
      write:  { vi: '{lan} muốn kể về món quà lưu niệm đã mua. Bạn ghép câu giúp {lan} nhé.', en: 'I bought a lantern for my sister.' },
      speak:  { vi: 'Đến lượt {lan} kể trước lớp. Bạn giúp {lan} nói câu mở đầu nhé!', en: 'Last summer, we visited Hoi An.' },
      boss:   { vi: 'Trên bãi cát, Pingu viết một câu thật dài rồi vội xoá đi trong sương. Mình nhờ Pingu hát lên nhé.', en: 'Pingu, can you sing it?' },
    },
    afterVi: 'Bãi cát viết chữ sáng lên! {lan} đã kể trọn vẹn chuyến đi của mình.',
  },
  // ── int-u7 · Rẫy Mầm ────────────────────────────────────────────────────
  nature: {
    unit: 'int-u7', landmark: 0, scene_id: 'rm_vuon_hoa',
    intro_vi: 'Ở vườn hoa đầu rẫy, {lan} mở cuốn album thiên nhiên của chú. Ảnh nào cũng đẹp. Mình gọi tên cảnh vật nhé?',
    dialogue: { speaker_id: 'lan', text_en: "Look at my uncle's nature album!" },
    slots: {
      intro:  { vi: 'Mountain, river, forest, waterfall… Đây là tên các cảnh thiên nhiên. Mình lật từng trang album nhé.', en: 'Mountain, river, forest, waterfall.' },
      listen: { vi: '{lan} kể về tấm ảnh mình thích nhất. Bạn nghe xem trong ảnh có gì nhé.', en: 'There is a rainbow across the sky.' },
      read:   { vi: 'Dưới mỗi tấm ảnh, chú ghi một dòng chú thích. Bạn đọc xem nơi nào sâu hơn nhé.', en: 'The ocean is deeper than the river.' },
      write:  { vi: '{minh} muốn ghi lại nơi yên bình nhất trong album. Bạn ghép câu giúp {minh} nhé.', en: 'This valley is the most peaceful place.' },
      speak:  { vi: '{lan} hỏi bạn thích nơi nào nhất trong album. Bạn trả lời {lan} nhé!', en: 'I like the sunny island.' },
      boss:   { vi: 'Gần luống đất, một mầm măng nhỏ cứ co mình trong sương. Mình hỏi xem ai đang trốn nhé.', en: 'Who is hiding in the field?' },
    },
    afterVi: 'Vườn hoa đầu rẫy sáng lên! Album của chú đã rõ từng tấm ảnh.',
  },
  technology: {
    unit: 'int-u7', landmark: 1, scene_id: 'rm_choi_hoc',
    intro_vi: 'Điện thoại của cô Hoa chạy chậm quá. Ở chòi học tập trên rẫy, {minh} hướng dẫn cô cập nhật máy. Mình phụ {minh} nhé?',
    dialogue: { speaker_id: 'minh', text_en: 'First, connect to the Wi-Fi.' },
    slots: {
      intro:  { vi: 'Computer, password, download, upload… Đây là những từ về công nghệ. Mình tập dùng từng từ nhé.', en: 'Computer, password, download, upload.' },
      listen: { vi: 'Cô Hoa hỏi nên làm gì trước tiên. Bạn nghe xem {minh} khuyên cô thế nào nhé.', en: 'Please update your software.' },
      read:   { vi: 'Màn hình điện thoại vừa hiện một dòng thông báo. Bạn đọc xem máy đang báo gì nhé.', en: 'You need to charge the battery soon.' },
      write:  { vi: '{minh} muốn dặn cô Hoa một điều quan trọng về mật khẩu. Bạn ghép câu giúp {minh} nhé.', en: "Don't share your password with anyone." },
      speak:  { vi: 'Cô Hoa hỏi nên lưu ảnh ở đâu cho an toàn. Bạn trả lời giúp {minh} nhé!', en: 'Upload your photos to the cloud.' },
      boss:   { vi: 'Máy vừa cập nhật xong, Sprout lí nhí trong sương: "Mình nhỏ quá, chẳng giúp được ai…" Mình động viên Sprout nhé.', en: 'I am too small to help.' },
    },
    afterVi: 'Chòi học tập sáng lên! Điện thoại của cô Hoa đã chạy nhanh trở lại.',
  },
  shopping: {
    unit: 'int-u7', landmark: 2, scene_id: 'rm_cho_phien',
    intro_vi: 'Chợ phiên đầu làng đang giảm giá giày. {lan} cần một đôi cho năm học mới. Mình chọn giày cùng {lan} nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'May I try on these sneakers?' },
    slots: {
      intro:  { vi: 'Price, size, discount, receipt… Đây là những từ khi đi mua sắm. Mình nhớ kỹ trước khi mua nhé.', en: 'Price, size, discount, receipt.' },
      listen: { vi: 'Người bán hỏi {lan} một câu trước khi lấy giày. Bạn nghe xem người bán hỏi gì nhé.', en: 'What size do you wear?' },
      read:   { vi: 'Tấm bảng ở sạp ghi quy định đổi trả hàng. Bạn đọc xem muốn đổi trả phải giữ gì nhé.', en: 'Keep the receipt for a refund.' },
      write:  { vi: 'Đôi giày hơi chật, {lan} muốn đổi cỡ khác. Bạn ghép câu giúp {lan} nhé.', en: 'Can I exchange it for size thirty-eight?' },
      speak:  { vi: 'Người bán hỏi {lan} mang thử thấy thế nào. Bạn trả lời giúp {lan} nhé!', en: 'It feels too tight.' },
      boss:   { vi: 'Cuối chợ, một mầm măng nhỏ nép sau sạp hàng, chẳng dám cất lời. Mình lại hỏi chuyện nhé.', en: 'Are you shy, little one?' },
    },
    afterVi: 'Chợ phiên đầu làng sáng lên! {lan} đã chọn được đôi giày vừa chân.',
  },
  health: {
    unit: 'int-u7', landmark: 3, scene_id: 'rm_tram_xa',
    intro_vi: '{minh} bị sốt nhẹ và ho. Ở trạm xá làng, bác sĩ hỏi {minh} thấy thế nào. Mình kể cùng {minh} nhé?',
    dialogue: { speaker_id: 'minh', text_en: 'I have a fever and a cough.' },
    slots: {
      intro:  { vi: 'Fever, cough, headache, medicine… Đây là những từ về sức khoẻ. Mình học để biết nói khi bị ốm nhé.', en: 'Fever, cough, headache, medicine.' },
      listen: { vi: 'Bác sĩ dặn {minh} cách nghỉ ngơi. Bạn nghe xem {minh} nên nghỉ mấy ngày nhé.', en: 'You should rest for two days.' },
      read:   { vi: 'Bác sĩ đưa {minh} tờ đơn thuốc. Bạn đọc xem phải uống thuốc lúc nào nhé.', en: 'Take this medicine after breakfast.' },
      write:  { vi: '{minh} muốn ghi lời khuyên giữ sức khoẻ vào sổ. Bạn ghép câu giúp {minh} nhé.', en: 'Everyone should get a regular check-up.' },
      speak:  { vi: 'Bác sĩ hỏi {minh} có dị ứng thuốc không. Bạn trả lời giúp {minh} nhé!', en: 'No allergies, doctor.' },
      boss:   { vi: '{minh} khoẻ dần từng chút một. Còn ngoài rẫy, Sprout vẫn co mình trong sương. Mình ra rẫy nhé.', en: 'Little steps make us stronger.' },
    },
    afterVi: 'Trạm xá làng sáng lên! {minh} khoẻ lại từng ngày.',
  },
  // ── int-u8 · Rừng Tràm ──────────────────────────────────────────────────
  tenses: {
    unit: 'int-u8', landmark: 0, scene_id: 'rt_leu_trai',
    intro_vi: 'Lớp cắm trại ở Rừng Tràm để chuẩn bị bài thuyết trình. Mình cùng {lan} và {minh} xem nhóm đã làm đến đâu nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'Have you finished our poster yet?' },
    slots: {
      intro:  { vi: 'Yesterday, tomorrow, already, yet… Đây là những từ chỉ thời gian. Mình học cách dùng nhé.', en: 'Yesterday, tomorrow, already, just, yet.' },
      listen: { vi: '{minh} báo cáo việc mình vừa làm xong. Bạn nghe xem {minh} đã kiểm tra gì nhé.', en: 'I have just checked every caption.' },
      read:   { vi: 'Bản kế hoạch dán trên lều ghi ngày bắt đầu dự án. Bạn đọc xem nhóm bắt đầu từ bao giờ nhé.', en: 'We started this project two weeks ago.' },
      write:  { vi: '{lan} muốn hứa với cả nhóm một việc cho ngày mai. Bạn ghép câu giúp {lan} nhé.', en: 'I will bring the extra slides tomorrow.' },
      speak:  { vi: '{minh} hỏi {lan} đã từng nói trước cả trường chưa. Bạn trả lời giúp {lan} nhé!', en: 'No, I am still a little nervous.' },
      boss:   { vi: 'Đêm xuống, rừng tràm chìm trong sương, không một tiếng chim, không một tiếng gió. Mình soi đèn đi vào nhé.', en: 'Why is the forest so quiet?' },
    },
    afterVi: 'Lều trại sáng lên! Bài thuyết trình của nhóm đã sẵn sàng.',
  },
  comparisons: {
    unit: 'int-u8', landmark: 1, scene_id: 'rt_thap_canh',
    intro_vi: 'Trên tháp canh lửa, nhóm cần chọn một máy tính bảng để xem bản đồ rừng. Mình so sánh hai máy cùng {minh} nhé?',
    dialogue: { speaker_id: 'minh', text_en: 'Model B runs faster than Model A.' },
    slots: {
      intro:  { vi: 'Bigger, lighter, better, the best… Đây là cách so sánh. Mình học từng mức so sánh nhé.', en: 'Bigger, lighter, better, the best.' },
      listen: { vi: '{lan} đọc thông số của hai máy. Bạn nghe xem máy nào nhẹ hơn nhé.', en: 'Model A is thinner and lighter.' },
      read:   { vi: 'Bảng so sánh dán trên tháp ghi thời lượng pin của hai máy. Bạn đọc xem máy nào pin tốt hơn nhé.', en: 'Model B has a better battery.' },
      write:  { vi: '{minh} muốn ghi lại lựa chọn cuối cùng của nhóm. Bạn ghép câu giúp {minh} nhé.', en: 'It is the most reliable choice.' },
      speak:  { vi: '{lan} hỏi bạn chọn máy nào. Bạn trả lời và so sánh hai máy nhé!', en: 'Model B is better than Model A.' },
      boss:   { vi: 'Từ tháp canh nhìn xuống, Leo đang đứng chắn lối vào sâu trong sương. Mình hỏi Leo trong rừng có gì nhé.', en: 'Leo, what is in the forest?' },
    },
    afterVi: 'Tháp canh lửa sáng lên! Nhóm đã chọn được chiếc máy phù hợp.',
  },
  'communication-skills': {
    unit: 'int-u8', landmark: 2, scene_id: 'rt_buc_da',
    intro_vi: '{lan} tập phỏng vấn ở bục đá giữa rừng, {minh} đóng vai người hỏi. Mình giúp hai bạn tập nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'Could you clarify one thing?' },
    slots: {
      intro:  { vi: 'Presentation, interview, clarify, confirm… Đây là những từ khi giao tiếp. Mình tập dùng trong buổi phỏng vấn nhé.', en: 'Presentation, interview, clarify, confirm.' },
      listen: { vi: '{minh} nhắc {lan} một việc cần làm trước buổi phỏng vấn. Bạn nghe xem đó là việc gì nhé.', en: 'Let us confirm the deadline first.' },
      read:   { vi: '{lan} nhận được tin nhắn hỏi về chương trình buổi tập. Bạn đọc xem người gửi hỏi gì nhé.', en: "Could you tell me today's agenda?" },
      write:  { vi: '{lan} cần từ chối khéo một lời mời vào thứ Bảy. Bạn ghép câu giúp {lan} nhé.', en: "I'm afraid I'll have to decline." },
      speak:  { vi: 'Đến lượt bạn hỏi. Bạn nhờ {lan} nói rõ hơn một ý nhé!', en: 'Could you clarify that, please?' },
      boss:   { vi: '{minh} hỏi Leo vì sao rừng im. Leo quay mặt đi, lùi vào sương. Mình hỏi lại Leo nhé.', en: 'Leo, do you know why?' },
    },
    afterVi: 'Bục đá giữa rừng sáng lên! {lan} đã sẵn sàng cho buổi phỏng vấn.',
  },

  // ── int-u9 · Đồi Đèn Lồng ───────────────────────────────────────────────
  environment: {
    unit: 'int-u9', landmark: 0, scene_id: 'ddl_bai_co',
    intro_vi: 'Trước đêm hội, lớp dọn sạch bãi cỏ chân đồi cho Ngày Xanh. Mình cùng {lan} lên kế hoạch nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'What ideas do you have?' },
    slots: {
      intro:  { vi: 'Pollution, recycle, solar, habitat… Đây là những từ về môi trường. Mình làm quen trước khi lên kế hoạch nhé.', en: 'Pollution, recycle, solar, habitat.' },
      listen: { vi: '{minh} nêu ý tưởng đầu tiên cho Ngày Xanh. Bạn nghe xem đó là ý tưởng gì nhé.', en: 'Single-use plastic should be replaced.' },
      read:   { vi: 'Tấm áp phích về rừng dán ở chân đồi. Bạn đọc xem nạn phá rừng gây hại gì nhé.', en: 'Deforestation harms endangered wildlife.' },
      write:  { vi: '{lan} muốn viết lời nhắc dán lên thùng rác tái chế. Bạn ghép câu giúp {lan} nhé.', en: 'Plastic bottles are recycled here.' },
      speak:  { vi: '{minh} hỏi bạn có thể làm gì để bớt rác. Bạn trả lời {minh} nhé!', en: 'I carry a reusable bottle.' },
      boss:   { vi: 'Bãi cỏ đã sạch, nhưng trên đỉnh đồi phủ sương, đèn lồng vẫn chưa ai thắp. Mình lên đồi xem nhé.', en: 'Who turned off the lanterns?' },
    },
    afterVi: 'Bãi cỏ chân đồi sáng lên! Ngày Xanh của lớp thật ý nghĩa.',
  },
  media: {
    unit: 'int-u9', landmark: 1, scene_id: 'ddl_bang_tin',
    intro_vi: 'Một tin đồn lan khắp đồi: Shadow cố tình thả sương hại cù lao. Mình cùng {minh} và {lan} kiểm chứng nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'Wait, do not share it yet!' },
    slots: {
      intro:  { vi: 'News, headline, comment, fake news… Đây là những từ về tin tức. Mình học để đọc tin cho đúng nhé.', en: 'News, headline, comment, fake news.' },
      listen: { vi: '{lan} nhắc lại lời cô Hoa dặn về tin giả. Bạn nghe xem tin giả có đặc điểm gì nhé.', en: 'Fake news spreads very quickly.' },
      read:   { vi: 'Bài đăng về tin đồn đang dán trên bảng tin đầu đồi. Bạn đọc xem bài có ghi tên người viết không nhé.', en: 'There is no real reporter listed.' },
      write:  { vi: '{minh} muốn viết lời nhắc cả lớp trước khi chia sẻ tin. Bạn ghép câu giúp {minh} nhé.', en: 'Check the facts before you share.' },
      speak:  { vi: 'Một em nhỏ định chia sẻ tin đồn ngay. Bạn khuyên em ấy một câu nhé!', en: 'Wait, check it first, please.' },
      boss:   { vi: 'Tin đồn đã lắng, nhưng trên đỉnh đồi, Pumpkin vẫn ngồi im trong bóng tối. Mình gọi Pumpkin nhé.', en: 'Pumpkin, are you there?' },
    },
    afterVi: 'Bảng tin đầu đồi sáng lên! Cả cù lao đã biết kiểm chứng trước khi tin.',
  },
  culture: {
    unit: 'int-u9', landmark: 2, scene_id: 'ddl_duong_den_long',
    intro_vi: 'Đêm hội đã đến. {lan} kể về Tết, rồi muốn mời Pumpkin kể lễ hội quê nhà. Mình mở lời cùng {lan} nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'My favorite festival is Tet.' },
    slots: {
      intro:  { vi: 'Festival, tradition, costume, heritage… Đây là những từ về văn hoá. Mình học để kể về lễ hội nhé.', en: 'Festival, tradition, costume, heritage.' },
      listen: { vi: '{lan} kể về ngày Tết của gia đình mình. Bạn nghe xem mọi người làm gì nhé.', en: 'Families honor their ancestors.' },
      read:   { vi: 'Tấm bảng giới thiệu phố cổ Hội An đặt bên đường đèn lồng. Bạn đọc xem Hội An nổi tiếng vì điều gì nhé.', en: 'Hoi An is a famous heritage town.' },
      write:  { vi: '{lan} muốn viết vài dòng về nghề làm đèn lồng. Bạn ghép câu giúp {lan} nhé.', en: 'People used to make lanterns by hand.' },
      speak:  { vi: 'Pumpkin hỏi bạn thích lễ hội nào nhất. Bạn kể cho Pumpkin nghe nhé!', en: 'I love the Mid-Autumn Festival.' },
      boss:   { vi: 'Đèn lồng đã sáng khắp con đường, chỉ còn chiếc đèn của Pumpkin tắt lịm trong sương. Mình mời Pumpkin kể chuyện nhé.', en: 'Will you tell us your story?' },
    },
    afterVi: 'Con đường đèn lồng sáng rực! Lễ hội nào cũng đáng được kể.',
  },

  // ── int-u10 · Chợ Nổi (tập kết mùa) ─────────────────────────────────────
  business: {
    unit: 'int-u10', landmark: 0, scene_id: 'cn_van_phong_hoi',
    intro_vi: '{minh} xin làm hướng dẫn viên nhí cho hội chợ, và ban tổ chức hẹn phỏng vấn. Mình giúp {minh} chuẩn bị nhé?',
    dialogue: { speaker_id: 'minh', text_en: 'Could you review my resume?' },
    slots: {
      intro:  { vi: 'Interview, resume, teamwork, experience… Đây là những từ về công việc. Mình học trước buổi phỏng vấn nhé.', en: 'Interview, resume, teamwork, experience.' },
      listen: { vi: 'Chị Linh kể về lần đầu chị đi phỏng vấn. Bạn nghe xem chị đã chuẩn bị gì nhé.', en: 'I spent all week updating my resume.' },
      read:   { vi: 'Tờ thông báo tuyển hướng dẫn viên dán ở văn phòng hội chợ. Bạn đọc xem phải nộp đơn khi nào nhé.', en: 'Please apply before the deadline.' },
      write:  { vi: '{minh} muốn viết một câu về điểm mạnh của mình. Bạn ghép câu giúp {minh} nhé.', en: 'I enjoy working with my team.' },
      speak:  { vi: 'Ban tổ chức hỏi vì sao {minh} muốn làm hướng dẫn viên. Bạn trả lời giúp {minh} nhé!', en: 'I want to help our visitors.' },
      boss:   { vi: '{minh} vừa nhận thẻ hướng dẫn viên thì làn sương cuối cùng kéo về khắp chợ. Mình cùng {minh} ra chợ nhé.', en: 'The last fog is coming.' },
    },
    afterVi: 'Văn phòng hội chợ sáng lên! {minh} đã nhận thẻ hướng dẫn viên nhí.',
  },
  science: {
    unit: 'int-u10', landmark: 1, scene_id: 'cn_gian_khoa_hoc',
    intro_vi: 'Lớp mở gian hàng khoa học ngay giữa chợ. Du khách ghé xem rất đông. Mình giới thiệu thí nghiệm cùng {lan} nhé?',
    dialogue: { speaker_id: 'lan', text_en: 'Welcome to our science fair booth!' },
    slots: {
      intro:  { vi: 'Experiment, robot, microscope, data… Đây là những từ về khoa học. Mình làm quen trước khi giới thiệu nhé.', en: 'Experiment, robot, microscope, data.' },
      listen: { vi: '{lan} giới thiệu thí nghiệm của nhóm với du khách. Bạn nghe xem nhóm đã thử trong bao lâu nhé.', en: 'We have been testing it for three weeks.' },
      read:   { vi: 'Bảng số liệu dán ở gian hàng ghi từng bước thí nghiệm. Bạn đọc xem bước đầu tiên là gì nhé.', en: 'First, we wrote a hypothesis.' },
      write:  { vi: '{minh} muốn giới thiệu chú rô-bốt của nhóm. Bạn ghép câu giúp {minh} nhé.', en: 'Our robot runs on clean electricity.' },
      speak:  { vi: '{lan} hỏi nếu là nhà khoa học thì bạn sẽ làm gì. Bạn trả lời {lan} nhé!', en: 'I would study distant planets.' },
      boss:   { vi: 'Giữa chợ, Paddy chỉ đứng nhìn du khách trong sương, chẳng dám chào ai. Mình khuyến khích Paddy nhé.', en: 'Paddy, say hello!' },
    },
    afterVi: 'Gian hàng khoa học sáng lên! Du khách ai cũng muốn ghé thăm.',
  },
  education: {
    unit: 'int-u10', landmark: 2, scene_id: 'cn_ben_don_khach',
    intro_vi: 'Đêm kết mùa, {minh} dẫn du khách đi khắp Chợ Nổi bằng tiếng Anh. Mình đi cùng {minh} đến chặng cuối nhé?',
    dialogue: { speaker_id: 'minh', text_en: 'Welcome to the floating market!' },
    slots: {
      intro:  { vi: 'University, scholarship, lecture, major… Đây là những từ về học tập. Mình học để kể về ước mơ nhé.', en: 'University, scholarship, lecture, major.' },
      listen: { vi: '{lan} kể cho du khách nghe ngành học mình mơ ước. Bạn nghe xem đó là ngành gì nhé.', en: 'I love environmental science!' },
      read:   { vi: 'Tờ giới thiệu học bổng nằm trên quầy đón khách. Bạn đọc xem người viết ước điều gì nhé.', en: 'I wish I had a scholarship.' },
      write:  { vi: '{minh} muốn ghi vào nhật ký một điều mình đã dám làm. Bạn ghép câu giúp {minh} nhé.', en: 'I joined the debate club.' },
      speak:  { vi: 'Một du khách hỏi {minh} đang mong điều gì. Bạn trả lời giúp {minh} nhé!', en: 'I wish I spoke English more fluently.' },
      boss:   { vi: 'Chặng cuối rồi! Paddy đứng ở bến đón khách, sương phủ kín xung quanh. Mình cùng chào Paddy nhé.', en: 'This is the last fog!' },
    },
    afterVi: 'Bến đón khách sáng rực! Mùa 2 khép lại trong tiếng hú vang khắp cù lao.',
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

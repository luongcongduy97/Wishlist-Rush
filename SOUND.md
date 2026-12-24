# Âm thanh của Wishlist Rush

Toàn bộ âm thanh được tính bằng code, không có file ghi âm và không dùng AI tạo giọng hay nhạc.

## Vì sao không còn là ASMR

Bản đầu làm theo kiểu ASMR: thì thầm đọc thư, giấy xào xạc, tiếng nhai, tiếng cọ xát sát tai. Nghe khi chơi thật thì **khó chịu**, nên bây giờ:

- **Bỏ hẳn:** thì thầm đọc thư, tiếng nhai bánh, tiếng thở dài, tiếng miệng tí tách trong giọng nói, giấy khi mở thư.
- **Chỉ còn rất nhỏ:** giấy gói, ruy băng, bút chì, vải cọ xát, bếp lửa, gió, lá cây và tiếng lầm rầm khi nhân vật nói.
- **Thay vào đó:** tiếng gõ mềm, nốt nhạc và chuông báo cho người chơi biết chuyện gì vừa xảy ra.

Ba chỗ để chỉnh tiếp:

| Muốn | Sửa |
|---|---|
| Bớt hoặc bỏ tiếng xào xạc, cọ xát đi kèm tiếng gõ | `RUSTLE` trong `src/foley.js` (0 là bỏ hẳn) |
| Bớt tiếng nhân vật nói | `MURMUR` trong `src/audio.js` (số càng âm càng nhỏ) |
| Chỉnh to nhỏ một tiếng cụ thể | số thứ hai của tiếng đó trong `SOUNDS`, `src/foley.js` |

## Những điều vẫn giữ từ nghiên cứu

| Nghiên cứu nói | Game làm |
|---|---|
| Năng lượng quanh 5 kHz làm tiếng nghe chói ([Terashima và cộng sự, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11444235/)) | Bàn trộn khoét 4 dB ở 5 kHz, và `tests/sound.mjs` báo lỗi nếu có tiếng nào chói ở 3,5–7 kHz |
| Tai nhận ra vật liệu nhờ tốc độ tắt dần của âm ([McAdams và cộng sự, 2010](https://mcgill.ca/mpcl/files/mpcl/smc_2010_jasa.pdf)) | `strike()`: mỗi vật liệu có bộ hài âm và thời gian tắt riêng |
| Giấy nhàu là chuỗi xung có năng lượng theo luật lũy thừa ([Houle và Sethna, 1995](https://arxiv.org/abs/cond-mat/9512055)) | `crinkle()`: ít nếp to, rất nhiều nếp nhỏ, nay chỉ còn làm nền |
| Ứng dụng di động nên khoảng -18 LUFS ±2, đỉnh dưới -1 dB (khuyến nghị của Sony, [Audiokinetic](https://audiokinetic.com/en/blog/loudness-and-frequency-response-on-popular-smart-phones) đo gần như vậy) | Lúc chơi khoảng -21 LUFS, đỉnh -1,7 dB: nhỏ hơn khuyến nghị một chút, vì đã bớt tiếng nền |

## Nghe thấy gì

- **Đồ chơi:** mỗi món có chất liệu riêng khi nhấc lên, đặt xuống bàn gỗ sồi và khi văng sai rồi nảy: bông, vải, nhựa, vịt cao su, gỗ, thiếc, gốm, cá ướt, giác hút, lò xo, lông vũ, vương miện xoay nhanh dần rồi nằm yên...
- **Thư:** hai tiếng gõ mềm khi thư đặt xuống bàn. Không ai đọc thư thành tiếng nữa; riêng thư của chó và mèo có một tiếng sủa hoặc một tiếng meo.
- **Đánh dấu danh sách:** hai chấm bút chì rất khẽ.
- **Gói quà:** hộp đặt xuống bàn, hai tiếng vỗ mềm cho ruy băng, thắt nơ có chuông. Giấy chỉ còn thoáng qua.
- **Gửi:** ống khí nén hút lên, miệng ống đồng nuốt gói quà, ảnh được treo lên tường.
- **Sai:** hai tiếng gỗ trầm, rồi một tiếng cắn bánh quy nhỏ.
- **Chuyển động thật:** bước ủng của Santa, dép của bà Ruth, chuông mũ elf, hộp quà nhảy, băng chuyền đều phát ra tiếng đúng lúc và đúng phía.
- **Không khí:** gió tuyết ngoài kính và bếp lửa lách tách, đều rất khẽ. Sáng tháng Sáu thì bếp im, chỉ còn lá cây và chim. Sự im lặng này là một phần của cú lật truyện.
- **Đồng hồ:** mỗi màn mở bằng một câu khác của Westminster Quarters.
- **Phản hồi đúng:** nốt kalimba luôn lấy từ hợp âm nhạc đang chơi, nên làm đúng thì nghe thuận tai.

## Giọng nói

Không ai nói từ nào có thật. `src/voice.js` mô phỏng thanh quản và khoang miệng, rồi lấy từ câu thoại **nhịp, chỗ ngắt, dấu hỏi, dấu than và tiếng thở dài**, còn nguyên âm và phụ âm thì xáo trộn. Giọng gần như không có hơi thở để không giống thì thầm, và nhỏ hơn nhạc. Trẻ càng nhỏ giọng càng cao, bà Ruth hơi run, Santa trầm. Chó gâu theo số chữ "woof" trong thư, mèo kêu một tiếng rồi gừ gừ.

## Chạy thế nào

`foley.js` và `voice.js` chỉ là phép tính, chạy trong một worker (`worker.js`, `baker.js`) nên game không bị khựng. Hơn 200 âm được làm xong trong lúc màn hình tải (khoảng 1,5 giây tính toán, 43 MB bộ nhớ). Trình duyệt nào chặn worker thì âm được làm xen giữa các khung hình. `audio.js` là bàn trộn: `CUES` ghi mỗi khoảnh khắc gồm những tiếng gì.

Sửa hoặc thêm một tiếng: thêm dòng trong `SOUNDS` (số phiên bản, độ to LUFS, số giây, cách làm), rồi gọi nó trong `CUES`.

```bash
node tests/sound.mjs                      # kiểm tra từng tiếng và từng câu thoại, 6 giây
node tools/listen.mjs out.wav 25          # bot chơi, ghi lại âm thanh ra file và đo độ to
node tools/listen.mjs june.wav 25 '{"from":11,"ahead":"santa-june"}'   # tua tới tháng Sáu
```

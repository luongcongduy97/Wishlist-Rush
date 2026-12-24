# Âm thanh của Wishlist Rush

Toàn bộ âm thanh được tính bằng code, không có file ghi âm và không dùng AI tạo giọng hay nhạc. Nghe hay nhất bằng tai nghe.

## Học được gì về ASMR

| Nghiên cứu nói | Game làm |
|---|---|
| Cảm giác "râm ran" tăng khi năng lượng quanh 5 kHz **giảm** ([Terashima và cộng sự, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11444235/)) | Bàn trộn khoét 4 dB ở 5 kHz, và `tests/sound.mjs` báo lỗi nếu có tiếng nào chói ở 3,5–7 kHz |
| Âm trầm, ấm, tối dễ gây ASMR hơn ([Koumura và cộng sự](https://www.biorxiv.org/content/10.1101/2019.12.28.889907.full.pdf), đọc qua phần trích dẫn của bài trên) | Va chạm mềm, có "thân" 80–200 Hz, ít hài âm cao |
| Dải rất cao nên **biến động** nhiều chứ không đều đều (bài 2024) | Giấy, bút chì, lửa là hàng trăm hạt nhỏ rời nhau, không phải một lớp xì |
| Âm trầm, phức tạp, nhịp chậm, nhiều chi tiết hiệu quả; nhạc nền làm nhiều người mất cảm giác ([Barratt và cộng sự, 2017](https://peerj.com/articles/3846)) | Nhạc đổi sang hộp nhạc và piano nỉ, tự lùi lại khi có người nói hoặc có tiếng nhỏ cần nghe |
| Giấy nhàu là chuỗi xung có năng lượng theo luật lũy thừa ([Houle và Sethna, 1995](https://arxiv.org/abs/cond-mat/9512055)) | `crinkle()`: ít nếp to, rất nhiều nếp nhỏ, đến theo từng đợt |
| Tai nhận ra vật liệu nhờ tốc độ tắt dần của âm ([McAdams và cộng sự, 2010](https://mcgill.ca/mpcl/files/mpcl/smc_2010_jasa.pdf)) | `strike()`: mỗi vật liệu có bộ hài âm và thời gian tắt riêng |
| Ứng dụng di động nên khoảng -18 LUFS ±2, đỉnh dưới -1 dB (khuyến nghị của Sony, [Audiokinetic](https://audiokinetic.com/en/blog/loudness-and-frequency-response-on-popular-smart-phones) đo gần như vậy) | Lúc chơi khoảng -19 LUFS, đỉnh -1,6 dB. Cảnh kết cố ý nhỏ hơn 3 dB |

## Nghe thấy gì

- **Đồ chơi:** mỗi món có chất liệu riêng khi nhấc lên, đặt xuống bàn gỗ sồi và khi văng sai rồi nảy: bông, vải, nhựa, vịt cao su, gỗ, thiếc, gốm, cá ướt, giác hút, lò xo, lông vũ, vương miện xoay nhanh dần rồi nằm yên...
- **Thư:** rút khỏi phong bì, mở hai nếp gấp, vuốt phẳng. Sau đó có người thì thầm đọc thư, không rõ lời, đi từ tai trái sang. Màn 2 thì Santa đọc, vì ông nói tranh rơi mất rồi.
- **Đánh dấu danh sách:** hai nét bút chì.
- **Gói quà:** giấy chạy vòng quanh hai tai và miết nếp, ruy băng lụa, thắt nơ có chuông.
- **Gửi:** ống khí nén hút lên, miệng ống đồng nuốt gói quà, ảnh được treo lên tường.
- **Sai:** hai tiếng gỗ trầm, rồi ai đó cắn và nhai bánh quy.
- **Chuyển động thật:** bước ủng của Santa, dép của bà Ruth, chuông mũ elf, hộp quà nhảy, băng chuyền đều phát ra tiếng đúng lúc và đúng phía.
- **Không khí:** gió tuyết ngoài kính và bếp lửa lách tách. Sáng tháng Sáu thì bếp im, chỉ còn lá cây và chim. Sự im lặng này là một phần của cú lật truyện.
- **Đồng hồ:** mỗi màn mở bằng một câu khác của Westminster Quarters.
- **Phản hồi đúng:** nốt kalimba luôn lấy từ hợp âm nhạc đang chơi, nên làm đúng thì nghe thuận tai.

## Giọng nói

Không ai nói từ nào có thật. `src/voice.js` mô phỏng thanh quản và khoang miệng, rồi lấy từ câu thoại **nhịp, chỗ ngắt, dấu hỏi, dấu than và tiếng thở dài**, còn nguyên âm và phụ âm thì xáo trộn. Trẻ càng nhỏ giọng càng cao, bà Ruth hơi run, Santa trầm và nhiều hơi. Chó gâu theo số chữ "woof" trong thư, mèo kêu một tiếng rồi gừ gừ.

## Chạy thế nào

`foley.js` và `voice.js` chỉ là phép tính, chạy trong một worker (`worker.js`, `baker.js`) nên game không bị khựng. Hơn 200 âm được làm xong trong lúc màn hình tải (khoảng 1,5 giây tính toán, 43 MB bộ nhớ). Trình duyệt nào chặn worker thì âm được làm xen giữa các khung hình. `audio.js` là bàn trộn: `CUES` ghi mỗi khoảnh khắc gồm những tiếng gì.

Sửa hoặc thêm một tiếng: thêm dòng trong `SOUNDS` (số phiên bản, độ to LUFS, số giây, cách làm), rồi gọi nó trong `CUES`.

```bash
node tests/sound.mjs                      # kiểm tra từng tiếng và từng câu thoại, 6 giây
node tools/listen.mjs out.wav 25          # bot chơi, ghi lại âm thanh ra file và đo độ to
node tools/listen.mjs june.wav 25 '{"from":11,"ahead":"santa-june"}'   # tua tới tháng Sáu
```

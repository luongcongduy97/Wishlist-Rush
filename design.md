# Wishlist Rush: tài liệu thiết kế

Game lắp đồ chơi đêm Giáng Sinh, chơi trên trình duyệt, chữ tiếng Anh, khoảng 5 phút. Bạn là elf trực ca cuối: đọc thư, nhặt đúng bộ phận trên băng chuyền, gói lại rồi gửi đi.

**Lưu ý: tài liệu này lộ toàn bộ cốt truyện.**

> Gộp từ `STORY.md` và `SOUND.md`. Phần lối chơi và hình ảnh viết từ code. Các đường dẫn `src/`, `tests/`, `tools/` trong tài liệu trỏ tới mã nguồn ở commit `335577a`, xem mục 5.1.

## 1. Cốt truyện: "Đêm Giáng Sinh tháng Sáu"

> Phần này lộ toàn bộ twist. Kịch bản đã có trong game. Lời thoại trong game giữ tiếng Anh, phần giải thích viết bằng tiếng Việt.

**Một câu:** Bạn tưởng mình là elf đang giải điều ước của lũ trẻ. Thật ra bạn đang học cách hiểu một người đang mất dần chữ nghĩa: ông ngoại của bạn.

### 1.1. Từ cốt truyện ban đầu

Bản đầu: 12 lá thư qua 3 hồi (8 PM có hình, 10 PM chỉ có chữ, 11:45 PM là câu đố), rồi nửa đêm Santa gửi lá thư thứ 13 và muốn *được ai đó hỏi mình muốn gì*. Cái kết hay, nhưng đến đột ngột: trước đó gần như không có gì dẫn tới nó.

Bản đầu đã có sẵn nhiều hạt giống chưa được dùng: thư của Ruth về "Harold thôi không làm Harold nữa", câu "He is always late", lời mở đầu "Dear elf", bà Claus và Ruth dùng chung một giọng tổng hợp, cỗ xe trượt tuyết bay qua cửa sổ lặp lại đều đặn. Kịch bản này nối chúng thành một câu chuyện, giữ nguyên gần hết thư và câu đùa.

### 1.2. Sự thật phía sau

| Người chơi thấy | Thật ra là |
|---|---|
| Santa, 1.756 tuổi | **Harold**, 86 tuổi, 41 năm làm ở bưu điện làng (1964–2005) và trả lời mọi lá thư gửi Santa. Ông mắc Alzheimer. Phần "làm Santa" là phần cuối cùng còn lại của ông. |
| Bà Claus | **Ruth**, 84 tuổi, vợ ông. |
| Elf | **Lily**, 26 tuổi, cháu ngoại. Hồi nhỏ phụ ông chia thư, ông gọi là "my little elf". Ba năm nay chưa về. |
| Xưởng đồ chơi | Nhà kho sau vườn. Ruth dựng từ đồ bỏ đi của bưu điện: băng chuyền chia thư, máng gửi bưu phẩm. |
| Cảnh tuyết ngoài cửa sổ | Phông vẽ. Xe trượt tuyết là hình cắt treo trên dây phơi. |
| Đêm Giáng Sinh | **Ngày 14 tháng 6.** Từ tháng Ba, tối nào với ông cũng là đêm Giáng Sinh. |
| 12 lá thư | Thư cũ trong hộp thiếc của ông (trừ một lá). |

**Vì sao có đêm nay:** tối đến ông bồn chồn, không chịu ngủ khi "thư chưa trả lời xong". Ruth không còn hiểu nổi ông đang nói gì. Bà gọi cho Lily: "Ông cứ hỏi con elf của ông đâu."

**Chủ đề:** Ông từng dạy Lily rằng trẻ con không bao giờ viết đúng điều chúng muốn, nên phải đọc cho kỹ. Đó chính là kỹ năng của cả game. Cuối cùng cô dùng nó để đọc ông.

**Cú lật lớn nhất nằm trong luật chơi:** độ khó tăng dần không phải vì đêm muộn. Đó là bệnh. Đầu tối ông còn đưa được hình, sau chỉ còn đọc chữ, khuya thì mất danh từ và phải tả vòng: "thứ làm bữa sáng", "cái cây có gai". Người chơi càng giỏi giải đố nghĩa là càng giỏi hiểu ông.

### 1.3. Kịch bản

#### Mở màn

Trước lá thư đầu, bà Claus nói:

> **Mrs. Claus:** "He's been asking for you all evening."
> *(Ông ấy hỏi bạn suốt cả tối.)*

Người chơi nghĩ: sếp đang giục. Thật ra: ông đã hỏi cháu mình nhiều tháng nay.

Mỗi lá thư có một **dấu bưu điện** nhỏ: ngày, tháng bằng số La Mã, năm. Thư cũ đều là *XII*. Không ai giải thích.

#### Hồi 1 — 8 PM: vui, hơi lạ

| Thư | Lớp ẩn | Thoại chèn sau khi gửi quà |
|---|---|---|
| **Lily, 5** — gấu có bánh xe, "He is always late" (dấu 2005) | Thư của chính người chơi. "He" là ông: năm đó ông đi phát quà, sáu giờ sáng mới về. Cô bé muốn lắp bánh xe cho ông. | **Santa:** "That one stays on top." *(Lá đó luôn nằm trên cùng.)* |
| **Omar, 6** — khủng long đội vương miện, "không nghe lệnh ai" (dấu 1998) | Omar giờ là dược sĩ, mang thuốc đến cho ông. | **Santa:** "Good lad. Brings me sweets now. Nasty ones." *(Giờ nó mang kẹo cho ta. Kẹo dở tệ.)* |
| **Mia, 7** — ngựa lò xo, "Mẹ bảo không được có ngựa" (dấu 1975) | Mia là mẹ của Lily. "Mẹ" trong thư chính là Ruth. | **Mrs. Claus:** "And I meant it." *(Và mẹ nói thật đấy.)* |
| **Theo, 6** — vịt Kevin (dấu 1991) | Năm đó bố Theo mất việc. Ông đọc ra điều đó từ con vịt đội mũ đi phỏng vấn. | **Santa:** "His dad got that job, you know." *(Bố nó được nhận đấy.)* |

Đến đây người chơi chỉ thấy Santa biết quá nhiều chuyện *sau này* của bọn trẻ.

#### Hồi 2 — 10 PM: vết nứt

Mở hồi, ngay dưới banner "No more pictures":

> **Santa:** "The pictures fell off. I'll read them to you."
> "Nobody writes what they really want."
> *(Hình rơi mất rồi. Để ta đọc cho. Chẳng ai viết ra điều mình thật sự muốn đâu.)*

| Thư | Lớp ẩn | Thoại chèn |
|---|---|---|
| **Ines, 8** — khoai tây có cánh | Cô bé muốn bay khỏi ngôi nhà hay cãi nhau. | **Santa:** "She flies planes now." |
| **Noah, 5** — xương rồng đeo kính, có bánh xe | Cậu bé sợ bị ôm. Gài trước cho cái kết "cái ôm". | **Santa:** "Some folk want a hug and can't hold still for it." *(Có người muốn được ôm mà không đứng yên nổi.)* |
| **Ruth, 84** — robot có ria, áo choàng | **Lá duy nhất viết trong năm nay.** Ruth lén bỏ vào chồng thư. Dấu bưu điện ghi *9 · VI · 2026* (tháng Sáu). | Xem cảnh dưới. |
| **Pip, 4** — cá trên tên lửa, "bồn tắm có sếp mới" | Dạo này ông cũng ghét tắm. | **Mrs. Claus:** "Speaking of baths…" **Santa:** "No." |

**Cảnh giữa game (khoảnh khắc quan trọng nhất trước twist).** Sau thư Ruth, nhạc nhỏ hẳn đi. Cảnh này vẫn diễn ra kể cả khi người chơi gửi quà trễ:

> **Santa:** "Poor woman. I hope somebody finds her Harold."
> *(Tội bà ấy. Mong có ai tìm được ông Harold cho bà.)*
>
> **Mrs. Claus:** "…So do I."
> *(…Tôi cũng mong thế.)*

Lần chơi đầu: bà Claus đồng cảm. Sau twist: ông vừa thương hại chính vợ mình vì đã mất ông.

#### Hồi 3 — 11:45 PM: mất chữ

Mở hồi:

> **Santa:** "I had the words. They were just here." *(Ta vừa có chữ đấy. Nó mới ở đây mà.)*

| Thư | Lớp ẩn | Thoại chèn |
|---|---|---|
| **Zoe, 9** — khủng long cưỡi tên lửa, "phòng khi chuyện đó xảy ra nữa" | Viết sau trận cháy nhà. | **Santa:** "Don't promise her it won't happen again." *(Đừng hứa là chuyện đó sẽ không lặp lại.)* |
| **Max, 7** — "thứ làm bữa sáng" | Ông không nhớ nổi chữ "máy nướng bánh mì". | **Santa:** "TOASTER. That's the word. Thank you, elf." *(Đúng chữ đó. Cảm ơn, elf.)* |
| **Biscuit, chó** | Chó của ông, mất năm 2019. | **Santa:** "Biscuit! Here, boy! …Biscuit?" **Mrs. Claus:** "He's sleeping, love." |
| **Gary, mèo** | Con mèo vẫn còn sống, đang ngủ đâu đó trong kho. | **Santa:** "That cat still knows who I am." *(Con mèo ấy vẫn biết ta là ai.)* |

#### Nửa đêm — lá thư thứ 13

Banner giữ nguyên. Khi nhạc tắt, **một tiếng chim hót** vang lên rồi im. Chim không hót giữa đêm tháng Mười Hai.

Thư giữ nguyên lời, chỉ đổi chữ ký và có dấu *13 · VI · 2026*:

> Dear elf,
> I have read this kind of letter for 1,700 years. I never wrote one before.
> ★ Someone to ask what I want
> — ~~Har~~ S. Claus, age 1,756

Ông đã bắt đầu ký tên thật, rồi gạch đi.

Phần sau giữ nguyên như game: hỏi ông, "Nobody has ever asked me that", chọn quà, gói, trao.

#### Cú lật 1 — Elf là ai

Ông đặt quà lên bàn, quay lên tường ảnh. Các khung đung đưa. Ông dừng ở con gấu có bánh xe.

> **Santa:** "That one." "He was always late."
> *(dừng)* "...No."
> "I was."
> *(nhìn elf)* "...Lily?"

Nút bấm hiện ra, đúng chỗ của nút hỏi lúc nãy: **"I'm here, Grandpa."** Người chơi tự tay nhận mình là ai. Mũ rời khỏi đầu, kéo theo cả đôi tai nhọn, để lộ tóc của Lily. Mặt sau tấm ảnh hiện ở chỗ lá thư:

> *Lily, 5. Christmas 2005. Harold got home at six in the morning. She had waited up. — Ruth*

> **Santa:** "There you are."

#### Cú lật 2 — Không phải Giáng Sinh

Ngoài cửa sổ, **tuyết đứng yên giữa không trung**.

> **Santa:** "Is it still snowing?"

Bà Claus lần đầu xuất hiện, đi vòng sau lưng elf tới cửa sổ.

> **Mrs. Claus:** "It hasn't snowed since February, love."

Bà kéo dây. Cả khung cảnh mùa đông cuốn lên như một tấm rèm. Nắng tràn vào, chim hót. Phía sau là khu vườn: vẫn ngôi nhà trong tranh nhưng không có tuyết, cỗ xe trượt tuyết bằng bìa phơi trên dây cạnh đôi tất, người tuyết gỗ dán dựa vào hàng rào. Lá thư nhường chỗ cho một tờ lịch: **JUNE 14**, kèm dòng viết tay *Christmas Eves so far: 96*.

Tên trên khung thoại đổi từ **Mrs. Claus** thành **Ruth**, từ **Santa** thành **Harold**.

> **Ruth:** "Forty-one years at the post office. He answered every letter to Santa."
> "It's the last thing he has kept."
> "He's had Christmas Eve every night since March."
> *(một câu riêng theo món quà, xem mục 1.4)*
> "I couldn't make out what he was asking for anymore. You could."

*(Bốn mươi mốt năm ở bưu điện, thư nào gửi Santa ông cũng trả lời. Đó là thứ cuối cùng ông còn giữ được. Từ tháng Ba, tối nào với ông cũng là đêm Giáng Sinh. Bà không còn hiểu được ông muốn gì. Cháu thì hiểu.)*

#### Cú lật 3 — Cái kết

> **Ruth:** "Your train's at nine."

Banner: **That evening** — *The nine o'clock train left without you.* Rèm đã hạ, tuyết lại rơi, Lily đã đội mũ elf.

**Lá thư y hệt đêm qua lại rơi xuống**, từng chữ một, kể cả chữ *Har* bị gạch. Chỉ dấu bưu điện khác: *14 · VI*. Ông bước vào, không nhớ gì:

> **Harold:** "An elf! Good."
> "It's Christmas Eve, you know. We're terribly behind."

Nút bấm: **"What do you want, Grandpa?"**

> **Harold:** "...Oh." "Nobody has ever asked me that."
> **Ruth:** "I ask him every night."

Nút bấm cuối: **"Then we'll ask every night."**

Màn kết: *Everyone got asked tonight*. Ảnh cuối cùng đề **Grandpa**.

Câu đẹp nhất của bản gốc giữ nguyên từng chữ, nhưng đổi nghĩa: ông nói nó mỗi đêm. Ông sẽ không nhớ là mình đã được hỏi, nhưng đêm nào ông cũng được hỏi.

### 1.4. Bốn cái kết

Lời Santa khi nhận quà giữ nguyên. Sau twist mỗi câu có nghĩa mới.

| Quà | Câu lúc nhận | Nghĩa mới | Câu thêm buổi sáng | Dòng ở màn kết |
|---|---|---|---|---|
| Cocoa | "Two mugs? ...Two! You are staying!" | Cháu lần nào về cũng đi ngay. | **Ruth:** "He lost your name in April. Never the marshmallows, though. Three." | "They talked until sunrise. He told every story twice, and she let him." |
| Socks | "Do you know how cold it is up there?" | Chân ông lạnh cả giữa mùa hè. | **Ruth:** "His feet have been cold since March. I never thought to ask." | "He wore them all night. Every kid was wrong about socks." |
| Day off | "A day off!" | Lần đầu ông được nghỉ làm Santa. | **Ruth:** "He hasn't slept a night through since March." | "He slept until noon. The letters waited. Nobody minded." |
| Hug | "...I have snow in my eye." | **Khoảnh khắc tỉnh táo duy nhất.** | **Ruth:** "There's no snow, you old fool." **Harold:** "I know, Ruthie." | "It lasted eleven minutes. Then Ruth joined in." |

Kết "Hug" là kết duy nhất ông gọi tên bà, phần thưởng cho người chơi lại.

### 1.5. Khi hết bánh quy

Ông ăn một cái bánh mỗi khi bạn hiểu sai, vì đó là cách Ruth dỗ ông lúc bực. Hết bánh thì ông bỏ đi ngủ. Giữ câu "Christmas has moved to March" (giờ là manh mối), thêm:

> **Mrs. Claus:** "Never mind, dear. There's always tomorrow night."

### 1.6. Bản đồ cài cắm

| Manh mối | Lần đầu tưởng là | Thật ra | Có từ bản đầu? |
|---|---|---|---|
| "He's been asking for you" | Sếp giục | Ông nhớ cháu | Mới |
| "He is always late" / "He is on time now!" | Câu đùa về gấu | Vết thương của Lily | Có |
| Dấu bưu điện cũ | Trang trí | Thư từ hàng chục năm trước | Mới |
| "And I meant it" | Bà Claus đùa | Bà là mẹ của Mia | Mới |
| Hình → chữ → câu đố | Tăng độ khó | Bệnh nặng dần trong đêm | Có |
| Ruth và bà Claus cùng giọng | Tiết kiệm âm thanh | Cùng một người | Có |
| Harold 2 rửa bát | Câu đùa | Bà nhớ người chồng cũ | Có |
| "Nobody proofread these" | Đùa về trẻ con | Người đọc thư đang lẫn | Có |
| Xe trượt tuyết bay lặp lại | Hoạt cảnh nền | Hình bìa trên dây | Có |
| Tường ảnh đầy dần | Thành tích | Tường ký ức cho người mất trí nhớ | Có |
| Tiếng chim lúc nửa đêm | Lỗi âm thanh? | Đang là mùa hè | Mới |
| "~~Har~~ S. Claus" | Viết nhầm | Tên thật của ông | Mới |
| "Christmas has moved to March" | Câu thua cuộc | Tháng bắt đầu chuỗi đêm Giáng Sinh | Có |

### 1.7. Ghi chú khi dựng truyện

- **Thời lượng:** một ván khoảng 4 phút rưỡi đến 5 phút, cảnh kết khoảng 80 giây. Chạm vào màn hình để qua câu tiếp theo. Ai đã xem kết một lần sẽ có nút "Skip to the end".
- **Đồng hồ lá thư** không chạy trong lúc có thoại.
- **Giọng điệu:** tiếng cười nằm ở các lá thư, không bao giờ cười trên bệnh của ông.

## 2. Lối chơi

> Repo không có `gameplay.md`, phần này viết từ code (`src/main.js`, `src/wishes.js`, `src/parts.js`).

### 2.1. Vòng lặp

Mỗi lượt là một lá thư. Đọc kỹ thư chính là kỹ năng của game.

1. **Đọc** thư để biết đứa trẻ muốn gì.
2. **Nhặt** đúng bộ phận đang chạy trên băng chuyền: bấm chuột hoặc chạm. Thứ tự nhặt tùy ý, mỗi món cần 2 hoặc 3 bộ phận.
3. **Gói:** đủ bộ phận thì món đồ tự ráp, chạm 3 lần để gói.
4. **Gửi:** chạm thêm một lần, hộp quà bay lên ống. Ảnh món đồ được treo lên tường.

Một ván khoảng 4 phút rưỡi đến 5 phút, gồm 12 lá thư, lá thư thứ 13 của Santa và cảnh kết.

### 2.2. Bánh quy, thua và hồi phục

- Có 5 cái bánh quy. Nhặt sai một bộ phận hoặc để hết giờ thì Santa ăn một cái và chuỗi đúng liên tiếp về 0.
- Nhặt sai thì bộ phận đó văng khỏi khay, đứa trẻ buông một câu chê riêng cho đúng món đó. Các bộ phận đã nhặt đúng vẫn giữ nguyên.
- Hết giờ thì mất luôn lá thư đó và sang lá tiếp theo.
- Đầu hồi 2 và hồi 3, nếu đang thiếu bánh thì bà Claus cho thêm một cái: *"Fresh cookie. Do not waste it."*
- Hết bánh là thua: *"Christmas has moved to March."* Chơi lại từ đầu.

### 2.3. Ba hồi, độ khó tăng dần

| Hồi | Manh mối trong thư | Băng chuyền | Thời gian mỗi thư |
|---|---|---|---|
| 8 PM, *The easy letters* | Có hình từng bộ phận | 0,85 đến 1,15 | Lá đầu không tính giờ, sau đó 30 rồi 28 giây |
| 10 PM, *No more pictures* | Mất hình, chỉ tô đậm chữ, có chữ bị gạch để đánh lừa | 1,25 đến 1,55 | 25 đến 23 giây |
| 11:45 PM, *Nobody proofread these* | Chỉ còn câu đố, phải tự suy ra | 1,65 đến 1,95 | 22 đến 20 giây |

- Dưới 7 giây thanh giờ chuyển đỏ, dưới 6 giây có tiếng tích tắc.
- Đồng hồ dừng khi có thoại và khi món đồ đang tự ráp. Vừa bắt đầu gói mà còn dưới 4 giây thì được bù lên 4 giây.

### 2.4. Mười hai lá thư

| # | Người gửi | Món đồ | Kiểu manh mối |
|---|---|---|---|
| 1 | Lily, 5 | Gấu bông + bánh xe | Hình |
| 2 | Omar, 6 | Khủng long + vương miện | Hình |
| 3 | Mia, 7 | Ngựa + lò xo | Hình |
| 4 | Theo, 6 | Vịt + ria mép + mũ chóp cao | Hình |
| 5 | Ines, 8 | Khoai tây + cánh | Chữ |
| 6 | Noah, 5 | Xương rồng + kính râm + bánh xe | Chữ |
| 7 | Ruth, 84 | Robot + ria mép + áo choàng | Chữ |
| 8 | Pip, 4 | Cá + tên lửa + vương miện | Chữ |
| 9 | Zoe, 9 | Khủng long + tên lửa | Câu đố |
| 10 | Max, 7 | Máy nướng bánh + cánh + vương miện | Câu đố |
| 11 | Biscuit, chó, 3 | Vịt + lò xo + kính râm | Câu đố |
| 12 | Gary, mèo, 11 | Xương rồng + xúc tu + mũ chóp cao | Câu đố |

### 2.5. Bộ phận đồ chơi

19 bộ phận ghép được với nhau, cộng thêm đôi tất.

| Vị trí | Bộ phận |
|---|---|
| Thân chính (9) | Gấu bông, khủng long, robot, vịt, ngựa, xương rồng, máy nướng bánh, khoai tây, cá |
| Đế (4) | Bánh xe, tên lửa, lò xo, xúc tu |
| Lưng (2) | Cánh, áo choàng |
| Đầu (2) | Vương miện, mũ chóp cao |
| Mặt (2) | Ria mép, kính râm |
| Bẫy | Tất. Không đứa trẻ nào muốn tất, cho đến khi nó thành một trong bốn món quà của Santa |

### 2.6. Băng chuyền công bằng

- Bộ phận đang cần luôn quay lại: nếu chưa có trên băng thì nhiều nhất hai món thừa là tới lượt nó. Không bao giờ kẹt vì xui.
- Từ hồi 2, một nửa số món gây nhiễu cùng loại với món cần, ví dụ cần vương miện thì có mũ chóp cao đi qua.
- Tất xuất hiện khoảng 12% số lượt.
- Vùng bấm rộng hơn hình, chọn món gần ngón tay nhất. Nhặt sai xong có 0,45 giây khóa tay để không mất hai bánh vì một lần lỡ.

### 2.7. Điểm và danh hiệu

- Mỗi lá thư: 100 điểm, cộng tối đa 100 theo thời gian còn lại, cộng 20 cho mỗi lần đúng liên tiếp (tối đa 100). Quà cho Santa: 500 điểm.
- Điểm chỉ để lập kỷ lục, không ảnh hưởng cái kết.

| Bánh còn lại | Danh hiệu ở màn kết |
|---|---|
| 5 | Elf of the Century |
| 4 | Head Elf |
| 3 | Perfectly Fine Elf |
| 2 | Trainee Elf |
| 1 | Elf on Thin Ice |

### 2.8. Lá thư thứ 13 và cảnh kết

- Hết 12 lá thì băng chuyền dừng. Từ đây không mất bánh quy nữa, không có đồng hồ, không thể thua.
- Người chơi bấm *"What do you want, Santa?"*, rồi chọn một trong bốn món quà: cacao cho hai người, tất, một ngày nghỉ, một cái ôm. *"There are no wrong parts this time."* Mỗi món dẫn tới một cái kết riêng (mục 1.4).
- Trong cảnh kết người chơi chỉ còn ba lần bấm, cả ba đều là câu nói của Lily: *"I'm here, Grandpa."*, *"What do you want, Grandpa?"*, *"Then we'll ask every night."*

### 2.9. Điều khiển và giao diện

- Chơi hoàn toàn bằng chuột hoặc chạm. `Esc` hoặc `P` để tạm dừng, chuyển tab thì tự tạm dừng.
- Lá thư đầu có mũi tên chỉ vào bộ phận cần nhặt, không có màn hướng dẫn riêng.
- Đang có thoại thì chạm để sang câu tiếp theo.
- Màn hình ngang: thư bên trái, xưởng bên phải. Màn hình dọc: thư ở trên, xưởng ở dưới.

## 3. Hình ảnh

> Repo không có `graphic.md`, phần này viết từ code (`src/scene.js`, `src/room.js`, `src/people.js`, `src/fx.js`, `src/style.css`).

### 3.1. Phong cách

Xưởng đồ chơi 3D ấm áp, dáng tròn mập như đồ chơi thật, nhìn thẳng từ một góc cố định. Mọi mô hình, hoa văn, chữ tên game và hiệu ứng đều dựng bằng code, không có file ảnh hay file mô hình.

### 3.2. Màu

| Vai trò | Màu |
|---|---|
| Chữ, viền | Mận sẫm `#4a2430` |
| Giấy thư | Kem `#fff6e2` |
| Nhấn, từ khóa, lỗi | Đỏ `#d92d3a` |
| Đúng, nút chính trong thư | Xanh lá `#2f8f4e` |
| Thưởng, lấp lánh | Vàng `#ffd23f` |
| Giấy dán tường | Xanh cổ vịt `#2f7a72`, hoa văn cây thông và bông tuyết |

Trong phòng ấm, ngoài cửa sổ lạnh. Tường xanh cổ vịt để lùi ra sau, nhường chỗ cho đồ chơi nhiều màu ở trước.

### 3.3. Bố cục cảnh

- **Trước:** băng chuyền viền kẹo gậy, mỗi bộ phận nằm trên một khay có bảng tên.
- **Giữa:** bàn tròn, nơi món đồ được ráp và gói. Phía trên là miệng ống đồng có vòng lá Giáng Sinh.
- **Sau:** cửa sổ nhìn ra đêm tuyết, nến trên bệ, rèm nhung, dây đèn màu, các chồng hộp quà.
- **Hai bên cửa sổ:** tường ảnh, mỗi món đồ gửi đi thành một tấm ảnh có tên đứa trẻ, đu đưa trên đinh. Đây vừa là thành tích vừa là manh mối (mục 1.6).

### 3.4. Nhân vật

| Nhân vật | Hình dáng |
|---|---|
| Elf / Lily | Áo xanh lá viền vàng, tất sọc đỏ trắng, ủng cong có chuông, mũ mềm có quả bông. Dưới mũ là mái tóc nâu đỏ rẽ ngôi lệch và đôi tai tròn: tai nhọn là một phần của chiếc mũ |
| Santa / Harold | Áo đỏ viền lông, râu xoăn, kính gọng tròn, găng xanh lá |
| Bà Claus / Ruth | Váy màu mận, tạp dề, khăn choàng đỏ cài trâm, tóc bạc búi, dép đi trong nhà. Chỉ xuất hiện ở cảnh kết |

Mắt nhân vật nhìn theo thứ đang diễn ra hoặc theo con trỏ. Mũ, quả bông, tai và râu đung đưa bằng lò xo vật lý.

### 3.5. Hình ảnh kể chuyện

- **Ánh sáng theo truyện:** xưởng bận rộn sáng và ấm. Lá thư thứ 13 thì đèn dịu xuống, máy quay tiến gần thêm một chút. Hết bánh quy thì cả phòng tối lại. Sáng tháng Sáu thì nắng vàng tràn qua cửa sổ.
- **Cửa sổ là một bức phông:** cảnh tuyết sống động được chụp thành một tấm phẳng, tuyết đứng yên giữa không trung, rồi cả tấm cuốn lên như rèm.
- **Khu vườn tháng Sáu lặp lại đúng cảnh cũ:** vẫn dãy đồi và ngôi nhà đó, nay có cây táo, hàng rào hoa hồng. Xe trượt tuyết là bìa cắt treo trên dây phơi, người tuyết là gỗ dán dựa hàng rào.
- **Chỗ của lá thư** cũng là chỗ hiện mặt sau tấm ảnh và tờ lịch *June 14*, nên mắt người chơi luôn biết nhìn vào đâu.
- **Dấu bưu điện** nằm mờ ở góc thư từ lá đầu tiên.

### 3.6. Phản hồi

| Khoảnh khắc | Nhìn thấy gì |
|---|---|
| Nhặt đúng | Bộ phận bay vòng về bàn kèm vệt sao, ô trong thư bật dấu tích xanh |
| Ráp xong | Món đồ xoay một vòng, tia sáng phía sau, confetti rơi thật xuống bàn và băng chuyền |
| Gói | Mỗi lần chạm hộp nhún và bung giấy màu. Có 5 kiểu giấy gói: sao, bông tuyết, chấm tròn, cây thông, sọc |
| Gửi | Hộp bay lên, miệng ống phồng ra nuốt gói quà, dây đèn chạy đuổi, hộp quà quanh phòng nhảy lên |
| Nhặt sai hoặc trễ | Bộ phận văng đi rồi nảy trên sàn, viền màn hình nháy đỏ, dây đèn chuyển đỏ, bánh quy vỡ vụn, máy quay rung |

### 3.7. Chữ

- Thư viết bằng phông chữ tay có sẵn trên máy, từng từ hiện ra lần lượt. Giao diện dùng phông tròn của hệ thống.
- Tên game vẽ bằng nét kẹo gậy đỏ trắng và xanh trắng, từng chữ nhún nhẹ.

## 4. Nhạc và âm thanh

Toàn bộ âm thanh được tính bằng code, không có file ghi âm và không dùng AI tạo giọng hay nhạc.

### 4.1. Nhạc theo mạch truyện

> Bảng này viết từ `src/audio.js`. Các mục sau giữ nguyên từ `SOUND.md`.

| Lúc | Nhạc |
|---|---|
| Màn hình chính | *Jingle Bells*, 100 nhịp/phút, hộp nhạc và piano nỉ |
| 8 PM | 112 nhịp/phút, giọng đô |
| 10 PM | 132 nhịp/phút, lên một cung, thêm lục lạc |
| 11:45 PM | 156 nhịp/phút, lên thêm một cung, thêm nhịp tim và chổi quét |
| Sau thư của Ruth | Nhạc nhỏ hẳn đi cho hai câu thoại |
| Nửa đêm | Nhạc tắt, chuông đồng hồ, một tiếng chim hót |
| Lá thư thứ 13 | *Silent Night*, 76 nhịp/phút, hộp nhạc, piano nỉ và tiếng ngân nga ở phòng bên |
| Sáng 14 tháng Sáu | Không nhạc, chỉ có lá cây và chim |
| Tối hôm sau | *Silent Night* trở lại, chậm hơn: 72 nhịp/phút |

*Jingle Bells* nhanh dần và cao dần cùng độ khó, còn *Silent Night* chỉ có ở lá thư của Santa. Cả hai bài đều thuộc phạm vi công cộng.

### 4.2. Vì sao không còn là ASMR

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

### 4.3. Những điều vẫn giữ từ nghiên cứu

| Nghiên cứu nói | Game làm |
|---|---|
| Năng lượng quanh 5 kHz làm tiếng nghe chói ([Terashima và cộng sự, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11444235/)) | Bàn trộn khoét 4 dB ở 5 kHz, và `tests/sound.mjs` báo lỗi nếu có tiếng nào chói ở 3,5–7 kHz |
| Tai nhận ra vật liệu nhờ tốc độ tắt dần của âm ([McAdams và cộng sự, 2010](https://mcgill.ca/mpcl/files/mpcl/smc_2010_jasa.pdf)) | `strike()`: mỗi vật liệu có bộ hài âm và thời gian tắt riêng |
| Giấy nhàu là chuỗi xung có năng lượng theo luật lũy thừa ([Houle và Sethna, 1995](https://arxiv.org/abs/cond-mat/9512055)) | `crinkle()`: ít nếp to, rất nhiều nếp nhỏ, nay chỉ còn làm nền |
| Ứng dụng di động nên khoảng -18 LUFS ±2, đỉnh dưới -1 dB (khuyến nghị của Sony, [Audiokinetic](https://audiokinetic.com/en/blog/loudness-and-frequency-response-on-popular-smart-phones) đo gần như vậy) | Lúc chơi khoảng -21 LUFS, đỉnh -1,7 dB: nhỏ hơn khuyến nghị một chút, vì đã bớt tiếng nền |

### 4.4. Nghe thấy gì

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

### 4.5. Giọng nói

Không ai nói từ nào có thật. `src/voice.js` mô phỏng thanh quản và khoang miệng, rồi lấy từ câu thoại **nhịp, chỗ ngắt, dấu hỏi, dấu than và tiếng thở dài**, còn nguyên âm và phụ âm thì xáo trộn. Giọng gần như không có hơi thở để không giống thì thầm, và nhỏ hơn nhạc. Trẻ càng nhỏ giọng càng cao, bà Ruth hơi run, Santa trầm. Chó gâu theo số chữ "woof" trong thư, mèo kêu một tiếng rồi gừ gừ.

### 4.6. Chạy thế nào

`foley.js` và `voice.js` chỉ là phép tính, chạy trong một worker (`worker.js`, `baker.js`) nên game không bị khựng. Hơn 200 âm được làm xong trong lúc màn hình tải (khoảng 1,5 giây tính toán, 43 MB bộ nhớ). Trình duyệt nào chặn worker thì âm được làm xen giữa các khung hình. `audio.js` là bàn trộn: `CUES` ghi mỗi khoảnh khắc gồm những tiếng gì.

Sửa hoặc thêm một tiếng: thêm dòng trong `SOUNDS` (số phiên bản, độ to LUFS, số giây, cách làm), rồi gọi nó trong `CUES`.

```bash
node tests/sound.mjs                      # kiểm tra từng tiếng và từng câu thoại, 6 giây
node tools/listen.mjs out.wav 25          # bot chơi, ghi lại âm thanh ra file và đo độ to
node tools/listen.mjs june.wav 25 '{"from":11,"ahead":"santa-june"}'   # tua tới tháng Sáu
```

## 5. Kỹ thuật

- Một file `index.html` khoảng 1,2 MB, mở là chạy, không tải gì từ mạng. Đồ họa 3D bằng three.js r188, mặc định WebGL2, thêm `?webgpu` vào địa chỉ để dùng WebGPU.
- Mô hình, hoa văn, chữ, tiếng động, giọng nói và nhạc đều tạo bằng code.
- Tự lưu trong trình duyệt: điểm cao nhất, âm lượng, và việc đã xem kết hay chưa (để hiện nút "Skip to the end"). Không lưu giữa ván.
- Tự hạ chất lượng khi máy chậm: tắt quầng sáng trước, rồi mới giảm độ phân giải.
- Tôn trọng cài đặt giảm chuyển động của hệ điều hành: bỏ rung màn hình, tuyết rơi trên giao diện và các chuyển động phụ.

### 5.1. Mã nguồn tách file

`index.html` là bản đã build và nén. Mã nguồn dễ đọc, bộ test và công cụ nằm ở commit [`335577a`](https://github.com/luongcongduy97/Wishlist-Rush/tree/335577a8d361acfa3452a80813c84ebcb1228f9e), lấy lại bằng:

```bash
git checkout 335577a -- .
```

| File | Nội dung |
|---|---|
| `src/wishes.js` | Thư, câu đùa, toàn bộ lời thoại và độ khó: `mark` (dấu bưu điện), `then` (thoại sau mỗi lá thư), `ACTS.open`, `SANTA`, `STORY` |
| `src/main.js` | Luật chơi, màn hình, điều khiển. `playScene` phát từng câu, `between` là thoại giữa hai lá thư, `truth` và `evening` là cảnh kết |
| `src/parts.js` | Các bộ phận đồ chơi và cách ghép |
| `src/people.js` | Elf, Santa, Ruth, mái tóc của Lily dưới mũ |
| `src/room.js` | Xưởng, cửa sổ, khu vườn tháng Sáu, tấm rèm vẽ cảnh mùa đông |
| `src/kit.js` | Bộ công cụ dựng hình: khối, màu, đổ bóng, chất liệu |
| `src/scene.js` | Máy quay, ánh sáng, chuyển động, chụp cảnh mùa đông thành tấm rèm |
| `src/fx.js`, `src/motion.js` | Hạt, confetti, tia sáng, lửa nến, lò xo và vật rơi |
| `src/ui.js`, `src/logo.js` | Hiệu ứng 2D, điểm số, chữ tên game |
| `src/audio.js` | Bàn trộn, nhạc, không khí, tiếng chim, tiếng kéo rèm |
| `src/foley.js`, `src/voice.js` | Từng tiếng động, nhạc cụ và giọng nói |
| `src/baker.js`, `src/worker.js` | Tính âm thanh trong worker khi game đang tải |
| `tests/play.mjs`, `tests/sound.mjs` | Bot chơi từ đầu đến cuối, kiểm tra từng tiếng |
| `tools/build.mjs` | Gộp tất cả thành một `index.html` |

## 6. Nguồn và ghi công

- Game của luongcongduy97, làm cho 2026 Christmas Jam, chủ đề **Wishlist**.
- three.js r188, giấy phép MIT. Toàn văn giấy phép nằm trong `index.html`.
- *Jingle Bells* (J. L. Pierpont, 1857), *Silent Night* (F. X. Gruber, 1818) và Westminster Quarters (1793): phạm vi công cộng, game tự phối và tự chơi.
- **Dùng AI:** ý tưởng, luật chơi, chủ đề, cái kết gốc và định hướng là của tác giả. Code, thư và câu đùa, phần truyện bao quanh, code dựng hình, âm thanh và phối nhạc do AI viết theo định hướng đó. Trong game không có AI nào chạy, không dùng công cụ AI tạo ảnh, giọng hay nhạc.

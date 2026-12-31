# SPEC rút gọn: Mở đầu chơi được = Chương 1
Top-down pixel, kinh dị sinh tồn. Nhân vật nữ, nghe nhạc để chống "Lời Thì Thầm".

## Quy đổi
- 16 px = 1 m (tầm đánh). Đi 64 px/s, chạy 128, quái 32, Weakest 80.
- 10 phút thực = 1 giờ game. Quãng đường "Còn X km" tính theo giờ game: đi 4 km/h, chạy 8, xe 80. Xe trên map: 256 px/s.

## Người chơi
- HP 100, Thanh Não 0%, pin 100%. Túi tối đa 15 kg.
- Chạy (Shift) tối đa 5 s, sau đó 10 s không chạy được.
- Chuột phải: lướt 48 px, hồi 5 s theo hướng di chuyển gần nhất. F: đèn pin (hình nón 60°, dài 240 px, rọi theo con trỏ). I: túi. E: nhặt/tương tác/lên xuống xe.
- Q: bật/tắt nhạc. Bật: Não -1%/s, pin tụt (100% = 14400 s). Tắt hoặc hết pin: Não +2%/s.
- Não >=50%: nhiễu màn hình; >=75%: mờ, điều khiển trễ; 100%: thua. HP 0: thua.

## Súng (Glock 19)
- Sát thương 100, tầm 800 px, 15 viên/băng, 0,4 s/phát, R nạp 3 s. Lúc nhặt: 6 trong súng, 12 mang theo.

## Quái thường
- HP 50, đi lang thang, phát hiện âm thanh/chuyển động trong 32 px.
- Sóng âm (85%): tụ 3 s (HP x3 = 150, đứng yên), tầm 160 px, sau đó đứng 3 s. Trúng: choáng 1,5-2 s, tắt nhạc, Não +15%, không mất HP. Giã Space 8 lần để thoát sớm.
- Đâm (15%): chuẩn bị 1 s, lao tối đa 80 px, -50 HP, nghỉ 3 s.

## Boss Weakest
- HP 500, tốc độ 5 km/h (80 px/s, không x3 khi tụ lực), chủ động tìm người chơi khi người chơi cách 480 px theo chiều ngang, 2 chiêu như quái thường.

## Vật phẩm
- Đồ ăn +10 HP, 0,5 kg. Băng đạn 15 viên, 0,3 kg. Can xăng 5 L, 4 kg. Pin dự phòng 0,5 kg (chưa dùng ở Chương 1). Súng 0,7 kg.
- Chương 1 rải: 2 can xăng, 3 đồ ăn (dưa hấu), 1 băng đạn ngoài trời.

## Xe
- Bình 40 L, 10 km/L, bắt đầu 0 L. Đứng cạnh xe giữ E 3 s để đổ 1 can. Chỉ chạy trên đường.
- Ngồi trong xe còn xăng: điện thoại được sạc.

## Mục tiêu Chương 1
- Bắt đầu còn 500 km, đi 53 km tới Chương 2. Gặp Weakest ở cuối.
- Lưu (localStorage): đầu chương, sau khi hạ quái đầu tiên, trước khu boss.

## Chương 2
- Bối cảnh: vùng quê ven biển; bắt đầu ở 447 km và đi 60 km tới Chương 3 (còn 387 km).
- Dùng bố cục map đường ngang của Chương 1; spawn người chơi ở đầu map.
- Rải 2 can xăng, 5 cá khô và 4 băng đạn; không có hộp tiếp tế.
- Có khoảng 8 quái thường.
- Boss Armor: giáp tối đa 600, hồi 25 giáp/giây sau 3 giây không nhận sát thương; HP 1500, tốc độ 1 km/h, choáng 3 giây; có hai chiêu như quái thường và bắn hitscan 50 sát thương mỗi 5 giây với 50% xác suất trong tầm 480 px.
- Lưu game ở đầu chương và trước khu vực boss.
- TODO: bán kính tương tác và tọa độ chính xác của các địa điểm/vật phẩm.

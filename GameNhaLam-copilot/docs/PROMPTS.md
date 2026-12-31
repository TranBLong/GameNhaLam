# Prompt cho Copilot: làm Chương 1
Mỗi bước: mở chat MỚI, dán 1 prompt, làm theo mục "Cách kiểm tra", đạt thì commit rồi sang bước sau.

## Bước 0: tự làm, không tốn lượt chat
npm create vite@latest game-nha-lam -- --template vanilla-ts
cd game-nha-lam
npm install
npm install phaser@3.90.0
git init
Chép thư mục .github và docs vào dự án, rồi mở bằng VS Code.

## Prompt 1: khung game
#file:docs/SPEC.md Tạo khung Phaser: main.ts, config.ts (mọi số trong SPEC), BootScene, Chapter1Scene. Map tạm rộng 3200x1200 px có đường ngang, camera theo nhân vật, WASD, Shift theo luật chạy/nghỉ.

## Prompt 2: HUD và điện thoại
#file:docs/SPEC.md Thêm HUD (HP, Não, pin, Còn X km), chuột phải bật/tắt nhạc, logic Não và pin, hiệu ứng 50%/75%, màn Game Over có nút Thử lại.

## Prompt 3: vật phẩm và túi đồ
#file:docs/SPEC.md Thêm nhặt đồ (E), túi đồ (I) giới hạn cân nặng, chuột trái vào vật phẩm để vứt, ăn đồ ăn hồi HP. Rải vật phẩm Chương 1.

## Prompt 4: súng
#file:docs/SPEC.md Thêm nhặt súng, bắn chuột trái theo hướng con trỏ, nạp R, hiển thị đạn "trong súng / mang theo".

## Prompt 5: quái thường
#file:docs/SPEC.md Thêm quái thường: lang thang, phát hiện, sóng âm, đâm, cảnh báo nhiễu tím, choáng + Space, lướt Q.

## Prompt 6: xe
#file:docs/SPEC.md Thêm xe: giữ E đổ xăng, lên/xuống, chỉ chạy trên đường, tiêu xăng theo km, sạc điện thoại khi còn xăng.

## Prompt 7: boss và lưu game
#file:docs/SPEC.md Thêm khu boss ở cuối map, Weakest, điểm lưu localStorage, thắng thì hiện "Hết Chương 1". Đèn pin F.

## Prompt 8: hướng dẫn và lời thoại
#file:docs/SPEC.md Thêm hệ thống thoại đọc từ src/data/dialogs.ts và chuỗi hướng dẫn: E xuống xe, WASD, Shift, F, nhặt đồ, I, Q, Space, chuột phải, chuột trái, R, xe. Để chỗ trống cho tôi dán lời thoại.

## Prompt sửa lỗi (dùng khi cần)
Lỗi: <dán dòng lỗi trong Console F12>. Thao tác gây lỗi: <...>. Mong đợi: <...>. Chỉ sửa đúng lỗi này. #file:<file liên quan>

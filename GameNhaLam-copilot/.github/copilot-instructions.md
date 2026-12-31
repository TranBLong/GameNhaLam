# Luật cho Copilot (dự án Game Nhà Làm)
- Stack: Phaser 3.90.0, TypeScript, Vite. Không dùng API của Phaser 4.
- Nhiệm vụ DUY NHẤT: viết/sửa code. KHÔNG chạy terminal, KHÔNG tự cài gói, KHÔNG viết test hay tài liệu, KHÔNG giải thích dài.
- Số liệu game lấy từ docs/SPEC.md, đặt hết trong src/config.ts. Không tự bịa số; thiếu thì ghi // TODO.
- Chỉ đọc và sửa file cần cho bước hiện tại. Không viết lại file đang chạy tốt. Mỗi file dưới 200 dòng.
- Hình ảnh tạm dùng hình chữ nhật/tròn vẽ bằng code. Chữ hiển thị bằng tiếng Việt.
- Cuối mỗi câu trả lời chỉ ghi đúng 4 mục, mỗi mục tối đa 3 dòng:
  1. File đã tạo/sửa
  2. Cần cài: lệnh npm (hoặc "Không")
  3. Cách kiểm tra: lệnh chạy + thao tác + kết quả mong đợi
  4. Còn thiếu / TODO

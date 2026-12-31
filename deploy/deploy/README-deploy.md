# Deploy Game Nhà Làm lên Render

Cấu trúc repo GitHub đề nghị:
```
/                 <- Vite + Phaser (package.json, src/, index.html)
/server           <- backend Express + PostgreSQL (thư mục server/ trong gói này)
/render.yaml
```

## Chạy local (VS Code)
1. Cài PostgreSQL local, tạo DB `gamenhalam`.
2. `cd server && cp .env.example .env` rồi sửa `DATABASE_URL`, `JWT_SECRET`.
3. `npm install && npm run migrate && npm run dev`.
4. Frontend: `npm run dev` (Vite). Đặt proxy `/api` -> `http://localhost:3000` trong `vite.config.js`.

## Lên Render
1. Đẩy repo lên GitHub.
2. Render > New > Blueprint > chọn repo (nó đọc `render.yaml`, tạo web service và PostgreSQL).
3. Mỗi lần push, Render tự build và chạy `migrate` rồi `start`.
4. Gói free của Render: web service tự ngủ khi không có người truy cập (lần đầu mở chậm vài chục giây), và PostgreSQL free có hạn dùng giới hạn. Kiểm tra lại điều khoản hiện tại trên trang giá của Render trước khi dựa vào nó để giữ dữ liệu người chơi lâu dài.

## Capacitor (bản điện thoại)
Đặt `VITE_API_BASE=https://<ten-app>.onrender.com` khi build, và đặt `CORS_ORIGIN` trên Render cho đúng origin của app (vd `capacitor://localhost,https://localhost`).

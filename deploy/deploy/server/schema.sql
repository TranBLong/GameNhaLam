-- Chạy tự động bởi migrate.js (idempotent, chạy nhiều lần không sao)

CREATE TABLE IF NOT EXISTS users (
  id            BIGSERIAL PRIMARY KEY,
  username      VARCHAR(32) NOT NULL,
  password_hash TEXT        NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx ON users (lower(username));

-- Mỗi người chơi 1 bản lưu (điểm lưu tự động gần nhất)
CREATE TABLE IF NOT EXISTS saves (
  user_id      BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  chapter      SMALLINT    NOT NULL DEFAULT 1,      -- 1..5
  checkpoint   VARCHAR(64) NOT NULL DEFAULT 'start', -- vd: ch1_after_first_kill, ch4_walk_seg3, ch4_train_before_huge
  route        VARCHAR(8),                           -- 'walk' | 'train' | NULL (Chương 4)
  data         JSONB       NOT NULL,                 -- vị trí, HP, Thanh Não, pin, xăng, đạn, túi đồ, vật phẩm đã nhặt
  game_version VARCHAR(16) NOT NULL DEFAULT '0.1.0',
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tiến độ dài hạn (kết thúc đã xem, cài đặt) - tách riêng để không mất khi reset bản lưu
CREATE TABLE IF NOT EXISTS profiles (
  user_id        BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  settings       JSONB   NOT NULL DEFAULT '{}'::jsonb,  -- âm lượng, phím tắt, ngôn ngữ
  endings_seen   TEXT[]  NOT NULL DEFAULT '{}',
  best_ch5_hp    SMALLINT,
  total_play_sec INTEGER NOT NULL DEFAULT 0,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tùy chọn: ghi nhận phản hồi khi playtest (để chỉnh cân bằng ở mục 6 của kịch bản)
CREATE TABLE IF NOT EXISTS feedback (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT REFERENCES users(id) ON DELETE SET NULL,
  chapter    SMALLINT,
  kind       VARCHAR(16) NOT NULL DEFAULT 'general', -- general | bug | balance
  message    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

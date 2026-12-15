-- ==================================
-- モデレーション：IPログ＋アクセス禁止（IP BAN）
-- Supabaseの「SQL Editor」に貼り付けて実行してください
-- ==================================

-- 1. IPログ（投稿・コメントの作成元IPを記録。管理者だけが見られる）
CREATE TABLE IF NOT EXISTS request_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  target_type TEXT NOT NULL,          -- 'post' または 'comment'
  target_id UUID NOT NULL,
  ip TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_request_log_target ON request_log (target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_request_log_ip ON request_log (ip);

-- RLSを有効化し、ポリシーを作らない＝一般公開（anonキー）からは読めない。
-- サーバー側の service_role キーだけがRLSを無視して読み書きできる。
ALTER TABLE request_log ENABLE ROW LEVEL SECURITY;

-- 2. アクセス禁止リスト（BANしたIP）
CREATE TABLE IF NOT EXISTS banned_ips (
  ip TEXT PRIMARY KEY,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE banned_ips ENABLE ROW LEVEL SECURITY;
-- こちらも一般公開からはアクセス不可（service_roleのみ）

-- 3.（任意・強化）UIを通さない直接投稿を塞いでBANを確実にする。
-- 管理画面経由の投稿（service_role）が正しく動くことを確認してから実行してください。
-- 実行すると、投稿・コメントは必ずサーバー経由（BANチェックあり）になります。
--   DROP POLICY IF EXISTS "誰でも投稿できる" ON posts;
--   DROP POLICY IF EXISTS "誰でもコメントできる" ON comments;

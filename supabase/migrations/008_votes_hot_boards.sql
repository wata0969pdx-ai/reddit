-- ==================================
-- ＋／−投票・hotランキング・クラブ別の板
-- Supabaseの「SQL Editor」に貼り付けて実行してください
-- ==================================

-- 1. 低評価（−）の数を保存する列
ALTER TABLE posts ADD COLUMN IF NOT EXISTS dislikes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE comments ADD COLUMN IF NOT EXISTS dislikes INTEGER NOT NULL DEFAULT 0;
UPDATE posts SET likes = 0 WHERE likes IS NULL;
UPDATE comments SET likes = 0 WHERE likes IS NULL;

-- 2. 板（クラブ別など）。NULL は「総合」
ALTER TABLE posts ADD COLUMN IF NOT EXISTS board TEXT;
CREATE INDEX IF NOT EXISTS idx_posts_board_created_at ON posts (board, created_at DESC);

-- 3. hotスコア（Redditと同じ考え方：評価が高いほど上、ただし新しい投稿ほど有利）
--    評価が10倍になると、約12.5時間新しい投稿と同じ強さになる。
ALTER TABLE posts ADD COLUMN IF NOT EXISTS hot DOUBLE PRECISION NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION compute_hot(ups INTEGER, downs INTEGER, created TIMESTAMPTZ)
RETURNS DOUBLE PRECISION
LANGUAGE sql IMMUTABLE AS $$
  SELECT
    SIGN(COALESCE(ups, 0) - COALESCE(downs, 0))::DOUBLE PRECISION
      * LOG(GREATEST(ABS(COALESCE(ups, 0) - COALESCE(downs, 0)), 1)::DOUBLE PRECISION)
    + ((EXTRACT(EPOCH FROM created) - 1134028003) / 45000.0)::DOUBLE PRECISION
$$;

-- 投稿の作成時・評価が変わったときに hot を自動で計算し直す
CREATE OR REPLACE FUNCTION posts_set_hot() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  NEW.hot := compute_hot(NEW.likes, NEW.dislikes, COALESCE(NEW.created_at, NOW()));
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_posts_hot ON posts;
CREATE TRIGGER trg_posts_hot
  BEFORE INSERT OR UPDATE OF likes, dislikes ON posts
  FOR EACH ROW EXECUTE FUNCTION posts_set_hot();

-- 既存の投稿にも hot を付ける
UPDATE posts SET hot = compute_hot(likes, dislikes, created_at);
CREATE INDEX IF NOT EXISTS idx_posts_hot ON posts (hot DESC);

-- 4. 投票（1人1票。＋＝1、−＝-1）。一般公開からは読めない（service_roleのみ）
CREATE TABLE IF NOT EXISTS votes (
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'comment')),
  target_id UUID NOT NULL,
  voter_id TEXT NOT NULL,             -- サーバーが発行する匿名ID（Cookie）
  value SMALLINT NOT NULL CHECK (value IN (-1, 1)),
  ip_hash TEXT,                       -- IPはハッシュ化して保存（生のIPは残さない）
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (target_type, target_id, voter_id)
);
CREATE INDEX IF NOT EXISTS idx_votes_ip_hash ON votes (ip_hash);
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- 投票を記録し、件数をまとめて更新する（0 を渡すと取り消し）
CREATE OR REPLACE FUNCTION cast_vote(
  p_type TEXT, p_id UUID, p_voter TEXT, p_value SMALLINT, p_ip_hash TEXT
)
RETURNS TABLE (out_likes INTEGER, out_dislikes INTEGER, out_my_vote SMALLINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_old SMALLINT;
  d_up INTEGER;
  d_down INTEGER;
BEGIN
  IF p_type NOT IN ('post', 'comment') THEN RAISE EXCEPTION 'invalid target type'; END IF;
  IF p_value NOT IN (-1, 0, 1) THEN RAISE EXCEPTION 'invalid vote value'; END IF;
  IF p_type = 'post' AND NOT EXISTS (SELECT 1 FROM posts WHERE id = p_id) THEN
    RAISE EXCEPTION 'post not found';
  END IF;
  IF p_type = 'comment' AND NOT EXISTS (SELECT 1 FROM comments WHERE id = p_id) THEN
    RAISE EXCEPTION 'comment not found';
  END IF;

  SELECT v.value INTO v_old FROM votes v
   WHERE v.target_type = p_type AND v.target_id = p_id AND v.voter_id = p_voter
   FOR UPDATE;
  v_old := COALESCE(v_old, 0);

  IF p_value <> v_old THEN
    IF p_value = 0 THEN
      DELETE FROM votes WHERE target_type = p_type AND target_id = p_id AND voter_id = p_voter;
    ELSE
      INSERT INTO votes (target_type, target_id, voter_id, value, ip_hash)
      VALUES (p_type, p_id, p_voter, p_value, p_ip_hash)
      ON CONFLICT (target_type, target_id, voter_id)
      DO UPDATE SET value = EXCLUDED.value, ip_hash = EXCLUDED.ip_hash, updated_at = NOW();
    END IF;

    d_up   := (CASE WHEN p_value = 1  THEN 1 ELSE 0 END) - (CASE WHEN v_old = 1  THEN 1 ELSE 0 END);
    d_down := (CASE WHEN p_value = -1 THEN 1 ELSE 0 END) - (CASE WHEN v_old = -1 THEN 1 ELSE 0 END);

    IF p_type = 'post' THEN
      UPDATE posts
         SET likes = GREATEST(COALESCE(likes, 0) + d_up, 0),
             dislikes = GREATEST(COALESCE(dislikes, 0) + d_down, 0)
       WHERE id = p_id;
    ELSE
      UPDATE comments
         SET likes = GREATEST(COALESCE(likes, 0) + d_up, 0),
             dislikes = GREATEST(COALESCE(dislikes, 0) + d_down, 0)
       WHERE id = p_id;
    END IF;
  END IF;

  IF p_type = 'post' THEN
    RETURN QUERY SELECT p.likes, p.dislikes, p_value FROM posts p WHERE p.id = p_id;
  ELSE
    RETURN QUERY SELECT c.likes, c.dislikes, p_value FROM comments c WHERE c.id = p_id;
  END IF;
END $$;

-- 投票関数はサーバー（service_role）からだけ呼べるようにする
REVOKE ALL ON FUNCTION cast_vote(TEXT, UUID, TEXT, SMALLINT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION cast_vote(TEXT, UUID, TEXT, SMALLINT, TEXT) TO service_role;

-- 5. セキュリティの穴を塞ぐ
-- 以前の「誰でもいいねできる」ポリシーは、誰でも投稿のタイトルや本文まで書き換えられる設定だった
DROP POLICY IF EXISTS "誰でもいいねできる" ON posts;

-- 旧いいね関数は誰でも何度でも呼べて件数を水増しできたので、一般公開からは呼べなくする
DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION increment_likes(UUID) FROM PUBLIC, anon, authenticated;
EXCEPTION WHEN undefined_function THEN NULL; END $$;
DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION increment_comment_likes(UUID) FROM PUBLIC, anon, authenticated;
EXCEPTION WHEN undefined_function THEN NULL; END $$;

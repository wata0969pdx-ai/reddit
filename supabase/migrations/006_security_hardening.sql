-- ==================================
-- セキュリティ強化
-- Supabaseの「SQL Editor」に貼り付けて実行してください
-- （何度実行しても大丈夫なように書いてあります）
-- ==================================

-- ----------------------------------
-- 1. 誰でも投稿を書き換えられる状態を解消
-- ----------------------------------
-- いいねは increment_likes 関数（SECURITY DEFINER）で加算しているので、
-- postsテーブルへの直接のUPDATEは不要
DROP POLICY IF EXISTS "誰でもいいねできる" ON posts;

-- 念のため、テーブル権限からも UPDATE / DELETE を外しておく
REVOKE UPDATE, DELETE, TRUNCATE ON posts, comments FROM anon, authenticated;

-- ----------------------------------
-- 2. 投稿時に書き込める列を限定する
-- ----------------------------------
-- 例：INSERT で likes = 99999 や created_at を勝手に指定されるのを防ぐ
REVOKE INSERT ON posts, comments FROM anon, authenticated;
GRANT INSERT (title, body, category, image_url) ON posts TO anon, authenticated;
GRANT INSERT (post_id, body, reply_to_id, image_url) ON comments TO anon, authenticated;

-- ----------------------------------
-- 3. 入力内容のチェック（画面のチェックを迂回されても弾く）
-- ----------------------------------
-- NOT VALID：既存のデータはチェックせず、これから入るデータだけをチェックする
ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_title_length;
ALTER TABLE posts ADD CONSTRAINT posts_title_length
  CHECK (char_length(btrim(title)) BETWEEN 1 AND 200) NOT VALID;

ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_body_length;
ALTER TABLE posts ADD CONSTRAINT posts_body_length
  CHECK (char_length(btrim(body)) BETWEEN 1 AND 10000) NOT VALID;

ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_category_valid;
ALTER TABLE posts ADD CONSTRAINT posts_category_valid
  CHECK (category IN ('japan', 'jleague', 'world', 'transfer', 'live', 'chat')) NOT VALID;

ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_image_url_valid;
ALTER TABLE posts ADD CONSTRAINT posts_image_url_valid
  CHECK (image_url IS NULL OR image_url ~ '^https://[^/]+/storage/v1/object/public/post-images/[^/]+$') NOT VALID;

ALTER TABLE comments DROP CONSTRAINT IF EXISTS comments_body_length;
ALTER TABLE comments ADD CONSTRAINT comments_body_length
  CHECK (char_length(btrim(body)) BETWEEN 1 AND 3000) NOT VALID;

ALTER TABLE comments DROP CONSTRAINT IF EXISTS comments_image_url_valid;
ALTER TABLE comments ADD CONSTRAINT comments_image_url_valid
  CHECK (image_url IS NULL OR image_url ~ '^https://[^/]+/storage/v1/object/public/post-images/[^/]+$') NOT VALID;

-- 返信先のコメントが「同じ投稿のコメント」であることを確認する
CREATE OR REPLACE FUNCTION public.check_reply_same_post()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.reply_to_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.comments c
    WHERE c.id = NEW.reply_to_id AND c.post_id = NEW.post_id
  ) THEN
    RAISE EXCEPTION '返信先のコメントが見つかりません';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS comments_reply_same_post ON comments;
CREATE TRIGGER comments_reply_same_post
  BEFORE INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION public.check_reply_same_post();

-- ----------------------------------
-- 4. いいね関数の安全性を上げる
-- ----------------------------------
-- SECURITY DEFINER 関数は search_path を固定しておく（Supabase推奨）
CREATE OR REPLACE FUNCTION public.increment_likes(post_id UUID)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  UPDATE public.posts SET likes = likes + 1 WHERE id = increment_likes.post_id;
$$;

CREATE OR REPLACE FUNCTION public.increment_comment_likes(comment_id UUID)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  UPDATE public.comments SET likes = likes + 1 WHERE id = increment_comment_likes.comment_id;
$$;

REVOKE EXECUTE ON FUNCTION public.increment_likes(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.increment_comment_likes(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_likes(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_comment_likes(UUID) TO anon, authenticated;

-- ----------------------------------
-- 5. 画像アップロードの制限
-- ----------------------------------
-- 5MBまで・一般的な画像形式のみ（SVGはスクリプトを埋め込めるので除外）
UPDATE storage.buckets
SET file_size_limit = 5 * 1024 * 1024,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
WHERE id = 'post-images';

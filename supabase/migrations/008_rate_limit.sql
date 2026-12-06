-- ==================================
-- 連続投稿の制限（スパム対策）
-- Supabaseの「SQL Editor」に貼り付けて実行してください
-- （007_security_hardening.sql を実行してから実行してください）
-- （何度実行しても大丈夫なように書いてあります）
-- ==================================
--
-- しくみ：
--   投稿・コメントが保存される直前に、同じIPアドレスからの最近の書き込みを数え、
--   多すぎたら保存を拒否する。データベース側で判定するので、
--   画面を通さずにAPIを直接叩かれても止められる。
--
-- 制限の値を変えたいときは、下の check_rate_limit 関数の
-- 「制限の設定」の部分の数字を書き換えて、このファイルを再実行する。

-- ----------------------------------
-- 1. 書き込み記録を保存する非公開の場所
-- ----------------------------------
-- private スキーマはSupabaseのAPIに公開されないので、ブラウザからは見えない
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

-- IPアドレスはそのまま保存せず、秘密の値（ソルト）を混ぜたハッシュにする
CREATE TABLE IF NOT EXISTS private.settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
INSERT INTO private.settings (key, value)
VALUES ('ip_salt', encode(sha256(convert_to(gen_random_uuid()::text || clock_timestamp()::text, 'UTF8')), 'hex'))
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS private.write_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind TEXT NOT NULL,          -- 'post' または 'comment'
  ip_hash TEXT NOT NULL,
  body_hash TEXT NOT NULL,     -- 同じ内容の連投を見つけるため
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS write_log_lookup ON private.write_log (ip_hash, kind, created_at DESC);
CREATE INDEX IF NOT EXISTS write_log_created ON private.write_log (created_at);

-- ----------------------------------
-- 2. 投稿者のIPアドレスを取り出す
-- ----------------------------------
CREATE OR REPLACE FUNCTION private.client_ip_hash()
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
DECLARE
  headers JSON;
  ip TEXT;
BEGIN
  headers := NULLIF(current_setting('request.headers', true), '')::json;
  ip := COALESCE(
    headers ->> 'cf-connecting-ip',
    headers ->> 'x-real-ip',
    btrim(split_part(headers ->> 'x-forwarded-for', ',', 1))
  );
  -- IPが取れないとき（SQL Editorからの直接実行など）は、まとめて1人として扱う
  ip := COALESCE(NULLIF(ip, ''), 'unknown');

  RETURN encode(sha256(convert_to(
    ip || (SELECT value FROM private.settings WHERE key = 'ip_salt'),
    'UTF8')), 'hex');
END;
$$;

-- ----------------------------------
-- 3. 制限チェック本体
-- ----------------------------------
-- 制限に引っかかったら、エラーコード SB429 で日本語のメッセージを返す
-- （画面側はこのコードを見て、メッセージをそのまま表示する）
CREATE OR REPLACE FUNCTION private.check_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  -- ===== 制限の設定 =====
  -- 投稿：60秒に1件まで、1時間に5件まで
  post_interval   CONSTANT INTERVAL := '60 seconds';
  post_per_hour   CONSTANT INT := 5;
  -- コメント：10秒に1件まで、1時間に60件まで（試合実況で多めに書けるように）
  comment_interval CONSTANT INTERVAL := '10 seconds';
  comment_per_hour CONSTANT INT := 60;
  -- 同じ内容は、この時間内に2回書き込めない
  duplicate_window CONSTANT INTERVAL := '1 hour';
  -- ======================

  kind_name TEXT := CASE TG_TABLE_NAME WHEN 'posts' THEN 'post' ELSE 'comment' END;
  label TEXT := CASE TG_TABLE_NAME WHEN 'posts' THEN '投稿' ELSE 'コメント' END;
  min_interval INTERVAL := CASE TG_TABLE_NAME WHEN 'posts' THEN post_interval ELSE comment_interval END;
  hourly_limit INT := CASE TG_TABLE_NAME WHEN 'posts' THEN post_per_hour ELSE comment_per_hour END;
  my_ip TEXT := private.client_ip_hash();
  my_body TEXT := md5(lower(regexp_replace(NEW.body, '\s+', '', 'g')));
  last_at TIMESTAMPTZ;
  recent_count INT;
  wait_seconds INT;
BEGIN
  -- 同じIPからの同時送信が重なってもすり抜けないように、IPごとに順番待ちさせる
  PERFORM pg_advisory_xact_lock(hashtext(my_ip || kind_name));

  SELECT max(created_at), count(*) INTO last_at, recent_count
  FROM private.write_log
  WHERE ip_hash = my_ip AND kind = kind_name AND created_at > now() - INTERVAL '1 hour';

  IF last_at IS NOT NULL AND last_at > now() - min_interval THEN
    wait_seconds := GREATEST(1, ceil(extract(epoch FROM (last_at + min_interval - now())))::int);
    RAISE EXCEPTION '連続で%はできません。あと%秒待ってからもう一度お試しください', label, wait_seconds
      USING ERRCODE = 'SB429';
  END IF;

  IF recent_count >= hourly_limit THEN
    RAISE EXCEPTION '%の上限（1時間に%件）に達しました。しばらく時間をおいてからお試しください', label, hourly_limit
      USING ERRCODE = 'SB429';
  END IF;

  IF EXISTS (
    SELECT 1 FROM private.write_log
    WHERE ip_hash = my_ip AND kind = kind_name AND body_hash = my_body
      AND created_at > now() - duplicate_window
  ) THEN
    RAISE EXCEPTION '同じ内容の%がすでに送信されています', label
      USING ERRCODE = 'SB429';
  END IF;

  INSERT INTO private.write_log (kind, ip_hash, body_hash)
  VALUES (kind_name, my_ip, my_body);

  -- 1日より古い記録は不要なので掃除する
  DELETE FROM private.write_log WHERE created_at < now() - INTERVAL '1 day';

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.check_rate_limit() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.client_ip_hash() FROM PUBLIC;

DROP TRIGGER IF EXISTS posts_rate_limit ON posts;
CREATE TRIGGER posts_rate_limit
  BEFORE INSERT ON posts
  FOR EACH ROW EXECUTE FUNCTION private.check_rate_limit();

DROP TRIGGER IF EXISTS comments_rate_limit ON comments;
CREATE TRIGGER comments_rate_limit
  BEFORE INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION private.check_rate_limit();

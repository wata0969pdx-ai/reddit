// 画像アップロードの共通設定
// supabase/migrations/006_security_hardening.sql のバケット設定と揃えておくこと

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024 // 5MB

// 拡張子はユーザーのファイル名ではなく、ファイルの種類（MIMEタイプ）から決める
const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
}

export const IMAGE_ACCEPT = Object.keys(IMAGE_EXTENSIONS).join(',')

// 問題があればエラーメッセージを、問題なければ null を返す
export function validateImage(file: File): string | null {
  if (!(file.type in IMAGE_EXTENSIONS)) {
    return 'JPEG・PNG・GIF・WebP の画像を選択してください'
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return '画像サイズは5MB以内にしてください'
  }
  return null
}

export function imageFileName(file: File): string {
  return `${crypto.randomUUID()}.${IMAGE_EXTENSIONS[file.type]}`
}

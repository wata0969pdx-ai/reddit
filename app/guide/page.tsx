import Link from 'next/link'

export const metadata = {
  title: '使い方 - サカボード',
  description: 'サカボードの使い方とルールの説明',
}

export default function GuidePage() {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6 space-y-8">
        <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <span>📖</span> 使い方
        </h1>

        {/* 基本の使い方 */}
        <section className="space-y-3">
          <h2 className="font-bold text-gray-700">かんたん3ステップ</h2>
          <ol className="space-y-3">
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-green-600 text-white text-sm font-bold flex items-center justify-center">1</span>
              <p className="text-sm text-gray-600 leading-relaxed">
                気になるトピックを<span className="font-semibold">タップ</span>すると、スレッド（コメント一覧）が開きます。
              </p>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-green-600 text-white text-sm font-bold flex items-center justify-center">2</span>
              <p className="text-sm text-gray-600 leading-relaxed">
                スレッドの下部からコメントを投稿できます。コメントには画像も添付できます。
              </p>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-green-600 text-white text-sm font-bold flex items-center justify-center">3</span>
              <p className="text-sm text-gray-600 leading-relaxed">
                右上の<span className="font-semibold">ペンのアイコン</span>から、新しいトピックを立てられます。
              </p>
            </li>
          </ol>
        </section>

        {/* 並べ替えの説明 */}
        <section className="space-y-3">
          <h2 className="font-bold text-gray-700">トピックの並べ替え</h2>
          <ul className="space-y-2 text-sm text-gray-600">
            <li><span className="font-semibold text-green-700">新着順</span>：新しく投稿されたトピック順</li>
            <li><span className="font-semibold text-green-700">人気順</span>：今盛り上がっているトピック順（新しくて評価が高いものが上）</li>
            <li><span className="font-semibold text-green-700">コメント数</span>：コメントが多い盛り上がっているトピック順</li>
            <li><span className="font-semibold text-green-700">さがす</span>：キーワード検索・カテゴリーで絞り込み</li>
          </ul>
        </section>

        {/* コメントの便利機能 */}
        <section className="space-y-3">
          <h2 className="font-bold text-gray-700">コメントの便利機能</h2>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>・各コメントの「返信する」から、特定のコメントに返信できます。</li>
            <li>・本文に <span className="font-mono font-semibold">&gt;&gt;番号</span> と書くと、そのコメントへのリンクになります（例：&gt;&gt;2）。</li>
            <li>・投稿やコメントは「＋」「−」で評価できます（1人1票。もう一度押すと取り消し）。</li>
            <li>・クラブ別の板があります。トップの「クラブ別の板」から選べます。</li>
          </ul>
        </section>

        {/* ルール */}
        <section className="space-y-3">
          <h2 className="font-bold text-gray-700">みんなのルール</h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-gray-600 leading-relaxed">
            <li>誹謗中傷・暴言はやめましょう</li>
            <li>相手の意見を尊重しましょう</li>
            <li>サッカーを楽しみましょう ⚽</li>
          </ol>
        </section>

        <div className="pt-2">
          <Link href="/" className="inline-block text-sm font-semibold text-green-700 hover:underline">
            ← トップにもどる
          </Link>
        </div>
      </div>
    </div>
  )
}

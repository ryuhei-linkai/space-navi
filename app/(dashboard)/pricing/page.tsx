import { checkoutAction } from '@/lib/payments/actions';
import { Check, Sparkles, Users, Building2 } from 'lucide-react';
import { getStripePrices, getStripeProducts } from '@/lib/payments/stripe';
import { SubmitButton } from './submit-button';
import Link from 'next/link';

// 動的ページとして設定（ビルド時の静的生成をスキップ）
export const dynamic = 'force-dynamic';
// Prices are fresh for one hour max
export const revalidate = 3600;

export default async function PricingPage() {
  const [prices, products] = await Promise.all([
    getStripePrices(),
    getStripeProducts(),
  ]);

  const basePlan = products.find((product) => product.name === 'Base');
  const plusPlan = products.find((product) => product.name === 'Plus');

  const basePrice = prices.find((price) => price.productId === basePlan?.id);
  const plusPrice = prices.find((price) => price.productId === plusPlan?.id);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 bg-white">
      {/* ヘッダー */}
      <div className="text-center mb-16">
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
          シンプルで透明性の高い料金体系
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          あなたに最適なプランを選んでください。いつでもアップグレード・ダウングレード可能です。
        </p>
      </div>

      {/* 個人向けプラン */}
      <div className="mb-16">
        <div className="flex items-center justify-center mb-8">
          <Users className="h-6 w-6 text-black mr-2" />
          <h2 className="text-2xl font-bold text-gray-900">個人向けプラン</h2>
        </div>
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* 無料プラン */}
          <div className="border-2 border-gray-200 rounded-2xl p-8 bg-white hover:shadow-lg transition-shadow">
            <div className="flex items-center mb-4">
              <Sparkles className="h-6 w-6 text-gray-600 mr-2" />
              <h3 className="text-2xl font-bold text-gray-900">フリープラン</h3>
            </div>
            <p className="text-gray-600 mb-6">まずは試してみたい方に</p>
            <p className="text-4xl font-bold text-gray-900 mb-2">
              ¥0
              <span className="text-xl font-normal text-gray-600"> / 月</span>
            </p>
            <p className="text-sm text-gray-500 mb-6">ずっと無料</p>
            <ul className="space-y-4 mb-8">
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">月間10時間のAI実行時間</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">基本的なヒアリング機能</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">プロンプト自動生成</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">公開ユースケース閲覧</span>
              </li>
            </ul>
            <Link href="/sign-up">
              <button className="w-full py-3 px-6 border-2 border-black text-black rounded-full font-semibold hover:bg-gray-50 transition-colors">
                今すぐ始める
              </button>
            </Link>
          </div>

          {/* 個人プラン */}
          <div className="border-2 border-black rounded-2xl p-8 bg-white shadow-lg relative">
            <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
              <span className="bg-black text-white px-4 py-1 rounded-full text-sm font-semibold">
                人気
              </span>
            </div>
            <div className="flex items-center mb-4">
              <Sparkles className="h-6 w-6 text-black mr-2" />
              <h3 className="text-2xl font-bold text-gray-900">個人プラン</h3>
            </div>
            <p className="text-gray-600 mb-6">本格的に使いたい方に</p>
            <p className="text-4xl font-bold text-gray-900 mb-2">
              ¥1,980
              <span className="text-xl font-normal text-gray-600"> / 月</span>
            </p>
            <p className="text-sm text-gray-500 mb-6">クレジットカード登録不要</p>
            <ul className="space-y-4 mb-8">
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">フリープランの全機能</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">無制限のAI実行時間</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">エージェントモード（非同期実行）</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">プライベートユースケース保存</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">優先サポート</span>
              </li>
            </ul>
            <form action={checkoutAction}>
              <input type="hidden" name="priceId" value={basePrice?.id} />
              <SubmitButton />
            </form>
          </div>
        </div>
      </div>

      {/* ビジネス向けプラン */}
      <div className="mb-16">
        <div className="flex items-center justify-center mb-8">
          <Building2 className="h-6 w-6 text-black mr-2" />
          <h2 className="text-2xl font-bold text-gray-900">ビジネス向けプラン</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* スタータープラン */}
          <div className="border-2 border-gray-200 rounded-2xl p-8 bg-white hover:shadow-lg transition-shadow">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">スタータープラン</h3>
            <p className="text-gray-600 mb-6">小規模チーム向け</p>
            <p className="text-4xl font-bold text-gray-900 mb-2">
              ¥30,000
              <span className="text-xl font-normal text-gray-600"> / 月</span>
            </p>
            <p className="text-sm text-gray-500 mb-6">最大20ユーザー</p>
            <ul className="space-y-4 mb-8">
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">個人プランの全機能</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">チーム共有機能</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">管理者ダッシュボード</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">利用状況レポート</span>
              </li>
            </ul>
            <button className="w-full py-3 px-6 border-2 border-black text-black rounded-full font-semibold hover:bg-gray-50 transition-colors">
              お問い合わせ
            </button>
          </div>

          {/* ビジネスプラン */}
          <div className="border-2 border-gray-200 rounded-2xl p-8 bg-white hover:shadow-lg transition-shadow">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">ビジネスプラン</h3>
            <p className="text-gray-600 mb-6">成長企業向け</p>
            <p className="text-4xl font-bold text-gray-900 mb-2">
              ¥100,000
              <span className="text-xl font-normal text-gray-600"> / 月</span>
            </p>
            <p className="text-sm text-gray-500 mb-6">最大100ユーザー</p>
            <ul className="space-y-4 mb-8">
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">スタータープランの全機能</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">SSO/SAML対応</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">専任サポート担当</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">カスタムインテグレーション</span>
              </li>
            </ul>
            <button className="w-full py-3 px-6 border-2 border-black text-black rounded-full font-semibold hover:bg-gray-50 transition-colors">
              お問い合わせ
            </button>
          </div>

          {/* エンタープライズプラン */}
          <div className="border-2 border-gray-200 rounded-2xl p-8 bg-white hover:shadow-lg transition-shadow">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">エンタープライズ</h3>
            <p className="text-gray-600 mb-6">大企業向け</p>
            <p className="text-4xl font-bold text-gray-900 mb-2">
              カスタム
            </p>
            <p className="text-sm text-gray-500 mb-6">無制限ユーザー</p>
            <ul className="space-y-4 mb-8">
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">ビジネスプランの全機能</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">専用環境の構築</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">SLA保証</span>
              </li>
              <li className="flex items-start">
                <Check className="h-5 w-5 text-black mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">オンボーディング支援</span>
              </li>
            </ul>
            <button className="w-full py-3 px-6 bg-black text-white rounded-full font-semibold hover:bg-gray-800 transition-colors">
              営業に相談
            </button>
          </div>
        </div>
      </div>

      {/* よくある質問 */}
      <div className="max-w-3xl mx-auto mt-16">
        <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
          料金に関するよくある質問
        </h2>
        <div className="space-y-6">
          <div className="border-b border-gray-200 pb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              無料プランでどこまで使えますか？
            </h3>
            <p className="text-gray-600">
              基本的なヒアリング機能とプロンプト生成機能は無料でご利用いただけます。月間10時間までのAI実行時間が含まれています。
            </p>
          </div>
          <div className="border-b border-gray-200 pb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              プランの変更はいつでもできますか？
            </h3>
            <p className="text-gray-600">
              はい。いつでもアップグレード・ダウングレードが可能です。変更は次の請求サイクルから適用されます。
            </p>
          </div>
          <div className="border-b border-gray-200 pb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              返金保証はありますか？
            </h3>
            <p className="text-gray-600">
              はい。ご満足いただけない場合、30日以内であれば全額返金いたします。
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

function PricingCard({
  name,
  price,
  interval,
  trialDays,
  features,
  priceId,
}: {
  name: string;
  price: number;
  interval: string;
  trialDays: number;
  features: string[];
  priceId?: string;
}) {
  return (
    <div className="pt-6">
      <h2 className="text-2xl font-medium text-gray-900 mb-2">{name}</h2>
      <p className="text-sm text-gray-600 mb-4">
        with {trialDays} day free trial
      </p>
      <p className="text-4xl font-medium text-gray-900 mb-6">
        ${price / 100}{' '}
        <span className="text-xl font-normal text-gray-600">
          per user / {interval}
        </span>
      </p>
      <ul className="space-y-4 mb-8">
        {features.map((feature, index) => (
          <li key={index} className="flex items-start">
            <Check className="h-5 w-5 text-black mr-2 mt-0.5 flex-shrink-0" />
            <span className="text-gray-700">{feature}</span>
          </li>
        ))}
      </ul>
      <form action={checkoutAction}>
        <input type="hidden" name="priceId" value={priceId} />
        <SubmitButton />
      </form>
    </div>
  );
}

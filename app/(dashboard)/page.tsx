'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { 
  Sparkles, 
  ArrowRight, 
  MessageSquare, 
  Lightbulb,
  FileText,
  CheckCircle2,
  Brain,
  Users,
  Shield,
  Zap,
  ChevronDown
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import useSWR from 'swr';
import { User } from '@/lib/db/schema';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function HomePage() {
  const router = useRouter();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const { data: user, isLoading } = useSWR<User>('/api/user', fetcher);

  // ログイン済みの場合は /start にリダイレクト
  useEffect(() => {
    if (!isLoading && user) {
      router.push('/start');
    }
  }, [user, isLoading, router]);

  return (
    <main className="bg-white">
      {/* 1. ヒーローセクション */}
      <section className="relative overflow-hidden" style={{ backgroundColor: '#f9f8f7' }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 text-center">
          <div className="mb-8 inline-flex items-center justify-center">
            <div className="w-20 h-20">
              <Image 
                src="/images/nabi.png" 
                alt="NAVI" 
                width={80} 
                height={80}
                className="w-full h-full object-contain"
              />
            </div>
          </div>
          
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold text-gray-900 tracking-tight mb-6">
            迷わない、AI活用の道標。
          </h1>
          
          <p className="text-xl sm:text-2xl text-gray-700 max-w-3xl mx-auto mb-4">
            どのAIツールを、どう使えばいいか
          </p>
          <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto mb-12">
            あなた専任のAI相談役が、最適解を教えます。
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/sign-up">
              <button 
                className="px-10 py-4 text-lg font-semibold text-white rounded-full transition-all relative overflow-hidden group"
                style={{
                  background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)',
                }}
              >
                <div 
                  className="absolute inset-0 opacity-30 group-hover:opacity-50 transition-opacity"
                  style={{
                    background: 'linear-gradient(to bottom, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.1) 100%)',
                  }}
                />
                <span className="relative z-10 flex items-center">
                  今すぐ無料で始める
                  <ArrowRight className="ml-2 h-5 w-5" />
                </span>
              </button>
            </Link>
          </div>
          <p className="mt-6 text-sm text-gray-600">3分で登録完了</p>
        </div>
      </section>

      {/* 2. 課題共感セクション */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 text-center mb-16">
            こんなことで悩んでいませんか？
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {/* 悩み1 */}
            <div className="bg-white border border-gray-200 rounded-2xl p-10 hover:border-gray-400 transition-colors relative overflow-hidden">
              {/* 左側のポラリスブルーライン */}
              <div className="absolute top-0 left-0 bottom-0 w-1.5 rounded-l-2xl" style={{ background: 'linear-gradient(180deg, #0080FF 0%, #4DA8FF 100%)' }} />
              
              <h3 className="text-2xl font-bold text-gray-900 mb-4 leading-tight pl-4">
                忙しくて、<br />
                AI情報をキャッチアップできない
              </h3>
              <p className="text-base text-gray-600 pl-4">
                毎日新しいツールが出るのに、調べて比較する時間がない
              </p>
            </div>
            
            {/* 悩み2 */}
            <div className="bg-white border border-gray-200 rounded-2xl p-10 hover:border-gray-400 transition-colors relative overflow-hidden">
              {/* 左側のポラリスブルーライン */}
              <div className="absolute top-0 left-0 bottom-0 w-1.5 rounded-l-2xl" style={{ background: 'linear-gradient(180deg, #0080FF 0%, #4DA8FF 100%)' }} />
              
              <h3 className="text-2xl font-bold text-gray-900 mb-4 leading-tight pl-4">
                どのツールを使えばいいか、<br />
                分からない
              </h3>
              <p className="text-base text-gray-600 pl-4">
                ChatGPT、Claude、Gemini...選択肢が多すぎて決められない
              </p>
            </div>
            
            {/* 悩み3 */}
            <div className="bg-white border border-gray-200 rounded-2xl p-10 hover:border-gray-400 transition-colors relative overflow-hidden">
              {/* 左側のポラリスブルーライン */}
              <div className="absolute top-0 left-0 bottom-0 w-1.5 rounded-l-2xl" style={{ background: 'linear-gradient(180deg, #0080FF 0%, #4DA8FF 100%)' }} />
              
              <h3 className="text-2xl font-bold text-gray-900 mb-4 leading-tight pl-4">
                実際にどう使えばいいか、<br />
                イメージがわかない
              </h3>
              <p className="text-base text-gray-600 pl-4">
                やりたいことは決まっているのに、具体的な手順が見えない
              </p>
            </div>
          </div>
          
          {/* 解決メッセージ */}
          <div className="text-center mt-16">
            <div className="inline-block relative">
              <div className="absolute -left-4 top-1/2 -translate-y-1/2 w-12 h-0.5" style={{ backgroundColor: '#0080FF' }} />
              <div className="px-8 py-4">
                <p className="text-2xl font-bold text-gray-900">
                  そのモヤモヤ、NAVIが解決します
                </p>
              </div>
              <div className="absolute -right-4 top-1/2 -translate-y-1/2 w-12 h-0.5" style={{ backgroundColor: '#0080FF' }} />
            </div>
          </div>
        </div>
      </section>

      {/* 3. NAVIの解決策 */}
      <section className="py-20" style={{ backgroundColor: '#f9f8f7' }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              NAVIは、あなた専任のAI相談役
            </h2>
            <p className="text-xl text-gray-700">
              「迷ったらここを見る」。それがNAVIです。
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {/* 価値提案1 */}
            <div className="bg-white border-2 border-gray-200 rounded-2xl p-8 hover:border-blue-400 transition-colors">
              <div className="w-14 h-14 rounded-full flex items-center justify-center mb-6" style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}>
                <Brain className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                常に最新情報が整備されている
              </h3>
              <p className="text-gray-600 leading-relaxed">
                膨大な情報から取捨選択する必要なし。最新のAIツールとユースケースが常に更新され、整理されています。
              </p>
            </div>
            
            {/* 価値提案2 */}
            <div className="bg-white border-2 border-gray-200 rounded-2xl p-8 hover:border-blue-400 transition-colors">
              <div className="w-14 h-14 rounded-full flex items-center justify-center mb-6" style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}>
                <Users className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                AIコンサルタントが無料で
              </h3>
              <p className="text-gray-600 leading-relaxed">
                ヒアリング→現状理解→最適なツール提案。コンサルがやることを、AIが無料でやってくれます。
              </p>
            </div>
            
            {/* 価値提案3 */}
            <div className="bg-white border-2 border-gray-200 rounded-2xl p-8 hover:border-blue-400 transition-colors">
              <div className="w-14 h-14 rounded-full flex items-center justify-center mb-6" style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}>
                <Zap className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                ワークフローで迷わず実行
              </h3>
              <p className="text-gray-600 leading-relaxed">
                「イメージがわかない」を解消。視覚化されたステップで、何をどう進めればいいか一目瞭然。
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 3ステップ体験 */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 text-center mb-16">
            NAVIの使い方は、たった3ステップ
          </h2>
          
          <div className="space-y-12">
            {/* STEP 1 */}
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1">
                <div className="inline-block px-4 py-2 rounded-full text-sm font-semibold mb-4 text-white" style={{
                  background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)',
                }}>
                  STEP 1
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">相談する</h3>
                <p className="text-gray-700 text-lg mb-4">
                  「営業資料をAIで作りたい」
                </p>
                <p className="text-gray-600">
                  曖昧な相談でOK。NAVIがヒアリングしながら、あなたの状況を理解します。
                </p>
              </div>
              <div className="flex-1">
                <div className="bg-gray-50 border border-gray-300 rounded-2xl p-8">
                  <MessageSquare className="h-12 w-12 text-gray-700 mb-4" />
                  <p className="text-gray-600">「何を、どうしたいですか？」</p>
                </div>
              </div>
            </div>
            
            {/* STEP 2 */}
            <div className="flex flex-col md:flex-row-reverse items-center gap-8">
              <div className="flex-1">
                <div className="inline-block px-4 py-2 rounded-full text-sm font-semibold mb-4 text-white" style={{
                  background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)',
                }}>
                  STEP 2
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">提案される</h3>
                <p className="text-gray-700 text-lg mb-4">
                  最適なツール＋使い方＋ワークフロー
                </p>
                <p className="text-gray-600">
                  「あなたならChatGPT＋Canvaがおすすめ。こう進めましょう」と具体的に提案。
                </p>
              </div>
              <div className="flex-1">
                <div className="bg-gray-50 border border-gray-300 rounded-2xl p-8">
                  <Lightbulb className="h-12 w-12 text-gray-700 mb-4" />
                  <p className="text-gray-600">最適な道筋を提示...</p>
                </div>
              </div>
            </div>
            
            {/* STEP 3 */}
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1">
                <div className="inline-block px-4 py-2 rounded-full text-sm font-semibold mb-4 text-white" style={{
                  background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)',
                }}>
                  STEP 3
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">迷わず実行</h3>
                <p className="text-gray-700 text-lg mb-4">
                  ワークフローを見ながら、ステップを進める
                </p>
                <p className="text-gray-600">
                  視覚化された手順があるから、「次に何をすればいいか」で迷いません。
                </p>
              </div>
              <div className="flex-1">
                <div className="bg-gray-50 border border-gray-300 rounded-2xl p-8">
                  <Zap className="h-12 w-12 text-gray-700 mb-4" />
                  <p className="text-gray-600">明確な道筋で実行...</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="text-center mt-16">
            <Link href="/sign-up">
              <button 
                className="px-10 py-4 text-lg font-semibold text-white rounded-full transition-all relative overflow-hidden group"
                style={{
                  background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)',
                }}
              >
                <div 
                  className="absolute inset-0 opacity-30 group-hover:opacity-50 transition-opacity"
                  style={{
                    background: 'linear-gradient(to bottom, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.1) 100%)',
                  }}
                />
                <span className="relative z-10 flex items-center">
                  まずは無料で体験してみる
                  <ArrowRight className="ml-2 h-5 w-5" />
                </span>
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* 5. 実現できること（ユースケース） */}
      <section className="py-20" style={{ backgroundColor: '#f9f8f7' }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 text-center mb-6">
            「迷ったらNAVIを見る」
          </h2>
          <p className="text-xl text-gray-600 text-center mb-16 max-w-3xl mx-auto">
            常に最新のツールとユースケースが整備されているから、<br />
            情報収集の時間をゼロにできます。
          </p>
          
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-8 hover:border-gray-400 transition-colors">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="h-10 w-10" style={{ color: '#0080FF' }} />
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">営業</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                「提案資料、AIで作れる？」
              </h3>
              <p className="text-gray-600 mb-4">
                → ChatGPT + Canva の組み合わせで30分で完成。ステップも全部提示。
              </p>
              <div className="text-sm text-gray-500">
                ✓ 使うツール　✓ 手順　✓ プロンプト例
              </div>
            </div>
            
            <div className="bg-white border border-gray-200 rounded-2xl p-8 hover:border-gray-400 transition-colors">
              <div className="flex items-center gap-2 mb-4">
                <MessageSquare className="h-10 w-10" style={{ color: '#0080FF' }} />
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">人事</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                「採用業務、効率化したい」
              </h3>
              <p className="text-gray-600 mb-4">
                → Notion AI + ChatGPT で書類選考を半自動化。やり方を完全ガイド。
              </p>
              <div className="text-sm text-gray-500">
                ✓ 使うツール　✓ 手順　✓ 成功事例
              </div>
            </div>
            
            <div className="bg-white border border-gray-200 rounded-2xl p-8 hover:border-gray-400 transition-colors">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="h-10 w-10" style={{ color: '#0080FF' }} />
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">企画</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                「市場調査、時間かかる...」
              </h3>
              <p className="text-gray-600 mb-4">
                → Perplexity + Claude で1時間で完了。調査フローも自動生成。
              </p>
              <div className="text-sm text-gray-500">
                ✓ 使うツール　✓ 手順　✓ テンプレート
              </div>
            </div>
          </div>
          
          <div className="text-center mt-12">
            <Link href="/use-cases">
              <button className="px-6 py-2 border border-gray-300 rounded-full text-gray-700 hover:border-gray-500 transition-colors">
                100以上のユースケースを見る
                <ArrowRight className="ml-2 h-4 w-4 inline" />
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* 6. NAVIが選ばれる理由 */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 text-center mb-6">
            なぜNAVIなのか？
          </h2>
          <p className="text-xl text-gray-600 text-center mb-16 max-w-3xl mx-auto">
            他のAIツールとの、決定的な違い
          </p>
          
          <div className="space-y-8 max-w-4xl mx-auto">
            {/* 理由1 */}
            <div className="bg-gradient-to-r from-blue-50 to-white border border-gray-200 rounded-2xl p-8">
              <div className="flex items-start gap-6">
                <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}>
                  <Sparkles className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">
                    情報収集の時間がゼロになる
                  </h3>
                  <p className="text-gray-700 leading-relaxed mb-4">
                    毎日膨大なAI情報が流れてくる中、「どれを使えばいいか」の判断だけで疲れていませんか？
                  </p>
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <p className="text-gray-900 font-semibold mb-2">NAVIなら：</p>
                    <p className="text-gray-600">
                      最新のツール情報とユースケースが<span className="font-bold text-gray-900">常に整備済み</span>。自分で調べる必要なし。「迷ったらNAVIを開く」だけ。
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* 理由2 */}
            <div className="bg-gradient-to-r from-blue-50 to-white border border-gray-200 rounded-2xl p-8">
              <div className="flex items-start gap-6">
                <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}>
                  <Users className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">
                    コンサル級の提案が、無料で
                  </h3>
                  <p className="text-gray-700 leading-relaxed mb-4">
                    通常、AIコンサルに相談すると数十万円〜。でもNAVIなら、ヒアリング→現状理解→最適ツール提案まで全部無料。
                  </p>
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <p className="text-gray-900 font-semibold mb-2">NAVIなら：</p>
                    <p className="text-gray-600">
                      あなたの業務・環境に合わせた<span className="font-bold text-gray-900">パーソナライズ提案</span>。「この状況ならこのツール」を的確に教えてくれる相談役。
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* 理由3 */}
            <div className="bg-gradient-to-r from-blue-50 to-white border border-gray-200 rounded-2xl p-8">
              <div className="flex items-start gap-6">
                <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}>
                  <Zap className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">
                    「イメージがわかない」を解消
                  </h3>
                  <p className="text-gray-700 leading-relaxed mb-4">
                    「AIを使いたいけど、具体的にどう進めればいいかイメージできない」という悩み、ありませんか？
                  </p>
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <p className="text-gray-900 font-semibold mb-2">NAVIなら：</p>
                    <p className="text-gray-600">
                      <span className="font-bold text-gray-900">ワークフローで視覚化</span>。「次に何をすればいいか」が一目瞭然。もう迷いません。
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. 始め方（CTA強化） */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 text-center mb-12">
            今すぐ始められます
          </h2>
          
          <div className="bg-gray-50 border border-gray-200 rounded-3xl p-8 md:p-12">
            <div className="space-y-4 mb-8">
              <div className="flex items-center">
                <CheckCircle2 className="h-6 w-6 mr-3" style={{ color: '#0080FF' }} />
                <p className="text-lg text-gray-900">無料プランでずっと使える</p>
              </div>
              <div className="flex items-center">
                <CheckCircle2 className="h-6 w-6 mr-3" style={{ color: '#0080FF' }} />
                <p className="text-lg text-gray-900">クレジットカード登録不要</p>
              </div>
              <div className="flex items-center">
                <CheckCircle2 className="h-6 w-6 mr-3" style={{ color: '#0080FF' }} />
                <p className="text-lg text-gray-900">3分で登録完了</p>
              </div>
            </div>
            
            <div className="text-center">
              <Link href="/sign-up">
                <button 
                  className="px-12 py-4 text-lg font-semibold text-white rounded-full transition-all relative overflow-hidden group w-full sm:w-auto"
                  style={{
                    background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)',
                  }}
                >
                  <div 
                    className="absolute inset-0 opacity-30 group-hover:opacity-50 transition-opacity"
                    style={{
                      background: 'linear-gradient(to bottom, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.1) 100%)',
                    }}
                  />
                  <span className="relative z-10 flex items-center justify-center">
                    無料で始める
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </span>
                </button>
              </Link>
              <p className="mt-4 text-sm text-gray-600">登録後すぐに使い始められます</p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. よくある質問 */}
      <section className="py-20" style={{ backgroundColor: '#f9f8f7' }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 text-center mb-16">
            よくある質問
          </h2>
          
          <div className="space-y-3">
            {[
              {
                q: "NAVIと他のAIツールの違いは？",
                a: "NAVIは「どのツールを使えばいいか教えてくれる相談役」です。ChatGPTやClaudeは直接タスクをこなすツールですが、NAVIは「あなたの状況なら、このツールをこう使うといいですよ」と道標を示します。"
              },
              {
                q: "本当に無料で使えますか？",
                a: "はい。基本機能（ヒアリング、ツール提案、ワークフロー生成、ユースケース閲覧）はすべて無料です。有料プランでは生成回数の制限解除や優先サポートをご提供します。"
              },
              {
                q: "AIの知識がなくても大丈夫？",
                a: "もちろんです。NAVIは「AIに何を頼めばいいかわからない人」のためのサービスです。対話形式で答えるだけで、NAVIがあなたに最適なツールと使い方を教えてくれます。"
              },
              {
                q: "情報は常に最新ですか？",
                a: "はい。AIツール広場とユースケース広場は定期的に更新され、常に最新の情報が整備されています。新しいツールが出たらすぐにNAVIで確認できます。"
              }
            ].map((faq, index) => (
              <div 
                key={index} 
                className="bg-white border border-gray-200 rounded-2xl cursor-pointer hover:border-gray-400 transition-colors"
                onClick={() => setOpenFaq(openFaq === index ? null : index)}
              >
                <div className="p-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-gray-900 flex-1">
                      {faq.q}
                    </h3>
                    <ChevronDown 
                      className={`h-5 w-5 text-gray-500 transition-transform ${
                        openFaq === index ? 'transform rotate-180' : ''
                      }`} 
                    />
                  </div>
                  {openFaq === index && (
                    <p className="mt-4 text-gray-600">{faq.a}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. 最終CTA */}
      <section className="py-24 bg-black text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-5xl font-bold mb-6">
            もう、AI選びで迷わない。
            <br />
            あなた専任の相談役、今日から。
          </h2>
          
          <p className="text-xl text-gray-300 mb-10 max-w-2xl mx-auto">
            「迷ったらNAVIを見る」習慣を、今日から始めませんか？
          </p>
          
          <Link href="/sign-up">
            <button 
              className="px-12 py-4 text-lg font-semibold text-black rounded-full transition-all relative overflow-hidden group mt-8"
              style={{
                background: 'linear-gradient(135deg, #FFFFFF 0%, #4DA8FF 100%)',
              }}
            >
              <div 
                className="absolute inset-0 opacity-30 group-hover:opacity-50 transition-opacity"
                style={{
                  background: 'linear-gradient(to bottom, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.1) 100%)',
                }}
              />
              <span className="relative z-10 flex items-center justify-center">
                無料でNAVIを始める
                <ArrowRight className="ml-2 h-5 w-5" />
              </span>
            </button>
          </Link>
          
          <p className="mt-8 text-gray-400">
            3分で登録完了　|　クレジットカード不要
          </p>
        </div>
      </section>
    </main>
  );
}

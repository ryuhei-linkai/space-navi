'use client';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Sparkles } from 'lucide-react';

export default function StartPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: '#f9f8f7' }}>
      <div className="max-w-5xl w-full space-y-12">
        {/* ヘッダー */}
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16">
              <Image 
                src="/images/nabi.png" 
                alt="NAVI" 
                width={64} 
                height={64}
                className="w-full h-full object-contain"
              />
            </div>
          </div>
          <h1 className="text-5xl font-bold text-gray-900">
            NAVIに何をお願いする？
          </h1>
        </div>

        {/* 選択カード */}
        <div className="grid md:grid-cols-2 gap-8">
          {/* NAVIモードカード */}
          <div
            className="relative h-80 rounded-2xl overflow-hidden cursor-pointer group hover:scale-105 transition-transform duration-300"
            onClick={() => router.push('/navi')}
          >
            {/* 背景画像（ポラリスブルーグラデーション） */}
            <div 
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)',
              }}
            />
            
            {/* アイコン（カード全体の背景） */}
            <div className="absolute inset-0 flex items-center justify-center opacity-20">
              <Image 
                src="/images/navi.png" 
                alt="NAVI" 
                width={300} 
                height={300}
                className="w-full h-full object-contain"
              />
            </div>
            
            {/* グラデーションオーバーレイ（白のモヤ） */}
            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/40 to-transparent" />
            
            {/* コンテンツ（テキストを前面に） */}
            <div className="relative h-full flex flex-col justify-end p-8 z-10">
              <div className="space-y-3">
                <h2 className="text-3xl font-bold text-gray-900">
                  NAVIモード
                </h2>
                <p className="text-lg text-gray-700">
                  何を頼めばいいか分からない
                </p>
                <p className="text-sm text-gray-600">
                  対話形式で「やりたいこと」を明確にします
                </p>
              </div>
            </div>

            {/* ホバー時のオーバーレイ */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-300 z-20" />
          </div>

          {/* TABIモードカード */}
          <div
            className="relative h-80 rounded-2xl overflow-hidden cursor-pointer group hover:scale-105 transition-transform duration-300"
            onClick={() => router.push('/chat')}
          >
            {/* 背景画像（グラデーション） */}
            <div 
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(135deg, #FF7722 0%, #FFB088 100%)',
              }}
            />
            
            {/* アイコン（カード全体の背景） */}
            <div className="absolute inset-0 flex items-center justify-center opacity-20">
              <Image 
                src="/images/tabi.png" 
                alt="TABI" 
                width={300} 
                height={300}
                className="w-full h-full object-contain"
              />
            </div>
            
            {/* グラデーションオーバーレイ */}
            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/40 to-transparent" />
            
            {/* コンテンツ（テキストを前面に） */}
            <div className="relative h-full flex flex-col justify-end p-8 z-10">
              <div className="space-y-3">
                <h2 className="text-3xl font-bold text-gray-900">
                  TABIモード
                </h2>
                <p className="text-lg text-gray-700">
                  すぐに相談したい
                </p>
                <p className="text-sm text-gray-600">
                  今すぐAIとチャットを開始します
                </p>
              </div>
            </div>

            {/* ホバー時のオーバーレイ */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-300 z-20" />
          </div>
        </div>
      </div>
    </div>
  );
}


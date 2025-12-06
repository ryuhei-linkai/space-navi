'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Check, Bell, Share2, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import useSWR from 'swr';
import type { ActionPlan } from '@/lib/agents/action-plan-types';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

function ActionPlanContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const workflowId = searchParams.get('workflowId');

  const [habitStarted, setHabitStarted] = useState(false);
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  const [shared, setShared] = useState(false);

  const { data, error, isLoading } = useSWR(
    workflowId ? `/api/workflows/${workflowId}` : null,
    fetcher
  );

  const actionPlans: ActionPlan[] = data?.workflow?.actionPlanData?.plans || [];

  const handleStartHabit = () => {
    setHabitStarted(true);
    setTimeout(() => {
      alert('習慣計画を開始しました！今日から実践していきましょう。');
    }, 100);
  };

  const handleEnableNotification = () => {
    setNotificationEnabled(true);
    setTimeout(() => {
      alert('通知設定を有効にしました！関連する情報が投稿されたら通知します。');
    }, 100);
  };

  const handleShare = () => {
    setShared(true);
    setTimeout(() => {
      alert('チームに共有しました！あなたのAI活用の宣言が他のメンバーにも届きます。');
    }, 100);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-blue-600" />
          <p className="text-sm text-gray-500">アクションプランを読み込んでいます...</p>
        </div>
      </div>
    );
  }

  if (error || !data?.workflow) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <p className="text-red-600">アクションプランの読み込みに失敗しました</p>
          <Button onClick={() => router.back()} className="mt-4">
            戻る
          </Button>
        </div>
      </div>
    );
  }

  if (actionPlans.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <p className="text-gray-600">アクションプランがまだ生成されていません</p>
          <Button onClick={() => router.back()} className="mt-4">
            戻る
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* ヘッダー */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            戻る
          </Button>
          
          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            今日から始めるアクションプラン
          </h1>
          <p className="text-gray-600">
            AI活用を習慣化するための3つのステップを用意しました
          </p>
        </div>

        {/* 3つのカード */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {actionPlans.map((plan, index) => {
            const isHabit = plan.type === 'habit';
            const isNotification = plan.type === 'notification';
            const isShare = plan.type === 'share';
            
            const isCompleted = 
              (isHabit && habitStarted) ||
              (isNotification && notificationEnabled) ||
              (isShare && shared);

            return (
              <Card
                key={plan.id}
                className="bg-gradient-to-br from-blue-50 via-white to-blue-50 border-blue-200 hover:shadow-xl transition-all duration-300 relative"
              >
                <CardContent className="p-6 flex flex-col h-full">
                  {/* アイコンとタイトル */}
                  <div className="flex items-start gap-3 mb-4">
                    <div 
                      className="p-3 rounded-lg shadow-md"
                      style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}
                    >
                      {isHabit && <Check className="h-6 w-6 text-white" />}
                      {isNotification && <Bell className="h-6 w-6 text-white" />}
                      {isShare && <Share2 className="h-6 w-6 text-white" />}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-blue-900 mb-1">
                        {plan.title}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {plan.description}
                      </p>
                    </div>
                  </div>

                  {/* アクション項目リスト */}
                  <div className="mb-6">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">
                      {isHabit && '具体的なアクション'}
                      {isNotification && '通知を受け取るメリット'}
                      {isShare && '共有するメリット'}
                    </h4>
                    <ul className="space-y-2">
                      {plan.actions.map((action, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* 追加情報 */}
                  {isHabit && plan.tools && plan.tools.length > 0 && (
                    <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                      <p className="text-xs font-semibold text-blue-900 mb-1">使用ツール</p>
                      <div className="flex flex-wrap gap-1">
                        {plan.tools.map((tool, i) => (
                          <span key={i} className="text-xs bg-white px-2 py-1 rounded border border-blue-200">
                            {tool}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {isNotification && plan.notificationTopics && plan.notificationTopics.length > 0 && (
                    <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                      <p className="text-xs font-semibold text-blue-900 mb-1">通知トピック</p>
                      <div className="flex flex-wrap gap-1">
                        {plan.notificationTopics.map((topic, i) => (
                          <span key={i} className="text-xs bg-white px-2 py-1 rounded border border-blue-200">
                            {topic}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {isShare && plan.shareMessage && (
                    <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                      <p className="text-xs font-semibold text-blue-900 mb-1">共有メッセージ</p>
                      <p className="text-xs text-gray-700 italic">
                        &quot;{plan.shareMessage}&quot;
                      </p>
                    </div>
                  )}

                  {/* アクションボタン（右下固定） */}
                  <div className="mt-auto flex justify-end">
                    {isHabit && (
                      <Button
                        onClick={handleStartHabit}
                        disabled={habitStarted}
                        className="text-white rounded-full px-6 shadow-md border-0"
                        style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}
                      >
                        {habitStarted ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 mr-2" />
                            開始しました
                          </>
                        ) : (
                          '習慣計画を開始'
                        )}
                      </Button>
                    )}

                    {isNotification && (
                      <Button
                        onClick={handleEnableNotification}
                        disabled={notificationEnabled}
                        className="text-white rounded-full px-6 shadow-md border-0"
                        style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}
                      >
                        {notificationEnabled ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 mr-2" />
                            有効にしました
                          </>
                        ) : (
                          <>
                            <Bell className="h-4 w-4 mr-2" />
                            通知をオンにする
                          </>
                        )}
                      </Button>
                    )}

                    {isShare && (
                      <Button
                        onClick={handleShare}
                        disabled={shared}
                        className="text-white rounded-full px-6 shadow-md border-0"
                        style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}
                      >
                        {shared ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 mr-2" />
                            共有しました
                          </>
                        ) : (
                          <>
                            <Share2 className="h-4 w-4 mr-2" />
                            チームに共有する
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* フッター */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-600 mb-4">
            これらのアクションを実践することで、AI活用が習慣化されます
          </p>
          <Button
            onClick={() => router.push('/my-flows')}
            variant="outline"
            className="rounded-full"
          >
            My Flowsに戻る
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ActionPlanPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <ActionPlanContent />
    </Suspense>
  );
}


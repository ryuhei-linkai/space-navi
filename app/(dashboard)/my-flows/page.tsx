'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Target, Trash2, Edit2, Calendar, Loader2 } from 'lucide-react';
import Link from 'next/link';
import useSWR, { mutate } from 'swr';
import { SavedWorkflow } from '@/lib/db/schema';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function MyFlowsPage() {
  const { data, error, isLoading } = useSWR<{ workflows: SavedWorkflow[] }>(
    '/api/workflows',
    fetcher
  );

  const workflows = data?.workflows || [];

  const handleDelete = async (id: number) => {
    if (!confirm('このワークフローを削除しますか？')) return;

    try {
      const response = await fetch(`/api/workflows/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('削除に失敗しました');

      mutate('/api/workflows');
    } catch (error) {
      console.error('Delete workflow error:', error);
      alert('削除に失敗しました');
    }
  };

  return (
    <section className="flex-1 p-4 lg:p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-lg lg:text-2xl font-medium">My Flows</h1>
        <Link href="/navi">
          <Button className="bg-black hover:bg-gray-800 text-white">
            <Plus className="mr-2 h-4 w-4" />
            新規作成 (NAVI)
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
        </div>
      ) : workflows.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="flex flex-col items-center gap-2">
              <Target className="h-12 w-12 text-gray-300" />
              <p className="text-gray-500 font-medium">保存されたワークフローはありません</p>
              <p className="text-sm text-gray-400 mb-4">
                NAVIモードでワークフローを生成して保存しましょう
              </p>
              <Link href="/navi">
                <Button variant="outline">NAVIを始める</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {workflows.map((workflow) => {
            const isGenerating = workflow.status === 'generating';
            const isFailed = workflow.status === 'failed';
            const isUnread = workflow.isUnread;
            
            // 各種生成中の状態をチェック
            const isPyramidGenerating = workflow.pyramidStatus === 'generating';
            const isAIGenerating = workflow.aiSuggestionsStatus === 'generating';
            const isMappingGenerating = workflow.mappingStatus === 'generating';
            const isActionPlanGenerating = workflow.actionPlanStatus === 'generating';
            const isAnyProcessing = isGenerating || isPyramidGenerating || isAIGenerating || isMappingGenerating || isActionPlanGenerating;

            return (
              <Card 
                key={workflow.id} 
                className={`transition-shadow group relative ${
                  isAnyProcessing ? 'border-blue-300 bg-blue-50/50 cursor-not-allowed' : 'hover:shadow-md cursor-pointer'
                } ${isFailed ? 'border-red-300 bg-red-50/50' : ''}`}
              >
                {/* 生成中タグ（右上に重ねて表示） */}
                {(isPyramidGenerating || isAIGenerating || isMappingGenerating || isActionPlanGenerating) && (
                  <div className="absolute top-2 right-2 z-10 flex flex-col gap-1">
                    {isPyramidGenerating && (
                      <div 
                        className="flex items-center gap-1 text-white px-2 py-0.5 rounded-full text-[10px] font-medium shadow-md"
                        style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}
                      >
                        <Loader2 className="h-2.5 w-2.5 animate-spin" />
                        ピラミッド生成中
                      </div>
                    )}
                    {isAIGenerating && (
                      <div 
                        className="flex items-center gap-1 text-white px-2 py-0.5 rounded-full text-[10px] font-medium shadow-md"
                        style={{ background: 'linear-gradient(135deg, #FF7722 0%, #FFB088 100%)' }}
                      >
                        <Loader2 className="h-2.5 w-2.5 animate-spin" />
                        AI活用法生成中
                      </div>
                    )}
                    {isMappingGenerating && (
                      <div 
                        className="flex items-center gap-1 text-white px-2 py-0.5 rounded-full text-[10px] font-medium shadow-md"
                        style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}
                      >
                        <Loader2 className="h-2.5 w-2.5 animate-spin" />
                        紐付け中
                      </div>
                    )}
                    {isActionPlanGenerating && (
                      <div 
                        className="flex items-center gap-1 text-white px-2 py-0.5 rounded-full text-[10px] font-medium shadow-md"
                        style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)' }}
                      >
                        <Loader2 className="h-2.5 w-2.5 animate-spin" />
                        アクションプラン生成中
                      </div>
                    )}
                  </div>
                )}
                
                {/* 未読バッジ */}
                {isUnread && !isAnyProcessing && (
                  <div className="absolute -top-2 -right-2 z-10">
                    <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center shadow-md">
                      <span className="w-3 h-3 bg-white rounded-full"></span>
                    </div>
                  </div>
                )}

                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg line-clamp-1 flex-1" title={workflow.title}>
                      {isGenerating && (
                        <Loader2 className="h-4 w-4 animate-spin inline-block mr-2 text-blue-600" />
                      )}
                      {workflow.title}
                    </CardTitle>
                  </div>
                  <div className="flex items-center text-xs text-gray-500 gap-1 mt-1">
                    <Calendar className="h-3 w-3" />
                    {new Date(workflow.updatedAt).toLocaleDateString('ja-JP')}
                  </div>
                </CardHeader>
                <CardContent>
                  {isGenerating ? (
                    <div className="text-sm text-blue-600 min-h-[40px] mb-4 flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>ワークフローを生成中...</span>
                      </div>
                      {isPyramidGenerating && (
                        <div className="flex items-center gap-2 text-xs text-blue-500">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>ピラミッド生成中</span>
                        </div>
                      )}
                      {isAIGenerating && (
                        <div className="flex items-center gap-2 text-xs text-orange-500">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>AI活用法生成中</span>
                        </div>
                      )}
                    </div>
                  ) : isFailed ? (
                    <div className="text-sm text-red-600 min-h-[40px] mb-4">
                      ⚠️ 生成に失敗しました
                      {workflow.errorMessage && (
                        <p className="text-xs mt-1">{workflow.errorMessage}</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-600 line-clamp-2 min-h-[40px] mb-4">
                      {workflow.description || '説明なし'}
                    </p>
                  )}
                  <div className="flex flex-col gap-2">
                    {/* アクションプラン確認ボタン */}
                    {workflow.actionPlanStatus === 'completed' && (
                      <Link href={`/navi/action-plan?workflowId=${workflow.id}`} className="w-full">
                        <Button 
                          variant="outline" 
                          className="w-full"
                          style={{ 
                            borderColor: '#3B82F6', 
                            color: '#3B82F6'
                          }}
                        >
                          <Target className="h-4 w-4 mr-2" />
                          アクションプランを確認
                        </Button>
                      </Link>
                    )}
                    
                    <div className="flex gap-2">
                      {isGenerating ? (
                        <Button 
                          variant="outline" 
                          className="w-full cursor-not-allowed"
                          disabled
                        >
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          生成中...
                        </Button>
                      ) : (
                        <Link href={`/navi/workflow?id=${workflow.id}`} className="flex-1">
                          <Button 
                            variant="outline" 
                            className="w-full"
                          >
                            <Edit2 className="h-4 w-4 mr-2" />
                            {isFailed ? '詳細を見る' : '開く'}
                          </Button>
                        </Link>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(workflow.id)}
                        disabled={isGenerating}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}


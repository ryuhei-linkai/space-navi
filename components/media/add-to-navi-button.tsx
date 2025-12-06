'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sparkles, Check } from 'lucide-react';

interface AddToNaviButtonProps {
  onToggleSelectMode: () => void;
  isSelectMode: boolean;
  selectedCount: number;
}

export function AddToNaviButton({
  onToggleSelectMode,
  isSelectMode,
  selectedCount,
}: AddToNaviButtonProps) {
  return (
    <div className="flex items-center gap-2">
      <Button
        onClick={onToggleSelectMode}
        variant={isSelectMode ? 'default' : 'outline'}
        className={`${
          isSelectMode
            ? 'bg-black hover:bg-gray-800 text-white'
            : 'border-gray-300 hover:bg-gray-50'
        }`}
      >
        {isSelectMode ? (
          <>
            <Check className="h-4 w-4 mr-2" />
            選択中 ({selectedCount})
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4 mr-2" />
            NAVIに追加
          </>
        )}
      </Button>
    </div>
  );
}


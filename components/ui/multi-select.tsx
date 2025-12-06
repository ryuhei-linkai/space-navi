'use client';

import * as React from 'react';
import { Check, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface MultiSelectProps {
  options?: { value: string; label: string; icon?: string }[];
  selected?: string[];
  onChange: (selected: string[]) => void;
  placeholder?: string;
}

export function MultiSelect({ options, selected, onChange, placeholder = '選択してください' }: MultiSelectProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  // selected が undefined の場合は空配列として扱う
  const safeSelected = selected || [];
  const safeOptions = options || [];

  const toggleOption = (value: string) => {
    if (safeSelected.includes(value)) {
      onChange(safeSelected.filter(v => v !== value));
    } else {
      onChange([...safeSelected, value]);
    }
  };

  const removeOption = (value: string) => {
    onChange(safeSelected.filter(v => v !== value));
  };

  const selectedLabels = safeSelected
    .map(value => safeOptions.find(opt => opt.value === value))
    .filter(Boolean);

  return (
    <div className="relative">
      <div
        className="min-h-[40px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm cursor-pointer hover:border-gray-400 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        {selectedLabels.length === 0 ? (
          <span className="text-gray-500">{placeholder}</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {selectedLabels.map((option) => (
              <Badge
                key={option!.value}
                variant="secondary"
                className="gap-1"
              >
                {option!.icon && <span>{option!.icon}</span>}
                {option!.label}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeOption(option!.value);
                  }}
                  className="ml-1 hover:bg-gray-300 rounded-full"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute z-20 mt-1 w-full rounded-md border border-gray-300 bg-white shadow-lg max-h-60 overflow-y-auto">
            {safeOptions.length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-500">
                読み込み中...
              </div>
            ) : (
              safeOptions.map((option) => {
                const isSelected = safeSelected.includes(option.value);
                return (
                  <div
                    key={option.value}
                    className={`px-3 py-2 cursor-pointer hover:bg-gray-100 flex items-center justify-between ${
                      isSelected ? 'bg-gray-50' : ''
                    }`}
                    onClick={() => toggleOption(option.value)}
                  >
                    <div className="flex items-center gap-2">
                      {option.icon && <span>{option.icon}</span>}
                      <span className="text-sm">{option.label}</span>
                    </div>
                    {isSelected && (
                      <Check className="h-4 w-4 text-blue-600" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}


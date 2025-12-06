'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Upload, FileText, Loader2, X, File } from 'lucide-react';

type FileData = {
  id: number;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
};

interface FileUploadSidebarProps {
  storeId: number;
  files: FileData[];
  onFileUploaded: () => void;
  onFileDeleted: () => void;
}

export function FileUploadSidebar({
  storeId,
  files,
  onFileUploaded,
  onFileDeleted,
}: FileUploadSidebarProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (selectedFiles: FileList | null) => {
    if (!selectedFiles || selectedFiles.length === 0) return;

    setIsUploading(true);

    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(`/api/tabi/stores/${storeId}/files`, {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const error = await response.json();
          alert(`${file.name} のアップロードに失敗: ${error.error}`);
        }
      }

      onFileUploaded();
    } catch (error) {
      console.error('Failed to upload files:', error);
      alert('ファイルのアップロードに失敗しました');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (fileId: number, fileName: string) => {
    if (!confirm(`${fileName} を削除しますか？`)) return;

    try {
      const response = await fetch(
        `/api/tabi/stores/${storeId}/files/${fileId}`,
        {
          method: 'DELETE',
        }
      );

      if (response.ok) {
        onFileDeleted();
      } else {
        alert('ファイルの削除に失敗しました');
      }
    } catch (error) {
      console.error('Failed to delete file:', error);
      alert('エラーが発生しました');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="h-full flex flex-col bg-gray-50 border-r border-gray-200">
      {/* ヘッダー */}
      <div className="p-4 border-b border-gray-200">
        <h2 className="font-semibold text-gray-900 mb-2">ソース</h2>
        <p className="text-xs text-gray-500">
          {files.length} ファイル
        </p>
      </div>

      {/* アップロードエリア */}
      <div className="p-4 border-b border-gray-200">
        <div
          className={`border-2 border-dashed rounded-lg p-4 text-center transition-colors ${
            isDragging
              ? 'border-black bg-gray-100'
              : 'border-gray-300 hover:border-gray-400'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => handleFileSelect(e.target.files)}
            accept=".pdf,.docx,.txt,.pptx,.xlsx,.md"
          />
          
          {isUploading ? (
            <div className="py-2">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-gray-400 mb-2" />
              <p className="text-sm text-gray-500">アップロード中...</p>
            </div>
          ) : (
            <>
              <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
              <p className="text-sm text-gray-600 mb-2">
                ファイルをドラッグ&ドロップ
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs"
              >
                ファイルを選択
              </Button>
            </>
          )}
        </div>
        <p className="text-xs text-gray-500 mt-2">
          PDF, DOCX, TXT, PPTX, XLSX, MD (最大50MB)
        </p>
      </div>

      {/* ファイル一覧 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {files.length === 0 && (
          <div className="text-center py-8">
            <FileText className="h-12 w-12 mx-auto text-gray-300 mb-2" />
            <p className="text-sm text-gray-500">
              ファイルがありません
            </p>
          </div>
        )}

        {files.map((file) => (
          <div
            key={file.id}
            className="flex items-start gap-2 p-3 bg-white rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
          >
            <File className="h-5 w-5 text-gray-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {file.fileName}
              </p>
              <p className="text-xs text-gray-500">
                {formatFileSize(file.fileSize)}
              </p>
            </div>
            <button
              onClick={() => handleDelete(file.id, file.fileName)}
              className="p-1 hover:bg-gray-100 rounded transition-colors flex-shrink-0"
              title="削除"
            >
              <X className="h-4 w-4 text-gray-500" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}


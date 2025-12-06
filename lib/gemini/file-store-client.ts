/**
 * Gemini File Search API クライアント
 * Google Generative AI SDK経由でFile Search Storeを管理
 */

import { GoogleAIFileManager } from '@google/generative-ai/server';

const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
if (!apiKey) {
  throw new Error('GOOGLE_GENERATIVE_AI_API_KEY is not set');
}

const fileManager = new GoogleAIFileManager(apiKey);

/**
 * 新規File Search Storeを作成（REST API使用）
 */
export async function createFileSearchStore(
  displayName: string
): Promise<{ name: string; displayName: string }> {
  try {
    const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
    
    const response = await fetch(`${BASE_URL}/fileSearchStores?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to create store: ${error}`);
    }

    const data = await response.json();
    return {
      name: data.name,
      displayName: data.displayName,
    };
  } catch (error: any) {
    console.error('Failed to create file search store:', error);
    throw new Error(`Store creation failed: ${error.message}`);
  }
}

/**
 * ステップ1: Files APIにファイルをアップロード（SDK使用）
 */
async function uploadToFilesAPI(
  filePath: string,
  displayName: string,
  mimeType: string
): Promise<{ fileName: string; fileUri: string }> {
  try {
    const uploadResult = await fileManager.uploadFile(filePath, {
      mimeType,
      displayName,
    });

    // ファイルがアクティブになるまで待機
    let file = await fileManager.getFile(uploadResult.file.name);
    let attempts = 0;
    while (file.state === 'PROCESSING' && attempts < 60) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      file = await fileManager.getFile(uploadResult.file.name);
      attempts++;
    }

    if (file.state !== 'ACTIVE') {
      throw new Error(`File processing failed or timed out. State: ${file.state}`);
    }

    return {
      fileName: file.name,
      fileUri: file.uri,
    };
  } catch (error: any) {
    console.error('Failed to upload to Files API:', error);
    throw new Error(`Files API upload failed: ${error.message}`);
  }
}

/**
 * ステップ2: File Search Storeにインポート（REST API）
 * 注意: importFile（単数形）が正しいエンドポイント
 */
async function importFileToStore(
  storeName: string,
  fileName: string
): Promise<{ operationName: string }> {
  try {
    const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
    
    // 正しいエンドポイント: :importFile（単数形）
    const url = `${BASE_URL}/${storeName}:importFile?key=${apiKey}`;
    const body = { fileName }; // fileNamesではなくfileName（単数形）
    
    console.log('=== Import File to Store ===');
    console.log('URL:', url);
    console.log('Body:', JSON.stringify(body, null, 2));
    
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));
    
    const responseText = await response.text();
    console.log('Response body:', responseText);

    if (!response.ok) {
      throw new Error(`Failed to import file (${response.status}): ${responseText}`);
    }

    const data = JSON.parse(responseText);
    console.log('Parsed data:', data);
    console.log('===========================');
    
    return {
      operationName: data.name,
    };
  } catch (error: any) {
    console.error('Failed to import file to store:', error);
    throw new Error(`File import failed: ${error.message}`);
  }
}

/**
 * ファイルをFile Search Storeにアップロード（2ステップ）
 */
export async function uploadFileToStore(
  storeName: string,
  filePath: string,
  displayName: string,
  mimeType: string
): Promise<{ operationName: string; fileName: string; fileUri: string }> {
  try {
    // ステップ1: Files APIにアップロード（SDK使用）
    const { fileName, fileUri } = await uploadToFilesAPI(filePath, displayName, mimeType);

    // ステップ2: File Search Storeにインポート（REST API）
    const { operationName } = await importFileToStore(storeName, fileName);

    return {
      operationName,
      fileName,
      fileUri,
    };
  } catch (error: any) {
    console.error('Failed to upload file to store:', error);
    throw new Error(`File upload failed: ${error.message}`);
  }
}

/**
 * オペレーション完了を待機
 */
export async function waitForOperation(operationName: string): Promise<void> {
  const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
  const maxAttempts = 60; // 最大60回（5分）
  let attempts = 0;

  while (attempts < maxAttempts) {
    try {
      const response = await fetch(
        `${BASE_URL}/${operationName}?key=${apiKey}`
      );

      if (!response.ok) {
        throw new Error('Failed to check operation status');
      }

      const data = await response.json();

      if (data.done) {
        if (data.error) {
          throw new Error(`Operation failed: ${JSON.stringify(data.error)}`);
        }
        return; // 完了
      }

      // 5秒待機
      await new Promise((resolve) => setTimeout(resolve, 5000));
      attempts++;
    } catch (error: any) {
      console.error('Failed to check operation:', error);
      throw error;
    }
  }

  throw new Error('Operation timeout');
}

/**
 * 簡易版: アップロードと完了待機を一度に実行
 */
export async function uploadFileToGemini(
  filePath: string,
  displayName: string,
  mimeType: string,
  storeName: string
): Promise<{ success: boolean; documentName?: string; fileName?: string }> {
  try {
    const { operationName, fileName } = await uploadFileToStore(
      storeName,
      filePath,
      displayName,
      mimeType
    );

    // オペレーション完了を待機
    await waitForOperation(operationName);

    return {
      success: true,
      documentName: displayName,
      fileName,
    };
  } catch (error: any) {
    console.error('Failed to upload file to Gemini:', error);
    return {
      success: false,
    };
  }
}

/**
 * File Search Storeを削除
 */
export async function deleteFileSearchStore(storeName: string): Promise<void> {
  try {
    const response = await fetch(`${BASE_URL}/${storeName}?key=${apiKey}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to delete store: ${error}`);
    }
  } catch (error: any) {
    console.error('Failed to delete file search store:', error);
    throw new Error(`Store deletion failed: ${error.message}`);
  }
}

/**
 * File Search Store一覧を取得
 */
export async function listFileSearchStores() {
  try {
    const response = await fetch(
      `${BASE_URL}/fileSearchStores?key=${apiKey}`
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to list stores: ${error}`);
    }

    const data = await response.json();
    return data.fileSearchStores || [];
  } catch (error: any) {
    console.error('Failed to list file search stores:', error);
    throw new Error(`Failed to list stores: ${error.message}`);
  }
}

/**
 * 後方互換性のため
 */
export async function createFileStore(title: string, description?: string) {
  return createFileSearchStore(title);
}

export async function deleteFileFromGemini(storeName: string): Promise<void> {
  return deleteFileSearchStore(storeName);
}

export async function listGeminiFiles() {
  return listFileSearchStores();
}

export async function getGeminiFile(storeName: string) {
  try {
    const response = await fetch(`${BASE_URL}/${storeName}?key=${apiKey}`);
    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to get store: ${error}`);
    }
    return await response.json();
  } catch (error: any) {
    console.error('Failed to get file search store:', error);
    throw new Error(`Failed to get store: ${error.message}`);
  }
}


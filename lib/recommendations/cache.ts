import { getRedis } from '@/lib/redis';

/**
 * キャッシュからデータを取得
 */
export async function getCachedData<T>(key: string): Promise<T | null> {
  try {
    const redis = getRedis();
    const cached = await redis.get(key);
    if (cached) {
      return JSON.parse(cached) as T;
    }
    return null;
  } catch (error) {
    console.error('Get cached data error:', error);
    return null;
  }
}

/**
 * データをキャッシュに保存
 * @param key キャッシュキー
 * @param data 保存するデータ
 * @param ttl 有効期限（秒）
 */
export async function setCachedData<T>(
  key: string,
  data: T,
  ttl: number
): Promise<void> {
  try {
    const redis = getRedis();
    await redis.set(key, JSON.stringify(data), 'EX', ttl);
  } catch (error) {
    console.error('Set cached data error:', error);
  }
}

/**
 * キャッシュを削除
 */
export async function deleteCachedData(key: string): Promise<void> {
  try {
    const redis = getRedis();
    await redis.del(key);
  } catch (error) {
    console.error('Delete cached data error:', error);
  }
}

/**
 * パターンに一致するキャッシュを全て削除
 */
export async function deleteCachedDataByPattern(pattern: string): Promise<void> {
  try {
    const redis = getRedis();
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch (error) {
    console.error('Delete cached data by pattern error:', error);
  }
}

/**
 * 行動スコアのキャッシュを無効化
 * いいね、ブックマーク、評価などが変更されたときに呼ぶ
 */
export async function invalidateBehaviorScoreCache(
  targetType: 'tool' | 'article' | 'use_case'
): Promise<void> {
  try {
    // 該当するtargetTypeのキャッシュを全て削除
    await deleteCachedDataByPattern(`recommendations:${targetType}:*`);
    await deleteCachedDataByPattern(`behavior_score:${targetType}:*`);
  } catch (error) {
    console.error('Invalidate behavior score cache error:', error);
  }
}


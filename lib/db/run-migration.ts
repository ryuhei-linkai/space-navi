import { client } from './drizzle';
import * as fs from 'fs';
import * as path from 'path';

async function runMigration() {
  const migrationFile = path.join(__dirname, 'migrations', '0006_add_ai_media_tables.sql');
  const sql = fs.readFileSync(migrationFile, 'utf-8');
  
  // コメント行を削除してから、セミコロン+改行で分割
  const cleanedSql = sql
    .split('\n')
    .filter(line => !line.trim().startsWith('--'))
    .join('\n');
  
  // セミコロンで分割（括弧内のセミコロンは無視）
  const statements: string[] = [];
  let current = '';
  let parenDepth = 0;
  
  for (const char of cleanedSql) {
    if (char === '(') parenDepth++;
    if (char === ')') parenDepth--;
    
    if (char === ';' && parenDepth === 0) {
      if (current.trim()) {
        statements.push(current.trim());
      }
      current = '';
    } else {
      current += char;
    }
  }
  if (current.trim()) {
    statements.push(current.trim());
  }

  console.log(`Running migration: 0006_add_ai_media_tables.sql`);
  console.log(`Found ${statements.length} statements\n`);

  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i];
    const preview = statement.replace(/\s+/g, ' ').slice(0, 70);
    
    try {
      await client.unsafe(statement);
      console.log(`✓ [${i + 1}/${statements.length}] ${preview}...`);
    } catch (error: any) {
      // 「already exists」エラーは無視
      if (error.message?.includes('already exists') || 
          error.message?.includes('duplicate')) {
        console.log(`⏭ [${i + 1}/${statements.length}] Skipped (already exists): ${preview}...`);
      } else {
        console.error(`✗ [${i + 1}/${statements.length}] Error: ${error.message}`);
        console.error(`   Statement: ${preview}...`);
      }
    }
  }

  console.log('\n✅ Migration completed!');
  process.exit(0);
}

runMigration().catch((error) => {
  console.error('Migration failed:', error);
  process.exit(1);
});

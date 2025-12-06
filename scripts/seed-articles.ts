import 'dotenv/config';
import { db } from '../lib/db/drizzle';
import { curatedContents, articleAssets, articleUseCases } from '../lib/db/schema';
import { generateEmbedding } from '../lib/embeddings/service';

const SAMPLE_ARTICLES = [
  {
    title: 'NotebookLMで議事録作成を10倍効率化する方法',
    summary: 'Googleが提供するNotebookLMを使えば、会議の音声や資料から自動的に議事録を生成できます。製造業の現場でも導入が進んでおり、週に10時間以上の時間削減に成功した事例も。',
    content: `# NotebookLMで議事録作成を10倍効率化する方法

## はじめに

会議の議事録作成は、多くのビジネスパーソンにとって時間のかかる作業です。特に製造業では、品質会議や生産会議など、重要な会議が多く、正確な議事録が求められます。

## NotebookLMとは

NotebookLMは、Googleが提供するAIアシスタントで、複数のドキュメントや音声ファイルを読み込んで、自動的に要約や議事録を生成できます。

## 活用方法

### 1. 会議音声のアップロード
会議の録音ファイル（MP3、WAV）をNotebookLMにアップロードします。

### 2. 資料の追加
会議で使用したスライドやドキュメント（PDF、Word）も一緒にアップロードすると、より正確な議事録が生成されます。

### 3. 議事録の自動生成
「この会議の議事録を作成してください」とプロンプトを入力するだけで、以下の内容が自動生成されます：
- 会議の目的
- 主な議題
- 決定事項
- アクションアイテム
- 次回までのタスク

## 製造業での活用事例

ある製造業の品質管理部門では、週5回の品質会議の議事録作成にNotebookLMを導入。従来は1回あたり2時間かかっていた作業が、15分に短縮されました。

## まとめ

NotebookLMを使えば、議事録作成の時間を大幅に削減できます。特に製造業のように、正確な記録が求められる業界では、大きな効果が期待できます。`,
    thumbnailUrl: null,
    category: 'tutorial',
    aiSummary: 'NotebookLMを使った議事録作成の効率化方法を解説。会議音声と資料をアップロードするだけで、自動的に議事録が生成されます。製造業での導入事例では、週10時間以上の時間削減に成功。',
    aiActionPoints: [
      '会議の録音ファイルとスライドをNotebookLMにアップロード',
      '「議事録を作成してください」とプロンプトを入力',
      '生成された議事録を確認・微調整して共有',
    ],
    aiRelevanceTags: ['議事録', '会議', '効率化', '製造業'],
    aiToolTags: ['NotebookLM', 'Google'],
    relatedTools: [87], // Gemini Chat (Google関連)
    relatedUseCases: [], // リレーションなし
  },
  {
    title: 'ChatGPT Canvasで営業資料を劇的に改善する5つのコツ',
    summary: 'ChatGPT Canvasは、文書作成とAIの対話を同時に行える新機能。営業資料の作成時間を50%削減し、提案の質も向上させることができます。',
    content: `# ChatGPT Canvasで営業資料を劇的に改善する5つのコツ

## ChatGPT Canvasとは

2024年10月にリリースされたChatGPTの新機能「Canvas」は、文書作成とAIとの対話を同時に行える画期的な機能です。

## 5つのコツ

### 1. 骨子を先に作る
まず、資料の構成をChatGPTに相談。「製造業向けのAI導入提案資料の構成を考えて」と依頼すると、効果的な構成案を提示してくれます。

### 2. セクションごとに深掘り
各セクションを選択して「このセクションをもっと具体的に」と指示すると、そのセクションだけを改善してくれます。

### 3. トーン調整機能を活用
「もっとフォーマルに」「もっと親しみやすく」など、文章のトーンを簡単に調整できます。

### 4. 長さ調整
「このセクションを短く」「もっと詳しく」など、文章量の調整も簡単です。

### 5. 最終チェック
完成した資料を「誤字脱字をチェックして」と依頼すると、細かいミスも見つけてくれます。

## 導入効果

IT企業の営業部門では、提案資料の作成時間が平均4時間から2時間に短縮。さらに、提案の通過率も15%向上しました。

## まとめ

ChatGPT Canvasを使えば、営業資料の作成が劇的に効率化されます。特に、構成の相談から最終チェックまで一貫してサポートしてくれる点が強力です。`,
    thumbnailUrl: null,
    category: 'tutorial',
    aiSummary: 'ChatGPT Canvasを使った営業資料作成の効率化テクニックを紹介。骨子作成、セクション別深掘り、トーン調整など5つのコツで、作成時間を50%削減し、提案の質も向上。',
    aiActionPoints: [
      '資料の構成をChatGPTに相談して骨子を作成',
      'セクションごとに選択して深掘り・改善',
      'トーン調整機能で読み手に合わせた文体に変更',
    ],
    aiRelevanceTags: ['営業', '資料作成', '提案書', 'IT'],
    aiToolTags: ['ChatGPT', 'Canvas', 'GPT-5'],
    relatedTools: [86], // ChatGPT
    relatedUseCases: [], // リレーションなし
  },
  {
    title: 'Cursorで開発生産性が3倍に！製造業DX部門の導入事例',
    summary: 'AIコーディングアシスタント「Cursor」を導入した製造業のDX部門が、開発生産性を3倍に向上させた事例を紹介。コードレビュー時間の削減とバグ検出率の向上を実現。',
    content: `# Cursorで開発生産性が3倍に！製造業DX部門の導入事例

## 背景

ある大手製造業のDX推進部門では、社内システムの開発に多くの時間を費やしていました。特に、コードレビューとバグ修正に多くの工数がかかっていました。

## Cursorの導入

2024年7月、AIコーディングアシスタント「Cursor」を全エンジニアに導入しました。

## 導入効果

### 開発速度の向上
- コード作成速度：3倍
- コードレビュー時間：70%削減
- バグ検出率：40%向上

### 具体的な活用方法

#### 1. AI Chat機能
「このコードをリファクタリングして」と依頼するだけで、より読みやすいコードに改善してくれます。

#### 2. Composer機能
複数ファイルにまたがる変更も、自然言語で指示するだけで自動的に実装してくれます。

#### 3. コードレビュー
「このコードの問題点を指摘して」と依頼すると、セキュリティリスクやパフォーマンス問題を検出してくれます。

## 製造業特有の活用

製造業では、PLCとの連携やセンサーデータの処理など、特殊なコードが多くあります。Cursorは、これらの専門的なコードも理解し、適切な提案をしてくれます。

## まとめ

Cursorの導入により、開発生産性が大幅に向上。特に、コードレビューの自動化とバグ検出の精度向上が大きな効果をもたらしました。`,
    thumbnailUrl: null,
    category: 'case_study',
    aiSummary: '製造業DX部門がCursorを導入し、開発生産性を3倍に向上。コードレビュー時間70%削減、バグ検出率40%向上を実現。AI ChatとComposer機能を活用した具体的な事例を紹介。',
    aiActionPoints: [
      'AI Chat機能でコードのリファクタリングを依頼',
      'Composer機能で複数ファイルの変更を自然言語で指示',
      'コードレビュー機能でセキュリティリスクを自動検出',
    ],
    aiRelevanceTags: ['開発', 'DX', '製造業', 'コーディング'],
    aiToolTags: ['Cursor', 'GPT-5', 'Claude'],
    relatedTools: [90], // Cursor
    relatedUseCases: [], // リレーションなし
  },
  {
    title: '2024年最新：製造業で使えるAIツール10選',
    summary: '製造業の現場で実際に使われているAIツールを厳選して紹介。品質管理、生産計画、在庫管理など、業務別におすすめのツールを解説します。',
    content: `# 2024年最新：製造業で使えるAIツール10選

## はじめに

製造業のDX推進において、AIツールの活用は欠かせません。本記事では、実際に製造業の現場で使われているAIツールを10個厳選して紹介します。

## 1. ChatGPT（文書作成・業務効率化）

### 活用例
- 作業手順書の作成
- 報告書の要約
- メール対応の効率化

### 導入のポイント
ChatGPT Plusなら、データ分析機能も使えるため、生産データの分析にも活用できます。

## 2. NotebookLM（議事録・ナレッジ管理）

### 活用例
- 品質会議の議事録自動作成
- 技術文書の要約
- 過去の議事録からの情報検索

### 導入のポイント
複数のドキュメントを横断して検索できるため、過去の知見を活用しやすくなります。

## 3. Cursor（開発効率化）

### 活用例
- 社内システムの開発
- PLCプログラムのレビュー
- センサーデータ処理コードの作成

### 導入のポイント
製造業特有のコード（PLC、IoT）も理解してくれるため、専門的な開発にも対応できます。

## 4. Microsoft 365 Copilot（Office業務効率化）

### 活用例
- Excel での生産データ分析
- PowerPoint での報告資料作成
- Teams での会議要約

### 導入のポイント
既存のMicrosoft 365環境にシームレスに統合できるため、導入ハードルが低いです。

## 5. Perplexity AI（情報収集）

### 活用例
- 競合製品の調査
- 最新技術トレンドのリサーチ
- 規制・法令の確認

## 6-10. その他のツール

- **Gemini**: Googleのマルチモーダル AI
- **Claude**: 長文処理に強いAI
- **Notion AI**: ドキュメント管理の効率化
- **Notta**: 音声文字起こし
- **Runway**: 動画編集の自動化

## 導入のステップ

1. **小さく始める**: まずは1つのツールから
2. **成功事例を作る**: 効果が出やすい業務から導入
3. **横展開**: 成功事例を他部署に共有

## まとめ

製造業でのAI活用は、もはや「やるかやらないか」ではなく「どう使うか」のフェーズに入っています。まずは身近なツールから試してみましょう。`,
    thumbnailUrl: null,
    category: 'tool',
    aiSummary: '製造業で実際に使われているAIツール10選を紹介。ChatGPT、NotebookLM、Cursorなど、業務別におすすめのツールと導入のポイントを解説。',
    aiActionPoints: [
      '文書作成にはChatGPT、議事録にはNotebookLMなど、業務に合わせてツールを選択',
      '小さく始めて成功事例を作り、横展開する',
      'Microsoft 365 Copilotなら既存環境に統合しやすい',
    ],
    aiRelevanceTags: ['製造業', 'DX', 'ツール比較', '導入事例'],
    aiToolTags: ['ChatGPT', 'NotebookLM', 'Cursor', 'Microsoft 365 Copilot', 'Perplexity'],
    relatedTools: [86, 87, 90, 93], // ChatGPT, Gemini Chat, Cursor, Microsoft 365 Copilot
    relatedUseCases: [], // リレーションなし
  },
  {
    title: 'AI活用で変わる製造業の未来：2025年のトレンド予測',
    summary: '2025年、製造業のAI活用はどう進化するのか。生成AI、予測保全、デジタルツインなど、最新トレンドと導入のポイントを解説します。',
    content: `# AI活用で変わる製造業の未来：2025年のトレンド予測

## 2025年の製造業AI活用トレンド

製造業におけるAI活用は、2025年に大きな転換点を迎えます。本記事では、注目すべき5つのトレンドを解説します。

## トレンド1: 生成AIの現場導入

### 現状
ChatGPTやGeminiなどの生成AIが、製造業の現場でも本格的に導入され始めています。

### 2025年の展望
- 作業手順書の自動生成
- 品質レポートの自動作成
- 多言語対応の自動翻訳

## トレンド2: 予測保全の高度化

### 現状
センサーデータを使った予測保全は既に導入されていますが、精度に課題がありました。

### 2025年の展望
AIの進化により、故障予測の精度が大幅に向上。ダウンタイムを最小化できます。

## トレンド3: デジタルツインの普及

### 現状
一部の大企業でのみ導入されていたデジタルツイン技術。

### 2025年の展望
AIとの組み合わせにより、中小企業でも導入しやすくなります。

## トレンド4: 自動化の民主化

### 現状
自動化にはプログラミングスキルが必要でした。

### 2025年の展望
ノーコード/ローコードツールとAIの組み合わせで、現場の人が自ら自動化できるようになります。

## トレンド5: AIエージェントの登場

### 現状
AIは「質問に答える」ツールでした。

### 2025年の展望
AIエージェントが自律的にタスクを実行。例えば、「在庫が少なくなったら自動発注」などが可能に。

## 導入のポイント

1. **小さく始める**: 全社導入ではなく、パイロット部門から
2. **現場の声を聞く**: トップダウンではなく、現場のニーズに基づいて導入
3. **教育投資**: AIリテラシー教育に投資する

## まとめ

2025年は、製造業のAI活用が「実験」から「実装」のフェーズに移行する年になります。今から準備を始めることが、競争優位性の確保につながります。`,
    thumbnailUrl: null,
    category: 'news',
    aiSummary: '2025年の製造業AI活用トレンドを予測。生成AIの現場導入、予測保全の高度化、デジタルツインの普及、自動化の民主化、AIエージェントの登場の5つのトレンドを解説。',
    aiActionPoints: [
      '生成AIを作業手順書や品質レポートの作成に活用',
      'パイロット部門で小さく始めて、成功事例を作る',
      '現場のAIリテラシー教育に投資する',
    ],
    aiRelevanceTags: ['製造業', 'DX', 'トレンド', '2025年'],
    aiToolTags: ['ChatGPT', 'Gemini', 'AI Agent'],
    relatedTools: [86, 87], // ChatGPT, Gemini Chat
    relatedUseCases: [],
  },
  {
    title: 'Gemini 2.0 Flash発表：リアルタイム処理が可能に',
    summary: 'Googleが発表したGemini 2.0 Flashは、リアルタイムでの音声・映像処理が可能。製造業の現場検査や遠隔サポートでの活用が期待されます。',
    content: `# Gemini 2.0 Flash発表：リアルタイム処理が可能に

## Gemini 2.0 Flashとは

2024年12月、GoogleがGemini 2.0 Flashを発表しました。最大の特徴は、リアルタイムでの音声・映像処理が可能になったことです。

## 主な機能

### 1. リアルタイム音声対話
遅延なく、自然な会話ができます。まるで人と話しているような体験です。

### 2. リアルタイム映像解析
カメラの映像をリアルタイムで解析し、即座にフィードバックを返します。

### 3. マルチモーダル統合
音声、映像、テキストを同時に処理できます。

## 製造業での活用シーン

### 現場検査の効率化
作業者がスマートフォンで製品を撮影すると、AIが即座に品質をチェック。不良品を見逃しません。

### 遠隔サポート
ベテラン技術者が現場にいなくても、AIが作業をガイド。新人でも高品質な作業が可能に。

### 安全管理
危険な作業をリアルタイムで監視し、異常があれば即座に警告。

## 導入のハードル

現時点では、Gemini 2.0 Flashは限定公開です。2025年初頭に一般公開される予定です。

## まとめ

Gemini 2.0 Flashのリアルタイム処理能力は、製造業の現場を大きく変える可能性があります。特に、現場検査と遠隔サポートでの活用が期待されます。`,
    thumbnailUrl: null,
    category: 'news',
    aiSummary: 'GoogleがGemini 2.0 Flashを発表。リアルタイム音声・映像処理が可能に。製造業では現場検査の効率化、遠隔サポート、安全管理での活用が期待される。',
    aiActionPoints: [
      'スマートフォンで製品を撮影し、AIが即座に品質チェック',
      '遠隔サポートでベテラン技術者の知見をAI化',
      '危険作業をリアルタイム監視して安全性向上',
    ],
    aiRelevanceTags: ['製造業', '品質管理', '遠隔サポート', 'リアルタイム'],
    aiToolTags: ['Gemini', 'Google', 'Gemini 2.0 Flash'],
    relatedTools: [87], // Gemini Chat
    relatedUseCases: [],
  },
];

async function seedArticles() {
  console.log('🌱 Seeding sample articles...');

  for (const article of SAMPLE_ARTICLES) {
    try {
      console.log(`\n📝 Creating article: ${article.title}`);

      // Embeddingを生成
      const embeddingText = `${article.title} ${article.summary} ${article.content}`;
      const embedding = await generateEmbedding(embeddingText);

      // 記事を作成
      const [newArticle] = await db
        .insert(curatedContents)
        .values({
          title: article.title,
          summary: article.summary,
          url: `/media/internal-${Date.now()}-${Math.random().toString(36).substring(7)}`,
          originalContent: article.content,
          thumbnailUrl: article.thumbnailUrl,
          source: 'NAVI編集部',
          sourceType: 'internal',
          category: article.category,
          aiSummary: article.aiSummary,
          aiActionPoints: article.aiActionPoints,
          aiRelevanceTags: article.aiRelevanceTags,
          aiToolTags: article.aiToolTags,
          publishedAt: new Date(),
          isActive: true,
          processingStatus: 'completed',
          embedding,
        })
        .returning();

      console.log(`✅ Article created: ID ${newArticle.id}`);

      // 関連ツールのリレーションを作成
      if (article.relatedTools && article.relatedTools.length > 0) {
        await db.insert(articleAssets).values(
          article.relatedTools.map((toolId) => ({
            articleId: newArticle.id,
            assetId: toolId,
          }))
        );
        console.log(`  ✅ Linked ${article.relatedTools.length} tools`);
      }

      // 関連ユースケースのリレーションを作成
      if (article.relatedUseCases && article.relatedUseCases.length > 0) {
        await db.insert(articleUseCases).values(
          article.relatedUseCases.map((useCaseId) => ({
            articleId: newArticle.id,
            useCaseId,
          }))
        );
        console.log(`  ✅ Linked ${article.relatedUseCases.length} use cases`);
      }
    } catch (error) {
      console.error(`❌ Failed to create article: ${article.title}`, error);
    }
  }

  console.log('\n✅ Sample articles seeding completed!');
}

seedArticles()
  .then(() => {
    console.log('Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Error:', error);
    process.exit(1);
  });


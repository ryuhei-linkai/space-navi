import 'server-only';
import nodemailer from 'nodemailer';
import { getUserById } from '@/lib/db/queries';

// メール送信設定（環境変数から取得）
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

export interface JobCompletionEmailParams {
  userId: number;
  message: string;
  jobId?: number;
  conversationId?: number;
}

/**
 * ジョブ完了時のメール通知を送信
 */
export async function sendJobCompletionEmail({
  userId,
  message,
  jobId,
  conversationId,
}: JobCompletionEmailParams): Promise<void> {
  const user = await getUserById(userId);
  if (!user) {
    console.warn(`User ${userId} not found for email notification`);
    return;
  }

  const email = user.email;
  if (!email) {
    console.warn(`User ${userId} has no email address`);
    return;
  }

  const conversationUrl = conversationId
    ? `${process.env.BASE_URL || 'http://localhost:3000'}/chat/${conversationId}`
    : `${process.env.BASE_URL || 'http://localhost:3000'}/chat`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background-color: #000;
            color: #fff;
            padding: 20px;
            text-align: center;
            border-radius: 8px 8px 0 0;
          }
          .content {
            background-color: #f9f9f9;
            padding: 30px;
            border-radius: 0 0 8px 8px;
          }
          .button {
            display: inline-block;
            background-color: #000;
            color: #fff;
            padding: 12px 24px;
            text-decoration: none;
            border-radius: 6px;
            margin-top: 20px;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            font-size: 12px;
            color: #666;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>NAVI</h1>
        </div>
        <div class="content">
          <h2>タスクが完了しました</h2>
          <p>${message}</p>
          <a href="${conversationUrl}" class="button">結果を確認する</a>
        </div>
        <div class="footer">
          <p>このメールはNAVIからの自動通知です。</p>
        </div>
      </body>
    </html>
  `;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || `"NAVI" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'NAVI: タスクが完了しました',
      html,
    });
    console.log(`Job completion email sent to ${email}`);
  } catch (error) {
    console.error('Failed to send email:', error);
    throw error;
  }
}


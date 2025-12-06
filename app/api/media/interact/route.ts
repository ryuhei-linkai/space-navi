import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { 
  markArticleAsRead, 
  toggleSaveArticle, 
  rateArticle,
  getArticleInteraction,
} from '@/lib/curation/service';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const articleId = parseInt(searchParams.get('articleId') || '0');

    if (!articleId) {
      return NextResponse.json({ error: 'Article ID required' }, { status: 400 });
    }

    const interaction = await getArticleInteraction(session.user.id, articleId);
    return NextResponse.json({ interaction });
  } catch (error) {
    console.error('Error fetching interaction:', error);
    return NextResponse.json(
      { error: 'Failed to fetch interaction' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { articleId, action, value } = body;

    if (!articleId || !action) {
      return NextResponse.json(
        { error: 'Article ID and action required' },
        { status: 400 }
      );
    }

    switch (action) {
      case 'read':
        await markArticleAsRead(session.user.id, articleId);
        return NextResponse.json({ success: true, action: 'read' });

      case 'save':
        const isSaved = await toggleSaveArticle(session.user.id, articleId);
        return NextResponse.json({ success: true, action: 'save', isSaved });

      case 'rate':
        if (typeof value !== 'boolean') {
          return NextResponse.json(
            { error: 'Rating value (boolean) required' },
            { status: 400 }
          );
        }
        await rateArticle(session.user.id, articleId, value);
        return NextResponse.json({ success: true, action: 'rate', isHelpful: value });

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Error processing interaction:', error);
    return NextResponse.json(
      { error: 'Failed to process interaction' },
      { status: 500 }
    );
  }
}



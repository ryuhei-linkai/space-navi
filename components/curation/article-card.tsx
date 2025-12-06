'use client';

import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CuratedContent } from '@/lib/db/schema';
import { ExternalLink } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface ArticleCardProps {
  article: CuratedContent;
}

export function ArticleCard({ article }: ArticleCardProps) {
  // tags handling (JSONB -> string[])
  const tags = Array.isArray(article.targetAudience) ? (article.targetAudience as string[]) : [];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Card className="h-full hover:shadow-md transition-shadow cursor-pointer flex flex-col text-left">
          <CardHeader>
            <div className="flex justify-between items-start gap-2 mb-2">
              <Badge variant="outline">{article.category}</Badge>
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {article.publishedAt ? new Date(article.publishedAt).toLocaleDateString() : 'N/A'}
              </span>
            </div>
            <CardTitle className="text-base font-bold line-clamp-2">{article.title}</CardTitle>
          </CardHeader>
          <CardContent className="flex-grow">
            <p className="text-sm text-muted-foreground line-clamp-3">
              {article.summary}
            </p>
          </CardContent>
          <CardFooter className="flex flex-wrap gap-1 mt-auto">
            {tags.slice(0, 3).map(tag => (
              <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 h-5">{tag}</Badge>
            ))}
            {tags.length > 3 && (
              <Badge variant="secondary" className="text-[10px] px-1.5 h-5">+{tags.length - 3}</Badge>
            )}
          </CardFooter>
        </Card>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Badge>{article.category}</Badge>
            <span className="text-sm text-muted-foreground font-medium">{article.source}</span>
          </div>
          <DialogTitle className="text-xl leading-snug">{article.title}</DialogTitle>
          <DialogDescription>
             Published on {article.publishedAt ? new Date(article.publishedAt).toLocaleDateString() : 'N/A'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4">
          <div>
            <h4 className="font-semibold mb-2 text-sm uppercase tracking-wider text-muted-foreground">About This</h4>
            <div className="text-sm leading-relaxed whitespace-pre-wrap bg-muted/50 p-4 rounded-lg border">
              {article.summary}
            </div>
          </div>
          
          <div>
            <h4 className="font-semibold mb-2 text-sm uppercase tracking-wider text-muted-foreground">Target Audience</h4>
            <div className="flex flex-wrap gap-2">
              {tags.map(tag => (
                <Badge key={tag} variant="secondary">{tag}</Badge>
              ))}
            </div>
          </div>

          <div className="pt-4 flex justify-end border-t">
             <Button asChild className="w-full sm:w-auto">
               <a href={article.url} target="_blank" rel="noopener noreferrer">
                 Read Original Article <ExternalLink className="ml-2 h-4 w-4" />
               </a>
             </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


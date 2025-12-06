'use client';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DifyApp } from '@/lib/db/schema';
import { ExternalLink, Bot } from 'lucide-react';

interface AppCardProps {
  app: DifyApp;
}

export function AppCard({ app }: AppCardProps) {
  const tags = Array.isArray(app.tags) ? (app.tags as string[]) : [];
  const appUrl = app.mcpEndpoint || '#';

  return (
    <Card className="h-full hover:shadow-md transition-shadow flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-2">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-2">
            <Bot className="h-6 w-6" />
          </div>
          {tags.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              {tags[0]}
            </Badge>
          )}
        </div>
        <CardTitle className="text-lg line-clamp-1">{app.name}</CardTitle>
        <CardDescription className="line-clamp-2 text-xs mt-1">
          {app.description || '説明がありません'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
        <div className="flex flex-wrap gap-1">
          {tags.slice(1).map(tag => (
            <Badge key={tag} variant="outline" className="text-[10px] px-1.5">
              {tag}
            </Badge>
          ))}
        </div>
      </CardContent>
      <CardFooter className="pt-0">
        <Button 
          className="w-full" 
          asChild
        >
          <a href={appUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="mr-2 h-4 w-4" />
            アプリを開く
          </a>
        </Button>
      </CardFooter>
    </Card>
  );
}


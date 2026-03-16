import React, { useCallback } from 'react';
import { Box, Text, useInput } from 'ink';
import type { HackerNewsClient } from '../../../lib/hackernews.js';
import type { Story, Comment } from '../../../lib/models.js';
import { stripHtml } from '../../formatters.js';
import { useAsync, useScroll, useTerminalSize, renderScrollbar } from '../hooks.js';
import { theme } from '../theme.js';

interface Props {
  client: HackerNewsClient;
  story: Story;
  showToast: (text: string, type?: 'success' | 'error') => void;
}

interface FlatComment {
  id: number;
  by: string;
  text: string;
  publishedAt: Date;
  depth: number;
  childCount: number;
}

export function CommentsView({ client, story, showToast }: Props) {
  const { columns } = useTerminalSize();

  const fetchComments = useCallback(async (): Promise<FlatComment[]> => {
    const comments = await client.listComments(story.id, { limit: 30, recursive: true });
    // Build flat list with depth info
    const flat: FlatComment[] = [];
    const depthMap = new Map<number, number>();

    for (const c of comments) {
      let depth = 0;
      if (c.parentId === story.id) {
        depth = 0;
      } else {
        depth = (depthMap.get(c.parentId) ?? 0) + 1;
      }
      depthMap.set(c.id, depth);

      flat.push({
        id: c.id,
        by: c.by,
        text: stripHtml(c.text),
        publishedAt: c.publishedAt,
        depth,
        childCount: c.childIds.length,
      });
    }
    return flat;
  }, [client, story.id]);

  const { data: comments, loading, error, reload } = useAsync(fetchComments, [story.id]);
  const items = comments ?? [];

  // Build lines for scrollable content
  const contentWidth = Math.max(20, columns - 6);
  const lines: { text: string; color: string; bold?: boolean }[] = [];

  // Story header
  lines.push({ text: story.title, color: theme.text, bold: true });
  lines.push({ text: `${story.score} pts by ${story.by} | ${story.commentCount} comments`, color: theme.textMuted });
  lines.push({ text: '', color: theme.textMuted });
  lines.push({ text: '\u2500'.repeat(Math.min(contentWidth, 60)), color: theme.border });
  lines.push({ text: '', color: theme.textMuted });

  for (const c of items) {
    const indent = '  '.repeat(c.depth);
    const repliesTag = c.childCount > 0 ? ` [${c.childCount} replies]` : '';
    const header = `${indent}${c.by}  ${timeAgo(c.publishedAt)}${repliesTag}`;
    lines.push({ text: header, color: theme.link, bold: c.depth === 0 });

    const bodyLines = wrapText(c.text, contentWidth - c.depth * 2 - 2);
    for (const bl of bodyLines) {
      lines.push({ text: `${indent}  ${bl}`, color: theme.textDim });
    }
    lines.push({ text: '', color: theme.textMuted });
  }

  const { scrollOffset, viewportHeight } = useScroll(lines.length, { active: !loading });
  const visibleLines = lines.slice(scrollOffset, scrollOffset + viewportHeight);
  const scrollbar = renderScrollbar(viewportHeight, lines.length, scrollOffset);

  useInput((input) => {
    if (input === 'r') reload();
    if (input === 'o') {
      import('child_process').then(({ execFile }) => {
        const cmd = process.platform === 'darwin' ? 'open' : 'xdg-open';
        execFile(cmd, [story.hnUrl]);
      });
    }
  });

  return (
    <Box flexDirection="column" flexGrow={1}>
      <Box paddingX={1}>
        <Text color={theme.primary} bold inverse>{' Comments '}</Text>
        <Text color={theme.textMuted}> q=back  o=browser  r=refresh  {'\u2191\u2193'}=scroll</Text>
      </Box>
      <Box paddingLeft={1}>
        <Text color={theme.border}>{'\u2500'.repeat(columns - 2)}</Text>
      </Box>

      {loading ? (
        <Box paddingX={2} paddingY={1}><Text color={theme.primary}>Loading comments...</Text></Box>
      ) : error ? (
        <Box paddingX={2}><Text color={theme.error}>Error: {error}</Text></Box>
      ) : (
        <Box flexDirection="row" flexGrow={1}>
          <Box flexDirection="column" flexGrow={1} paddingX={1}>
            {visibleLines.map((line, i) => (
              <Text key={i} color={line.color} bold={line.bold}>{line.text || ' '}</Text>
            ))}
          </Box>
          <Box flexDirection="column" width={1}>
            {scrollbar.slice(0, viewportHeight).map((ch, i) => (
              <Text key={i} color={ch === '\u2588' ? theme.primary : theme.textMuted}>{ch}</Text>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
}

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function wrapText(text: string, width: number): string[] {
  if (!text) return [''];
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    if (!paragraph.trim()) { lines.push(''); continue; }
    let remaining = paragraph;
    while (remaining.length > width) {
      let breakAt = remaining.lastIndexOf(' ', width);
      if (breakAt <= 0) breakAt = width;
      lines.push(remaining.slice(0, breakAt));
      remaining = remaining.slice(breakAt).trimStart();
    }
    if (remaining) lines.push(remaining);
  }
  return lines.length ? lines : [''];
}

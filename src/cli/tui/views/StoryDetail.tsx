import React, { useMemo } from 'react';
import { Box, Text } from 'ink';
import type { Story } from '../../../lib/models.js';
import { stripHtml } from '../../formatters.js';
import { useScroll, useTerminalSize, renderScrollbar } from '../hooks.js';
import { theme } from '../theme.js';

interface Props {
  story: Story;
}

interface ContentLine {
  text: string;
  type: 'title' | 'meta' | 'separator' | 'link' | 'text';
}

function buildLines(story: Story): ContentLine[] {
  const lines: ContentLine[] = [];

  lines.push({ text: story.title, type: 'title' });
  lines.push({ text: '', type: 'text' });

  const stats: string[] = [];
  stats.push(`${story.score} points`);
  stats.push(`by ${story.by}`);
  stats.push(fmtDate(story.publishedAt));
  stats.push(`${story.commentCount} comments`);
  lines.push({ text: stats.join('  |  '), type: 'meta' });

  if (story.url) {
    lines.push({ text: story.url, type: 'link' });
  }
  lines.push({ text: story.hnUrl, type: 'link' });
  lines.push({ text: '', type: 'text' });
  lines.push({ text: '\u2500', type: 'separator' });
  lines.push({ text: '', type: 'text' });

  if (story.text) {
    const cleaned = stripHtml(story.text);
    for (const line of cleaned.split('\n')) {
      lines.push({ text: line, type: 'text' });
    }
  } else {
    lines.push({ text: 'This is a link post. Press o to open in browser.', type: 'meta' });
  }

  return lines;
}

function renderLine(line: ContentLine, width: number): React.ReactNode {
  switch (line.type) {
    case 'title':
      return <Text bold color={theme.text}>{line.text}</Text>;
    case 'meta':
      return <Text color={theme.textMuted}>{line.text}</Text>;
    case 'separator':
      return <Text color={theme.border}>{'\u2500'.repeat(Math.min(width - 6, 60))}</Text>;
    case 'link':
      return <Text color={theme.link} underline>{line.text}</Text>;
    default:
      return <Text color={theme.text}>{line.text}</Text>;
  }
}

export function StoryDetailView({ story }: Props) {
  const { columns } = useTerminalSize();

  const content = useMemo(() => buildLines(story), [story]);

  const { scrollOffset, viewportHeight, maxScroll } = useScroll(content.length, {
    active: true,
  });

  const visibleLines = content.slice(scrollOffset, scrollOffset + viewportHeight);
  const scrollbar = renderScrollbar(viewportHeight, content.length, scrollOffset);
  const scrollPct =
    content.length <= viewportHeight
      ? 100
      : Math.round((scrollOffset / maxScroll) * 100);

  return (
    <Box flexDirection="row">
      <Box flexDirection="column" flexGrow={1} paddingX={2}>
        {visibleLines.map((line, i) => (
          <Box key={scrollOffset + i}>
            {renderLine(line, columns)}
          </Box>
        ))}
      </Box>
      <Box flexDirection="column" width={1}>
        {scrollbar.slice(0, viewportHeight).map((ch, i) => (
          <Text key={i} color={ch === '\u2588' ? theme.primary : theme.textMuted}>{ch}</Text>
        ))}
      </Box>
      <Box position="absolute" marginLeft={columns - 8}>
        <Text color={theme.textMuted}> {scrollPct}%</Text>
      </Box>
    </Box>
  );
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

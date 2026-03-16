import React, { useState, useCallback } from 'react';
import { Box, Text, useInput } from 'ink';
import type { HackerNewsClient } from '../../../lib/hackernews.js';
import type { Story } from '../../../lib/models.js';
import type { StoryType } from '../../../lib/types.js';
import { useAsync, useListNav, renderScrollbar, useTerminalSize } from '../hooks.js';
import { theme } from '../theme.js';

const STORY_TYPES: StoryType[] = ['top', 'new', 'best', 'ask', 'show', 'job'];
const SEP = '\u2502'; // |

interface Props {
  client: HackerNewsClient;
  onViewComments: (story: Story) => void;
  onViewStory: (story: Story) => void;
  showToast: (text: string, type?: 'success' | 'error') => void;
}

export function StoriesView({ client, onViewComments, onViewStory, showToast }: Props) {
  const { rows, columns } = useTerminalSize();
  const [storyType, setStoryType] = useState<StoryType>('top');

  const fetchStories = useCallback(async () => {
    return client.listStories({ type: storyType, limit: 30 });
  }, [storyType, client]);

  const { data: stories, loading, error, reload } = useAsync(fetchStories, [storyType]);
  const items = stories ?? [];
  const { cursor } = useListNav(items.length, { active: !loading });

  useInput((input, key) => {
    if (loading) return;
    if (key.return && items[cursor]) onViewComments(items[cursor]);
    if (input === 'v' && items[cursor]) onViewStory(items[cursor]);
    if (input === 'r') reload();
    if (input === 'o' && items[cursor]) {
      const url = items[cursor].url || items[cursor].hnUrl;
      import('child_process').then(({ execFile }) => {
        const cmd = process.platform === 'darwin' ? 'open' : 'xdg-open';
        execFile(cmd, [url]);
      });
    }
    if (key.leftArrow && !loading) {
      const idx = STORY_TYPES.indexOf(storyType);
      if (idx > 0) setStoryType(STORY_TYPES[idx - 1]);
    }
    if (key.rightArrow && !loading) {
      const idx = STORY_TYPES.indexOf(storyType);
      if (idx < STORY_TYPES.length - 1) setStoryType(STORY_TYPES[idx + 1]);
    }
  });

  const ITEM_H = 2;
  const reservedRows = 10;
  const viewportItems = Math.max(1, Math.floor((rows - reservedRows) / ITEM_H));
  const scrollStart = Math.max(0, Math.min(cursor - Math.floor(viewportItems / 2), items.length - viewportItems));
  const visible = items.slice(scrollStart, scrollStart + viewportItems);
  const scrollbar = renderScrollbar(viewportItems * ITEM_H, items.length * ITEM_H, scrollStart * ITEM_H);

  const COL = { rank: 4, score: 6, author: 14, time: 7, cmts: 6 };
  const metaW = 2 + COL.rank + 3 + COL.score + 3 + COL.author + 3 + COL.time + 3 + COL.cmts + 3;
  const contentW = Math.max(20, columns - metaW - 2);

  return (
    <Box flexDirection="column" flexGrow={1}>
      <SubTabBar tabs={STORY_TYPES} active={storyType} />

      {loading ? (
        <Box paddingX={2} paddingY={1}><Text color={theme.primary}>Loading...</Text></Box>
      ) : error ? (
        <Box paddingX={2}><Text color={theme.error}>Error: {error}</Text></Box>
      ) : !items.length ? (
        <Box paddingX={2}><Text color={theme.textDim}>No stories.</Text></Box>
      ) : (
        <>
          {/* Header */}
          <Box paddingLeft={1}>
            <Text color={theme.textMuted}>
              {'  '}{pad('#', COL.rank)} <Text color={theme.border}>{SEP}</Text> {rpad('Score', COL.score)} <Text color={theme.border}>{SEP}</Text> {pad('Author', COL.author)} <Text color={theme.border}>{SEP}</Text> {pad('Time', COL.time)} <Text color={theme.border}>{SEP}</Text> {rpad('Cmts', COL.cmts)} <Text color={theme.border}>{SEP}</Text> {'Title'}
            </Text>
          </Box>
          <Box paddingLeft={1}>
            <Text color={theme.border}>{'\u2500'.repeat(columns - 2)}</Text>
          </Box>
          {/* Rows */}
          <Box flexDirection="row" flexGrow={1}>
            <Box flexDirection="column" flexGrow={1}>
              {visible.map((story, i) => {
                const idx = scrollStart + i;
                const sel = idx === cursor;
                const rank = String(idx + 1);
                const domain = story.url ? extractDomain(story.url) : '';
                const title = truncate(story.title, contentW);
                const domainStr = domain ? ` (${domain})` : '';
                const titleWithDomain = truncate(story.title + domainStr, contentW);

                return (
                  <Box key={story.id} flexDirection="column" height={ITEM_H}>
                    <Box>
                      <Text color={sel ? theme.primary : theme.textMuted}>{sel ? '> ' : '  '}</Text>
                      <Text color={theme.textMuted}>{pad(rank, COL.rank)}</Text>
                      <Text color={theme.border}> {SEP} </Text>
                      <Text color={sel ? theme.primaryLight : theme.textDim}>{rpad(String(story.score), COL.score)}</Text>
                      <Text color={theme.border}> {SEP} </Text>
                      <Text color={sel ? theme.link : theme.textDim}>{pad(truncate(story.by, COL.author), COL.author)}</Text>
                      <Text color={theme.border}> {SEP} </Text>
                      <Text color={theme.textMuted}>{pad(timeAgo(story.publishedAt), COL.time)}</Text>
                      <Text color={theme.border}> {SEP} </Text>
                      <Text color={theme.textMuted}>{rpad(String(story.commentCount), COL.cmts)}</Text>
                      <Text color={theme.border}> {SEP} </Text>
                      <Text color={sel ? theme.text : theme.textDim} bold={sel}>{titleWithDomain}</Text>
                    </Box>
                    <Box>
                      <Text>{' '.repeat(metaW)}</Text>
                      <Text color={theme.textMuted} dimColor>{story.text ? truncate(stripBasicHtml(story.text), contentW) : ' '}</Text>
                    </Box>
                  </Box>
                );
              })}
            </Box>
            <Box flexDirection="column" width={1}>
              {scrollbar.slice(0, viewportItems * ITEM_H).map((ch, i) => (
                <Text key={i} color={ch === '\u2588' ? theme.primary : theme.textMuted}>{ch}</Text>
              ))}
            </Box>
          </Box>
          <Box paddingX={2}>
            <Text color={theme.textMuted}>{cursor + 1}/{items.length}</Text>
          </Box>
        </>
      )}
    </Box>
  );
}

function SubTabBar({ tabs, active }: { tabs: readonly string[]; active: string }) {
  return (
    <Box paddingX={1}>
      {tabs.map((st) => (
        <React.Fragment key={st}>
          <Text
            color={active === st ? theme.primary : theme.textMuted}
            bold={active === st}
            inverse={active === st}
          >
            {` ${st} `}
          </Text>
          <Text> </Text>
        </React.Fragment>
      ))}
      <Text color={theme.textMuted}>({'\u2190'}/{'\u2192'})</Text>
    </Box>
  );
}

function pad(s: string, w: number): string {
  return s.length >= w ? s.slice(0, w) : s + ' '.repeat(w - s.length);
}
function rpad(s: string, w: number): string {
  return s.length >= w ? s.slice(0, w) : ' '.repeat(w - s.length) + s;
}
function truncate(s: string, max: number): string {
  if (max <= 0) return '';
  return s.length <= max ? s : s.slice(0, max - 1) + '\u2026';
}
function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}
function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}
function stripBasicHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n/g, ' ')
    .trim();
}

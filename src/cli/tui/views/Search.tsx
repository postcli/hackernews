import React, { useState, useCallback } from 'react';
import { Box, Text, useInput } from 'ink';
import type { HackerNewsClient } from '../../../lib/hackernews.js';
import type { Story } from '../../../lib/models.js';
import { useAsync, useListNav, renderScrollbar, useTerminalSize } from '../hooks.js';
import { theme } from '../theme.js';

const SEP = '\u2502';

interface Props {
  client: HackerNewsClient;
  onViewComments: (story: Story) => void;
  onViewStory: (story: Story) => void;
  showToast: (text: string, type?: 'success' | 'error') => void;
}

export function SearchView({ client, onViewComments, onViewStory, showToast }: Props) {
  const { rows, columns } = useTerminalSize();
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [inputFocused, setInputFocused] = useState(true);

  const fetchResults = useCallback(async () => {
    if (!submittedQuery.trim()) return [];
    return client.search(submittedQuery, { limit: 30 });
  }, [submittedQuery, client]);

  const { data: results, loading, error } = useAsync(fetchResults, [submittedQuery]);
  const items = results ?? [];
  const { cursor } = useListNav(items.length, { active: !inputFocused && !loading });

  useInput((input, key) => {
    if (inputFocused) {
      if (key.return && query.trim()) {
        setSubmittedQuery(query.trim());
        setInputFocused(false);
        return;
      }
      if (key.escape) {
        setInputFocused(false);
        return;
      }
      if (key.backspace || key.delete) {
        setQuery((q) => q.slice(0, -1));
        return;
      }
      if (input && !key.ctrl && !key.meta) {
        setQuery((q) => q + input);
      }
      return;
    }

    // Results mode
    if (input === '/' || key.escape) {
      setInputFocused(true);
      return;
    }
    if (key.return && items[cursor]) onViewComments(items[cursor]);
    if (input === 'v' && items[cursor]) onViewStory(items[cursor]);
    if (input === 'o' && items[cursor]) {
      const url = items[cursor].url || items[cursor].hnUrl;
      import('child_process').then(({ execFile }) => {
        const cmd = process.platform === 'darwin' ? 'open' : 'xdg-open';
        execFile(cmd, [url]);
      });
    }
  });

  const ITEM_H = 2;
  const reservedRows = 12;
  const viewportItems = Math.max(1, Math.floor((rows - reservedRows) / ITEM_H));
  const scrollStart = Math.max(0, Math.min(cursor - Math.floor(viewportItems / 2), items.length - viewportItems));
  const visible = items.slice(scrollStart, scrollStart + viewportItems);
  const scrollbar = renderScrollbar(viewportItems * ITEM_H, items.length * ITEM_H, scrollStart * ITEM_H);

  const COL = { score: 6, author: 14, cmts: 6 };
  const metaW = 2 + COL.score + 3 + COL.author + 3 + COL.cmts + 3;
  const contentW = Math.max(20, columns - metaW - 2);

  return (
    <Box flexDirection="column" flexGrow={1}>
      {/* Search input */}
      <Box paddingX={1} borderStyle={inputFocused ? 'single' : undefined} borderColor={inputFocused ? theme.primary : theme.border}>
        <Text color={theme.primary} bold>Search: </Text>
        <Text color={theme.text}>{query}</Text>
        {inputFocused && <Text color={theme.textMuted}>|</Text>}
        {!inputFocused && submittedQuery && (
          <Text color={theme.textMuted}> (press / to edit)</Text>
        )}
      </Box>

      {!submittedQuery ? (
        <Box paddingX={2} paddingY={1}>
          <Text color={theme.textDim}>Type a search query and press enter.</Text>
        </Box>
      ) : loading ? (
        <Box paddingX={2} paddingY={1}><Text color={theme.primary}>Searching...</Text></Box>
      ) : error ? (
        <Box paddingX={2}><Text color={theme.error}>Error: {error}</Text></Box>
      ) : !items.length ? (
        <Box paddingX={2}><Text color={theme.textDim}>No results for "{submittedQuery}".</Text></Box>
      ) : (
        <>
          <Box paddingLeft={1}>
            <Text color={theme.textMuted}>
              {'  '}{rpad('Score', COL.score)} <Text color={theme.border}>{SEP}</Text> {pad('Author', COL.author)} <Text color={theme.border}>{SEP}</Text> {rpad('Cmts', COL.cmts)} <Text color={theme.border}>{SEP}</Text> {'Title'}
            </Text>
          </Box>
          <Box paddingLeft={1}>
            <Text color={theme.border}>{'\u2500'.repeat(columns - 2)}</Text>
          </Box>
          <Box flexDirection="row" flexGrow={1}>
            <Box flexDirection="column" flexGrow={1}>
              {visible.map((story, i) => {
                const idx = scrollStart + i;
                const sel = idx === cursor;
                const domain = story.url ? ` (${extractDomain(story.url)})` : '';
                const titleWithDomain = truncate(story.title + domain, contentW);

                return (
                  <Box key={story.id} flexDirection="column" height={ITEM_H}>
                    <Box>
                      <Text color={sel ? theme.primary : theme.textMuted}>{sel ? '> ' : '  '}</Text>
                      <Text color={sel ? theme.primaryLight : theme.textDim}>{rpad(String(story.score), COL.score)}</Text>
                      <Text color={theme.border}> {SEP} </Text>
                      <Text color={sel ? theme.link : theme.textDim}>{pad(truncate(story.by, COL.author), COL.author)}</Text>
                      <Text color={theme.border}> {SEP} </Text>
                      <Text color={theme.textMuted}>{rpad(String(story.commentCount), COL.cmts)}</Text>
                      <Text color={theme.border}> {SEP} </Text>
                      <Text color={sel ? theme.text : theme.textDim} bold={sel}>{titleWithDomain}</Text>
                    </Box>
                    <Box>
                      <Text>{' '.repeat(metaW)}</Text>
                      <Text color={theme.textMuted} dimColor>{timeAgo(story.publishedAt)}</Text>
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
            <Text color={theme.textMuted}>{cursor + 1}/{items.length} results</Text>
          </Box>
        </>
      )}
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
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

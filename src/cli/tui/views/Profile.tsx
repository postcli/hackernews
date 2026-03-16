import React from 'react';
import { Box, Text, useInput } from 'ink';
import type { HackerNewsClient } from '../../../lib/hackernews.js';
import { stripHtml } from '../../formatters.js';
import { useAsync, useTerminalSize } from '../hooks.js';
import { theme, LOGO } from '../theme.js';

interface Props {
  client: HackerNewsClient;
}

export function ProfileView({ client }: Props) {
  const { columns } = useTerminalSize();

  const { data, loading, error } = useAsync(async () => {
    const auth = await client.testAuth();
    if (!auth.ok || !auth.username) return null;
    const user = await client.getUser(auth.username);
    return user;
  }, []);

  useInput((input) => {
    if (input === 'o' && data) {
      const url = `https://news.ycombinator.com/user?id=${data.id}`;
      import('child_process').then(({ execFile }) => {
        const cmd = process.platform === 'darwin' ? 'open' : 'xdg-open';
        execFile(cmd, [url]);
      });
    }
  });

  if (loading) {
    return (
      <Box paddingX={2} paddingY={1}>
        <Text color={theme.primary}>Loading profile...</Text>
      </Box>
    );
  }
  if (error) return <Box paddingX={2}><Text color={theme.error}>Error: {error}</Text></Box>;
  if (!data) {
    return (
      <Box flexDirection="column" paddingX={2} paddingY={1}>
        <Text color={theme.textDim}>Not authenticated.</Text>
        <Text color={theme.textMuted}>Run: postcli-hn auth login</Text>
      </Box>
    );
  }

  const joinDate = data.createdAt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Box flexDirection="row" paddingX={2} paddingY={1} gap={3}>
      <Box flexDirection="column">
        {LOGO.map((line, i) => (
          <Text key={i} color={theme.primary}>{line}</Text>
        ))}
      </Box>
      <Box flexDirection="column" gap={0}>
        <Box gap={1}>
          <Text bold color={theme.text}>{data.id}</Text>
          <Text color={theme.primaryLight}>{data.karma} karma</Text>
        </Box>
        <Text color={theme.textMuted}>Joined: {joinDate}</Text>
        <Text color={theme.textMuted}>{data.submittedCount} submissions</Text>
        {data.about && (
          <Box marginTop={1} width={Math.min(columns - 20, 60)}>
            <Text color={theme.textDim}>{stripHtml(data.about)}</Text>
          </Box>
        )}
        <Box marginTop={1}>
          <Text color={theme.link} underline>https://news.ycombinator.com/user?id={data.id}</Text>
        </Box>
      </Box>
    </Box>
  );
}

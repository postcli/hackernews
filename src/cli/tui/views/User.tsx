import React, { useState, useCallback } from 'react';
import { Box, Text, useInput } from 'ink';
import type { HackerNewsClient } from '../../../lib/hackernews.js';
import type { User } from '../../../lib/models.js';
import { stripHtml } from '../../formatters.js';
import { useAsync, useTerminalSize } from '../hooks.js';
import { theme } from '../theme.js';

interface Props {
  client: HackerNewsClient;
}

export function UserView({ client }: Props) {
  const { columns } = useTerminalSize();
  const [username, setUsername] = useState('');
  const [submittedUser, setSubmittedUser] = useState('');
  const [inputFocused, setInputFocused] = useState(true);

  const fetchUser = useCallback(async () => {
    if (!submittedUser.trim()) return null;
    return client.getUser(submittedUser.trim());
  }, [submittedUser, client]);

  const { data: user, loading, error } = useAsync(fetchUser, [submittedUser]);

  useInput((input, key) => {
    if (inputFocused) {
      if (key.return && username.trim()) {
        setSubmittedUser(username.trim());
        setInputFocused(false);
        return;
      }
      if (key.escape) {
        setInputFocused(false);
        return;
      }
      if (key.backspace || key.delete) {
        setUsername((u) => u.slice(0, -1));
        return;
      }
      if (input && !key.ctrl && !key.meta) {
        setUsername((u) => u + input);
      }
      return;
    }

    if (input === '/' || key.escape) {
      setInputFocused(true);
      return;
    }
    if (input === 'o' && user) {
      const url = `https://news.ycombinator.com/user?id=${user.id}`;
      import('child_process').then(({ execFile }) => {
        const cmd = process.platform === 'darwin' ? 'open' : 'xdg-open';
        execFile(cmd, [url]);
      });
    }
  });

  return (
    <Box flexDirection="column" flexGrow={1}>
      {/* Username input */}
      <Box paddingX={1} borderStyle={inputFocused ? 'single' : undefined} borderColor={inputFocused ? theme.primary : theme.border}>
        <Text color={theme.primary} bold>Username: </Text>
        <Text color={theme.text}>{username}</Text>
        {inputFocused && <Text color={theme.textMuted}>|</Text>}
        {!inputFocused && submittedUser && (
          <Text color={theme.textMuted}> (press / to edit)</Text>
        )}
      </Box>

      {!submittedUser ? (
        <Box paddingX={2} paddingY={1}>
          <Text color={theme.textDim}>Type a username and press enter to look up their profile.</Text>
        </Box>
      ) : loading ? (
        <Box paddingX={2} paddingY={1}><Text color={theme.primary}>Loading user...</Text></Box>
      ) : error ? (
        <Box paddingX={2}><Text color={theme.error}>Error: {error}</Text></Box>
      ) : !user ? (
        <Box paddingX={2}><Text color={theme.textDim}>User not found.</Text></Box>
      ) : (
        <UserProfile user={user} columns={columns} />
      )}
    </Box>
  );
}

function UserProfile({ user, columns }: { user: User; columns: number }) {
  const joinDate = user.createdAt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Box flexDirection="column" paddingX={2} paddingY={1} gap={0}>
      <Box gap={1}>
        <Text bold color={theme.text}>{user.id}</Text>
        <Text color={theme.primaryLight}>{user.karma} karma</Text>
      </Box>
      <Text color={theme.textMuted}>Joined: {joinDate}</Text>
      <Text color={theme.textMuted}>{user.submittedCount} submissions</Text>
      {user.about && (
        <Box marginTop={1} width={Math.min(columns - 6, 80)}>
          <Text color={theme.textDim}>{stripHtml(user.about)}</Text>
        </Box>
      )}
      <Box marginTop={1}>
        <Text color={theme.link} underline>https://news.ycombinator.com/user?id={user.id}</Text>
      </Box>
    </Box>
  );
}

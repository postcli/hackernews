import React, { useState, useCallback } from 'react';
import { Box, Text, useApp, useInput, useStdout } from 'ink';
import type { HackerNewsClient } from '../../lib/hackernews.js';
import type { Story } from '../../lib/models.js';
import { StoriesView } from './views/Stories.js';
import { StoryDetailView } from './views/StoryDetail.js';
import { CommentsView } from './views/Comments.js';
import { SearchView } from './views/Search.js';
import { UserView } from './views/User.js';
import { ProfileView } from './views/Profile.js';
import { theme, LOGO_HEADER } from './theme.js';
import { useToast } from './hooks.js';

const TABS = ['stories', 'comments', 'search', 'user', 'profile'] as const;
type Tab = (typeof TABS)[number];

const TAB_LABELS: Record<Tab, string> = {
  stories: 'Stories',
  comments: 'Comments',
  search: 'Search',
  user: 'User',
  profile: 'Me',
};

interface AppProps {
  client: HackerNewsClient;
}

type Screen =
  | { type: 'list' }
  | { type: 'story-detail'; story: Story }
  | { type: 'story-comments'; story: Story };

export function App({ client }: AppProps) {
  const { exit } = useApp();
  const { stdout } = useStdout();
  const termRows = stdout?.rows ?? 24;
  const [tab, setTab] = useState<Tab>('stories');
  const [screen, setScreen] = useState<Screen>({ type: 'list' });
  const { toast, showToast } = useToast();

  useInput((input, key) => {
    if (screen.type !== 'list') {
      if (input === 'q' || key.escape) {
        setScreen({ type: 'list' });
      }
      if (input === 'o' && screen.type === 'story-detail' && screen.story.url) {
        import('child_process').then(({ execFile }) => {
          const cmd = process.platform === 'darwin' ? 'open' : 'xdg-open';
          execFile(cmd, [screen.story.url!]);
        });
      }
      if (input === 'o' && screen.type === 'story-comments') {
        import('child_process').then(({ execFile }) => {
          const cmd = process.platform === 'darwin' ? 'open' : 'xdg-open';
          execFile(cmd, [screen.story.hnUrl]);
        });
      }
      return;
    }

    if (input === 'q') {
      exit();
      return;
    }

    const num = parseInt(input, 10);
    if (num >= 1 && num <= TABS.length) {
      setTab(TABS[num - 1]);
    }
    if (key.tab) {
      const idx = TABS.indexOf(tab);
      setTab(TABS[(idx + 1) % TABS.length]);
    }
  });

  const handleViewComments = useCallback((story: Story) => {
    setScreen({ type: 'story-comments', story });
  }, []);

  const handleViewStory = useCallback((story: Story) => {
    setScreen({ type: 'story-detail', story });
  }, []);

  return (
    <Box flexDirection="column" width="100%" height={termRows} overflowY="hidden">
      {/* Header: logo + tabs */}
      <Box paddingX={1} borderStyle="round" borderColor={theme.border}>
        <Box flexDirection="column" marginRight={1}>
          {LOGO_HEADER.map((line, i) => (
            <Text key={i} color={theme.primary} bold>{line}</Text>
          ))}
        </Box>
        <Box flexDirection="column" justifyContent="center">
          <Box gap={1}>
            <Text color={theme.primaryLight} bold>PostCLI</Text>
            <Text color={theme.textMuted}>hackernews</Text>
            {toast && (
              <Text color={toast.type === 'success' ? theme.success : theme.error}>
                {toast.text}
              </Text>
            )}
          </Box>
          <Box gap={0}>
            {screen.type !== 'list' ? (
              <Text color={theme.text} bold wrap="truncate">
                {screen.type === 'story-detail' ? screen.story.title : `Comments: ${screen.story.title}`}
              </Text>
            ) : (
              TABS.map((t, i) => (
                <React.Fragment key={t}>
                  <Text
                    color={tab === t ? theme.primary : theme.textMuted}
                    bold={tab === t}
                    inverse={tab === t}
                  >
                    {` ${i + 1} ${TAB_LABELS[t]} `}
                  </Text>
                  <Text> </Text>
                </React.Fragment>
              ))
            )}
          </Box>
        </Box>
      </Box>
      {/* Content */}
      <Box flexDirection="column" flexGrow={1} overflowY="hidden">
        {screen.type === 'story-detail' ? (
          <StoryDetailView story={screen.story} />
        ) : screen.type === 'story-comments' ? (
          <CommentsView client={client} story={screen.story} showToast={showToast} />
        ) : (
          <>
            {tab === 'stories' && (
              <StoriesView
                client={client}
                onViewComments={handleViewComments}
                onViewStory={handleViewStory}
                showToast={showToast}
              />
            )}
            {tab === 'comments' && (
              <Box paddingX={2} paddingY={1}>
                <Text color={theme.textDim}>Select a story from the Stories tab and press enter to view comments.</Text>
              </Box>
            )}
            {tab === 'search' && (
              <SearchView
                client={client}
                onViewComments={handleViewComments}
                onViewStory={handleViewStory}
                showToast={showToast}
              />
            )}
            {tab === 'user' && <UserView client={client} />}
            {tab === 'profile' && <ProfileView client={client} />}
          </>
        )}
      </Box>
      {/* Footer */}
      <Footer screen={screen} tab={tab} />
    </Box>
  );
}

function Footer({ screen, tab }: { screen: Screen; tab: Tab }) {
  let keys: [string, string][];
  if (screen.type === 'story-detail') {
    keys = [['\u2191\u2193', 'scroll'], ['d/u', 'page'], ['o', 'browser'], ['q', 'back']];
  } else if (screen.type === 'story-comments') {
    keys = [['\u2191\u2193', 'nav'], ['o', 'browser'], ['q', 'back']];
  } else if (tab === 'stories') {
    keys = [['\u2191\u2193', 'nav'], ['\u2190\u2192', 'type'], ['enter', 'comments'], ['v', 'view'], ['o', 'browser'], ['r', 'refresh'], ['q', 'quit']];
  } else if (tab === 'search') {
    keys = [['/', 'search'], ['\u2191\u2193', 'nav'], ['enter', 'comments'], ['o', 'browser'], ['q', 'quit']];
  } else if (tab === 'user') {
    keys = [['/', 'lookup'], ['o', 'browser'], ['q', 'quit']];
  } else if (tab === 'profile') {
    keys = [['o', 'browser'], ['q', 'quit']];
  } else {
    keys = [['\u2191\u2193', 'nav'], ['enter', 'open'], ['r', 'refresh'], ['q', 'quit']];
  }

  return (
    <Box paddingX={1}>
      {keys.map(([key, label]) => (
        <Box key={key + label}>
          <Text color={theme.primary} bold> {key}</Text>
          <Text color={theme.textMuted}> {label} </Text>
        </Box>
      ))}
    </Box>
  );
}

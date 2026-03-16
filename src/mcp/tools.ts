import { z } from 'zod';
import { getClient } from '../client.js';
import type { StoryType } from '../lib/types.js';

export interface ToolDef {
  name: string;
  description: string;
  schema: z.ZodObject<any>;
  handler: (args: any) => Promise<string>;
}

function json(obj: unknown): string {
  return JSON.stringify(obj, null, 2);
}

export const tools: ToolDef[] = [
  {
    name: 'test_connection',
    description: 'Test HackerNews authentication status',
    schema: z.object({}),
    handler: async () => {
      const client = getClient();
      const auth = await client.testAuth();
      if (auth.ok) return json({ authenticated: true, username: auth.username });
      return json({ authenticated: false, message: 'Read-only mode. Login for write operations.' });
    },
  },
  {
    name: 'list_stories',
    description: 'List HackerNews stories. Types: top, new, best, ask, show, job.',
    schema: z.object({
      type: z.enum(['top', 'new', 'best', 'ask', 'show', 'job']).optional().default('top').describe('Story type'),
      limit: z.number().optional().default(30).describe('Max stories to return'),
      offset: z.number().optional().default(0).describe('Offset for pagination'),
    }),
    handler: async ({ type, limit, offset }) => {
      const client = getClient();
      const stories = await client.listStories({ type: type as StoryType, limit, offset });
      return json(stories.map((s) => s.toData()));
    },
  },
  {
    name: 'get_story',
    description: 'Get a HackerNews story by ID with full details',
    schema: z.object({
      id: z.number().describe('Story ID'),
    }),
    handler: async ({ id }) => {
      const client = getClient();
      const story = await client.getStory(id);
      return json(story.toData());
    },
  },
  {
    name: 'list_comments',
    description: 'List comments on a HackerNews story',
    schema: z.object({
      story_id: z.number().describe('Story ID'),
      limit: z.number().optional().default(20).describe('Max top-level comments'),
      recursive: z.boolean().optional().default(false).describe('Include reply threads'),
    }),
    handler: async ({ story_id, limit, recursive }) => {
      const client = getClient();
      const comments = await client.listComments(story_id, { limit, recursive });
      return json(comments.map((c) => c.toData()));
    },
  },
  {
    name: 'get_comment',
    description: 'Get a single comment by ID',
    schema: z.object({
      id: z.number().describe('Comment ID'),
    }),
    handler: async ({ id }) => {
      const client = getClient();
      const comment = await client.getComment(id);
      return json(comment.toData());
    },
  },
  {
    name: 'get_user',
    description: 'Get a HackerNews user profile by username',
    schema: z.object({
      username: z.string().describe('HN username'),
    }),
    handler: async ({ username }) => {
      const client = getClient();
      const user = await client.getUser(username);
      return json(user.toData());
    },
  },
  {
    name: 'search_stories',
    description: 'Search HackerNews stories by keyword (via Algolia)',
    schema: z.object({
      query: z.string().describe('Search query'),
      limit: z.number().optional().default(20).describe('Max results'),
      sort_by_date: z.boolean().optional().default(false).describe('Sort by date instead of relevance'),
      tags: z.string().optional().describe('Filter: "ask_hn", "show_hn", "story"'),
    }),
    handler: async ({ query, limit, sort_by_date, tags }) => {
      const client = getClient();
      const stories = await client.search(query, { limit, sortByDate: sort_by_date, tags });
      return json(stories.map((s) => s.toData()));
    },
  },
  {
    name: 'list_past_stories',
    description: "List yesterday's top HackerNews stories ranked by score",
    schema: z.object({
      limit: z.number().optional().default(30).describe('Max stories to return'),
    }),
    handler: async ({ limit }) => {
      const client = getClient();
      const stories = await client.listPastStories({ limit });
      return json(stories.map((s) => s.toData()));
    },
  },
  {
    name: 'list_recent_comments',
    description: 'List recent global comments from HackerNews',
    schema: z.object({
      limit: z.number().optional().default(20).describe('Max comments to return'),
    }),
    handler: async ({ limit }) => {
      const client = getClient();
      const comments = await client.listRecentComments({ limit });
      return json(comments.map((c) => c.toData()));
    },
  },
  {
    name: 'list_threads',
    description: "List a user's comment threads on HackerNews (requires auth if no username provided)",
    schema: z.object({
      username: z.string().optional().describe('HN username (defaults to authenticated user)'),
      limit: z.number().optional().default(20).describe('Max comments to return'),
    }),
    handler: async ({ username, limit }) => {
      const client = getClient();
      let user = username;
      if (!user) {
        const auth = await client.testAuth();
        if (!auth.ok || !auth.username) {
          throw new Error('Not authenticated and no username provided.');
        }
        user = auth.username;
      }
      const comments = await client.listThreads(user, { limit });
      return json(comments.map((c) => c.toData()));
    },
  },
  {
    name: 'submit_link',
    description: 'Submit a link to HackerNews (requires auth)',
    schema: z.object({
      title: z.string().describe('Story title'),
      url: z.string().describe('URL to submit'),
    }),
    handler: async ({ title, url }) => {
      const client = getClient();
      await client.submit({ title, url });
      return json({ ok: true, message: 'Story submitted' });
    },
  },
  {
    name: 'submit_text',
    description: 'Submit a text post to HackerNews (Ask HN, Show HN, etc.) (requires auth)',
    schema: z.object({
      title: z.string().describe('Story title (prefix with "Ask HN:" or "Show HN:" as needed)'),
      text: z.string().describe('Post body text'),
    }),
    handler: async ({ title, text }) => {
      const client = getClient();
      await client.submit({ title, text });
      return json({ ok: true, message: 'Text post submitted' });
    },
  },
  {
    name: 'comment',
    description: 'Comment on a story or reply to a comment (requires auth)',
    schema: z.object({
      parent_id: z.number().describe('ID of the story or comment to reply to'),
      text: z.string().describe('Comment text'),
    }),
    handler: async ({ parent_id, text }) => {
      const client = getClient();
      await client.comment(parent_id, text);
      return json({ ok: true, message: 'Comment posted' });
    },
  },
  {
    name: 'upvote',
    description: 'Upvote a story or comment (requires auth)',
    schema: z.object({
      id: z.number().describe('Item ID to upvote'),
    }),
    handler: async ({ id }) => {
      const client = getClient();
      await client.upvote(id);
      return json({ ok: true });
    },
  },
];

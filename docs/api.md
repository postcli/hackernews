# Programmatic API Reference

Use `HackerNewsClient` directly for programmatic access to HackerNews.

```typescript
import { HackerNewsClient } from '@postcli/hackernews/client';
```

## Constructor

```typescript
const client = new HackerNewsClient({
  cookie?: string,              // HN auth cookie (for write operations)
  maxRequestsPerSecond?: number, // Rate limiting (optional)
});
```

---

## Read Methods

### listStories

List stories from the HackerNews front page or other feeds.

```typescript
listStories(options?: {
  type?: StoryType,  // "top" | "new" | "best" | "ask" | "show" | "job" (default: "top")
  limit?: number,    // Default: 30
  offset?: number,   // Default: 0
}): Promise<Story[]>
```

**Returns:** Array of `Story` objects with fields: `id`, `title`, `url`, `text`, `by`, `score`, `commentCount`, `publishedAt`, `hnUrl`, `childIds`.

```typescript
const stories = await client.listStories({ type: 'top', limit: 10 });
for (const s of stories) {
  console.log(s.title, s.score, s.by);
}
```

---

### getStory

Get a single story by ID.

```typescript
getStory(id: number): Promise<Story>
```

Throws if the item is not found or is not a story/job type.

```typescript
const story = await client.getStory(1);
console.log(story.title, story.by);
```

---

### getComment

Get a single comment by ID.

```typescript
getComment(id: number): Promise<Comment>
```

Throws if the item is not found or is not a comment type.

```typescript
const comment = await client.getComment(15);
console.log(comment.text, comment.by);
```

---

### listComments

List comments on a story.

```typescript
listComments(storyId: number, options?: {
  limit?: number,      // Default: 20
  recursive?: boolean, // Default: false (top-level only)
}): Promise<Comment[]>
```

**Returns:** Array of `Comment` objects with fields: `id`, `by`, `text`, `publishedAt`, `parentId`, `childIds`, `dead`.

```typescript
const comments = await client.listComments(1234, { limit: 10 });
```

---

### getUser

Get a user profile by username.

```typescript
getUser(username: string): Promise<User>
```

**Returns:** `User` with fields: `id`, `karma`, `createdAt`, `about`, `submittedCount`.

```typescript
const user = await client.getUser('pg');
console.log(user.karma, user.createdAt);
```

---

### search

Search HN stories using the Algolia API.

```typescript
search(query: string, options?: {
  limit?: number,       // Default: 20
  sortByDate?: boolean, // Default: false (sort by relevance)
  tags?: string,        // Algolia tag filter (e.g. "story", "author_pg")
}): Promise<Story[]>
```

```typescript
const results = await client.search('typescript', { limit: 5 });
```

---

### listPastStories

List yesterday's top front-page stories ranked by score (via Algolia).

```typescript
listPastStories(options?: {
  limit?: number, // Default: 30
}): Promise<Story[]>
```

```typescript
const yesterday = await client.listPastStories({ limit: 10 });
```

---

### listRecentComments

List global recent comments via Algolia (sorted by date).

```typescript
listRecentComments(options?: {
  limit?: number, // Default: 20
}): Promise<Comment[]>
```

```typescript
const recent = await client.listRecentComments({ limit: 5 });
```

---

### listThreads

List a user's recent comment threads via Algolia.

```typescript
listThreads(username: string, options?: {
  limit?: number, // Default: 20
}): Promise<Comment[]>
```

```typescript
const threads = await client.listThreads('pg', { limit: 10 });
```

---

## Write Methods

All write methods require a valid `cookie` in the constructor config.

### testAuth

Test if the current cookie is valid.

```typescript
testAuth(): Promise<{ ok: boolean; username?: string }>
```

```typescript
const auth = await client.testAuth();
if (auth.ok) console.log('Logged in as', auth.username);
```

---

### login (static)

Login with username and password, returns the cookie value.

```typescript
static login(username: string, password: string): Promise<string>
```

```typescript
const cookie = await HackerNewsClient.login('myuser', 'mypassword');
const client = new HackerNewsClient({ cookie });
```

---

### submit

Submit a new story (link or text post).

```typescript
submit(options: {
  title: string,
  url?: string,   // Link submission
  text?: string,  // Text/Ask HN submission
}): Promise<void>
```

```typescript
await client.submit({ title: 'My Project', url: 'https://example.com' });
await client.submit({ title: 'Ask HN: Best CLI tools?', text: 'Looking for recommendations...' });
```

---

### comment

Comment on a story or reply to a comment.

```typescript
comment(parentId: number, text: string): Promise<void>
```

```typescript
await client.comment(1234, 'Great story!');
```

---

### upvote

Upvote a story or comment.

```typescript
upvote(itemId: number): Promise<void>
```

```typescript
await client.upvote(1234);
```

---

## Types

```typescript
import type { StoryData, CommentData, UserData, StoryType } from '@postcli/hackernews/client';
```

### StoryType

```typescript
type StoryType = 'top' | 'new' | 'best' | 'ask' | 'show' | 'job';
```

### StoryData

```typescript
interface StoryData {
  id: number;
  title: string;
  url?: string;
  text?: string;
  by: string;
  score: number;
  commentCount: number;
  publishedAt: Date;
  hnUrl: string;
}
```

### CommentData

```typescript
interface CommentData {
  id: number;
  by: string;
  text: string;
  publishedAt: Date;
  parentId: number;
  childIds: number[];
  dead: boolean;
}
```

### UserData

```typescript
interface UserData {
  id: string;
  karma: number;
  createdAt: Date;
  about?: string;
  submittedCount: number;
}
```

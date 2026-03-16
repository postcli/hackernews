import { HttpClient, type HttpClientConfig } from './http.js';
import { Story, Comment, User } from './models.js';
import type { HNItem, HNUser, StoryType } from './types.js';

const STORY_ENDPOINTS: Record<StoryType, string> = {
  top: '/topstories',
  new: '/newstories',
  best: '/beststories',
  ask: '/askstories',
  show: '/showstories',
  job: '/jobstories',
};

export interface HackerNewsClientConfig {
  cookie?: string;
  maxRequestsPerSecond?: number;
}

export class HackerNewsClient {
  private http: HttpClient;

  constructor(config?: HackerNewsClientConfig) {
    this.http = new HttpClient({
      cookie: config?.cookie,
      maxRequestsPerSecond: config?.maxRequestsPerSecond,
    });
  }

  // ── Read operations (public Firebase API) ──────────────────

  /** Get a single item (story, comment, poll, job) by ID */
  async getItem(id: number): Promise<HNItem | null> {
    return this.http.apiGet<HNItem | null>(`/item/${id}`);
  }

  /** Get a story by ID */
  async getStory(id: number): Promise<Story> {
    const item = await this.getItem(id);
    if (!item) throw new Error(`Item ${id} not found`);
    if (item.type !== 'story' && item.type !== 'job') {
      throw new Error(`Item ${id} is a ${item.type}, not a story`);
    }
    return new Story(item);
  }

  /** Get a comment by ID */
  async getComment(id: number): Promise<Comment> {
    const item = await this.getItem(id);
    if (!item) throw new Error(`Comment ${id} not found`);
    if (item.type !== 'comment') {
      throw new Error(`Item ${id} is a ${item.type}, not a comment`);
    }
    return new Comment(item);
  }

  /** List story IDs for a given type (top, new, best, ask, show, job) */
  async listStoryIds(type: StoryType = 'top'): Promise<number[]> {
    const endpoint = STORY_ENDPOINTS[type];
    if (!endpoint) throw new Error(`Unknown story type: ${type}`);
    return this.http.apiGet<number[]>(endpoint);
  }

  /** List stories with full details */
  async listStories(options?: {
    type?: StoryType;
    limit?: number;
    offset?: number;
  }): Promise<Story[]> {
    const { type = 'top', limit = 30, offset = 0 } = options ?? {};
    const ids = await this.listStoryIds(type);
    const slice = ids.slice(offset, offset + limit);
    const items = await Promise.all(slice.map((id) => this.getItem(id)));
    return items.filter((i): i is HNItem => i !== null && !i.deleted).map((i) => new Story(i));
  }

  /** Get comments for a story (top-level only by default, or recursive) */
  async listComments(storyId: number, options?: {
    limit?: number;
    recursive?: boolean;
  }): Promise<Comment[]> {
    const { limit = 20, recursive = false } = options ?? {};
    const story = await this.getItem(storyId);
    if (!story?.kids?.length) return [];

    const topIds = story.kids.slice(0, limit);
    const topComments = await this.fetchComments(topIds);

    if (!recursive) return topComments;

    const all: Comment[] = [];
    const queue = [...topComments];
    while (queue.length > 0 && all.length < limit * 3) {
      const comment = queue.shift()!;
      all.push(comment);
      if (comment.childIds.length > 0) {
        const children = await this.fetchComments(comment.childIds.slice(0, 5));
        queue.push(...children);
      }
    }
    return all;
  }

  private async fetchComments(ids: number[]): Promise<Comment[]> {
    const items = await Promise.all(ids.map((id) => this.getItem(id)));
    return items
      .filter((i): i is HNItem => i !== null && !i.deleted && i.type === 'comment')
      .map((i) => new Comment(i));
  }

  /** Get a user profile */
  async getUser(username: string): Promise<User> {
    const raw = await this.http.apiGet<HNUser | null>(`/user/${username}`);
    if (!raw) throw new Error(`User "${username}" not found`);
    return new User(raw);
  }

  /** Get the current max item ID */
  async maxItemId(): Promise<number> {
    return this.http.apiGet<number>('/maxitem');
  }

  /** Search HN stories using Algolia API */
  async search(query: string, options?: {
    limit?: number;
    sortByDate?: boolean;
    tags?: string;
  }): Promise<Story[]> {
    const { limit = 20, sortByDate = false, tags } = options ?? {};
    const endpoint = sortByDate ? 'search_by_date' : 'search';
    const params = new URLSearchParams({ query, hitsPerPage: String(limit) });
    if (tags) params.set('tags', tags);

    const url = `https://hn.algolia.com/api/v1/${endpoint}?${params}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Algolia search failed: HTTP ${res.status}`);
    const data = await res.json() as any;

    return (data.hits ?? []).map((hit: any) => new Story({
      id: Number(hit.objectID),
      type: 'story',
      title: hit.title ?? '',
      url: hit.url,
      by: hit.author,
      time: hit.created_at_i,
      score: hit.points ?? 0,
      descendants: hit.num_comments ?? 0,
      kids: [],
    }));
  }

  // ── Algolia-based feeds ──────────────────────────────────

  /** List yesterday's top stories ranked by score (HN /front page) */
  async listPastStories(options?: { limit?: number }): Promise<Story[]> {
    const { limit = 30 } = options ?? {};
    const now = new Date();
    const yesterdayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterdayStart = new Date(yesterdayEnd.getTime() - 86400000);
    const startTs = Math.floor(yesterdayStart.getTime() / 1000);
    const endTs = Math.floor(yesterdayEnd.getTime() / 1000);

    const params = new URLSearchParams({
      tags: 'front_page',
      numericFilters: `created_at_i>${startTs},created_at_i<${endTs}`,
      hitsPerPage: String(limit),
    });

    const url = `https://hn.algolia.com/api/v1/search?${params}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Algolia search failed: HTTP ${res.status}`);
    const data = await res.json() as any;

    return (data.hits ?? []).map((hit: any) => new Story({
      id: Number(hit.objectID),
      type: 'story',
      title: hit.title ?? '',
      url: hit.url,
      by: hit.author,
      time: hit.created_at_i,
      score: hit.points ?? 0,
      descendants: hit.num_comments ?? 0,
      kids: [],
    }));
  }

  /** List global recent comments via Algolia */
  async listRecentComments(options?: { limit?: number }): Promise<Comment[]> {
    const { limit = 20 } = options ?? {};
    const params = new URLSearchParams({
      tags: 'comment',
      hitsPerPage: String(limit),
    });

    const url = `https://hn.algolia.com/api/v1/search_by_date?${params}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Algolia search failed: HTTP ${res.status}`);
    const data = await res.json() as any;

    return (data.hits ?? []).map((hit: any) => new Comment({
      id: Number(hit.objectID),
      type: 'comment',
      by: hit.author,
      text: hit.comment_text ?? '',
      time: hit.created_at_i,
      parent: hit.parent_id ? Number(hit.parent_id) : 0,
      kids: [],
    }));
  }

  /** List a user's comment threads via Algolia */
  async listThreads(username: string, options?: { limit?: number }): Promise<Comment[]> {
    const { limit = 20 } = options ?? {};
    const params = new URLSearchParams({
      tags: `comment,author_${username}`,
      hitsPerPage: String(limit),
    });

    const url = `https://hn.algolia.com/api/v1/search_by_date?${params}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Algolia search failed: HTTP ${res.status}`);
    const data = await res.json() as any;

    return (data.hits ?? []).map((hit: any) => new Comment({
      id: Number(hit.objectID),
      type: 'comment',
      by: hit.author,
      text: hit.comment_text ?? '',
      time: hit.created_at_i,
      parent: hit.parent_id ? Number(hit.parent_id) : 0,
      kids: [],
    }));
  }

  // ── Write operations (web interface) ───────────────────────

  /** Test if the current cookie is valid */
  async testAuth(): Promise<{ ok: boolean; username?: string }> {
    if (!this.http.isAuthenticated()) {
      return { ok: false };
    }
    const html = await this.http.webGet('/news');
    const match = html.match(/user\?id=([^"&]+)/);
    if (match) {
      return { ok: true, username: match[1] };
    }
    return { ok: false };
  }

  /** Login with username and password, returns cookie value */
  static async login(username: string, password: string): Promise<string> {
    const body = new URLSearchParams({
      acct: username,
      pw: password,
      goto: 'news',
    }).toString();

    const res = await fetch('https://news.ycombinator.com/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      },
      body,
      redirect: 'manual',
    });

    const setCookie = res.headers.getSetCookie?.() ?? [];
    for (const header of setCookie) {
      const match = header.match(/^user=([^;]+)/);
      if (match && match[1] !== '') {
        return match[1];
      }
    }

    throw new Error('Login failed. Check your username and password.');
  }

  /** Submit a new story (link or text post) */
  async submit(options: {
    title: string;
    url?: string;
    text?: string;
  }): Promise<void> {
    this.requireAuth();

    // Step 1: GET /submit to obtain the fnid (form nonce)
    const html = await this.http.webGet('/submit');
    const fnidMatch = html.match(/name="fnid"\s+value="([^"]+)"/);
    if (!fnidMatch) {
      throw new Error('Could not get submission form. Are you logged in?');
    }
    const fnid = fnidMatch[1];

    // Step 2: POST /r with title + url or text
    const data: Record<string, string> = {
      fnid,
      fnop: 'submit-page',
      title: options.title,
      url: options.url ?? '',
      text: options.text ?? '',
    };

    const res = await this.http.webPost('/r', data);

    if (res.body.includes('Unknown or expired link')) {
      throw new Error('Submission form expired. Try again.');
    }
    if (res.body.includes('You have to wait')) {
      const waitMatch = res.body.match(/You have to wait (\d+) /);
      throw new Error(`Rate limited. Wait ${waitMatch?.[1] ?? 'a few'} minutes before submitting.`);
    }
    // A redirect (302) to the new item means success
    if (res.status !== 302 && !res.body.includes('item?id=')) {
      if (res.body.includes('please confirm') || res.body.includes('already been submitted')) {
        throw new Error('This URL has already been submitted. Consider commenting on the existing submission.');
      }
      throw new Error('Submission may have failed. Check your HN profile to verify.');
    }
  }

  /** Comment on a story or reply to a comment */
  async comment(parentId: number, text: string): Promise<void> {
    this.requireAuth();

    // Step 1: GET the item page to find the comment form hmac
    const html = await this.http.webGet(`/item?id=${parentId}`);
    const hmacMatch = html.match(/name="hmac"\s+value="([^"]+)"/);
    if (!hmacMatch) {
      throw new Error(`Could not find comment form for item ${parentId}. Item may not exist or comments may be closed.`);
    }
    const hmac = hmacMatch[1];

    // Step 2: POST the comment
    const data: Record<string, string> = {
      parent: String(parentId),
      goto: `item?id=${parentId}`,
      hmac,
      text,
    };

    const res = await this.http.webPost('/comment', data);

    if (res.body.includes('Unknown or expired link')) {
      throw new Error('Comment form expired. Try again.');
    }
    if (res.body.includes("You're posting too fast")) {
      throw new Error('Rate limited. Wait a moment before commenting.');
    }
  }

  /** Upvote an item (story or comment) */
  async upvote(itemId: number): Promise<void> {
    this.requireAuth();

    // Get the item page to find the upvote auth token
    const html = await this.http.webGet(`/item?id=${itemId}`);
    const voteMatch = html.match(new RegExp(`vote\\?id=${itemId}&amp;how=up&amp;auth=([a-f0-9]+)`));
    if (!voteMatch) {
      throw new Error(`Could not find upvote link for item ${itemId}. You may have already voted, or the item does not exist.`);
    }
    const auth = voteMatch[1];

    await this.http.webGet(`/vote?id=${itemId}&how=up&auth=${auth}`);
  }

  private requireAuth(): void {
    if (!this.http.isAuthenticated()) {
      throw new Error('Not authenticated. Run: postcli-hn auth login');
    }
  }
}

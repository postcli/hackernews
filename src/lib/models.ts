import type { HNItem, HNUser, StoryData, CommentData, UserData } from './types.js';

const HN_BASE = 'https://news.ycombinator.com';

export class Story {
  readonly id: number;
  readonly title: string;
  readonly url?: string;
  readonly text?: string;
  readonly by: string;
  readonly score: number;
  readonly commentCount: number;
  readonly publishedAt: Date;
  readonly hnUrl: string;
  readonly childIds: number[];

  constructor(raw: HNItem) {
    this.id = raw.id;
    this.title = raw.title ?? '';
    this.url = raw.url;
    this.text = raw.text;
    this.by = raw.by ?? '[deleted]';
    this.score = raw.score ?? 0;
    this.commentCount = raw.descendants ?? 0;
    this.publishedAt = new Date((raw.time ?? 0) * 1000);
    this.hnUrl = `${HN_BASE}/item?id=${raw.id}`;
    this.childIds = raw.kids ?? [];
  }

  toData(): StoryData {
    return {
      id: this.id,
      title: this.title,
      url: this.url,
      text: this.text,
      by: this.by,
      score: this.score,
      commentCount: this.commentCount,
      publishedAt: this.publishedAt,
      hnUrl: this.hnUrl,
    };
  }
}

export class Comment {
  readonly id: number;
  readonly by: string;
  readonly text: string;
  readonly publishedAt: Date;
  readonly parentId: number;
  readonly childIds: number[];
  readonly dead: boolean;

  constructor(raw: HNItem) {
    this.id = raw.id;
    this.by = raw.by ?? '[deleted]';
    this.text = raw.text ?? '';
    this.publishedAt = new Date((raw.time ?? 0) * 1000);
    this.parentId = raw.parent ?? 0;
    this.childIds = raw.kids ?? [];
    this.dead = raw.dead ?? false;
  }

  toData(): CommentData {
    return {
      id: this.id,
      by: this.by,
      text: this.text,
      publishedAt: this.publishedAt,
      parentId: this.parentId,
      childIds: this.childIds,
      dead: this.dead,
    };
  }
}

export class User {
  readonly id: string;
  readonly karma: number;
  readonly createdAt: Date;
  readonly about?: string;
  readonly submittedCount: number;

  constructor(raw: HNUser) {
    this.id = raw.id;
    this.karma = raw.karma;
    this.createdAt = new Date(raw.created * 1000);
    this.about = raw.about;
    this.submittedCount = raw.submitted?.length ?? 0;
  }

  toData(): UserData {
    return {
      id: this.id,
      karma: this.karma,
      createdAt: this.createdAt,
      about: this.about,
      submittedCount: this.submittedCount,
    };
  }
}

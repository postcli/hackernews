// HackerNews Firebase API response types

export interface HNItem {
  id: number;
  type: 'story' | 'comment' | 'job' | 'poll' | 'pollopt';
  by?: string;
  time?: number;
  text?: string;
  url?: string;
  title?: string;
  score?: number;
  descendants?: number;
  kids?: number[];
  parent?: number;
  parts?: number[];
  dead?: boolean;
  deleted?: boolean;
}

export interface HNUser {
  id: string;
  created: number;
  karma: number;
  about?: string;
  submitted?: number[];
  delay?: number;
}

// Domain types (camelCase, used by CLI and MCP)

export type StoryType = 'top' | 'new' | 'best' | 'ask' | 'show' | 'job';

export interface StoryData {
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

export interface CommentData {
  id: number;
  by: string;
  text: string;
  publishedAt: Date;
  parentId: number;
  childIds: number[];
  dead: boolean;
}

export interface UserData {
  id: string;
  karma: number;
  createdAt: Date;
  about?: string;
  submittedCount: number;
}

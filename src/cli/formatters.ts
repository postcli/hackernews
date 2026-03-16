import chalk from 'chalk';

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatStory(story: {
  id: number;
  title: string;
  url?: string;
  by: string;
  score: number;
  commentCount: number;
  publishedAt: Date;
  hnUrl: string;
}, index?: number): string {
  const prefix = index !== undefined ? chalk.dim(`${index + 1}.`) : chalk.dim(`#${story.id}`);
  const domain = story.url ? ` ${chalk.dim(`(${extractDomain(story.url)})`)}` : '';
  let out = `${prefix} ${chalk.bold(story.title)}${domain}`;
  out += `\n   ${chalk.yellow(`${story.score} pts`)} by ${chalk.cyan(story.by)} ${chalk.gray(timeAgo(story.publishedAt))} | ${chalk.gray(`${story.commentCount} comments`)}`;
  return out;
}

export function formatComment(comment: {
  id: number;
  by: string;
  text: string;
  publishedAt: Date;
  childIds: number[];
}, depth: number = 0): string {
  const indent = '  '.repeat(depth);
  const text = stripHtml(comment.text);
  const preview = text.length > 300 ? text.slice(0, 300) + '...' : text;
  const replies = comment.childIds.length > 0 ? chalk.gray(` | ${comment.childIds.length} replies`) : '';
  return `${indent}${chalk.cyan(comment.by)} ${chalk.gray(timeAgo(comment.publishedAt))}${replies}\n${indent}  ${preview}`;
}

export function formatUser(user: {
  id: string;
  karma: number;
  createdAt: Date;
  about?: string;
  submittedCount: number;
}): string {
  const lines = [
    `${chalk.bold(user.id)} ${chalk.yellow(`${user.karma} karma`)}`,
    chalk.gray(`Joined: ${formatDate(user.createdAt)}`),
    chalk.gray(`${user.submittedCount} submissions`),
  ];
  if (user.about) {
    lines.push('');
    lines.push(stripHtml(user.about));
  }
  return lines.join('\n');
}

export function separator(): string {
  return chalk.dim('─'.repeat(40));
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function stripHtml(html: string): string {
  return html
    .replace(/<p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<a[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/gi, '$2 ($1)')
    .replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/gi, '\n$1\n')
    .replace(/<code>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<i>([\s\S]*?)<\/i>/gi, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

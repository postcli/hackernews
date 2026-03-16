import { HackerNewsClient } from './lib/hackernews.js';
import dotenv from 'dotenv';
import { resolve } from 'path';
import { existsSync } from 'fs';
import { homedir } from 'os';

export function getConfigDir(): string {
  return resolve(homedir(), '.config', 'postcli');
}

export function getEnvPath(): string {
  return resolve(getConfigDir(), '.env');
}

const configEnvPath = getEnvPath();
if (existsSync(configEnvPath)) {
  dotenv.config({ path: configEnvPath });
}

let _client: HackerNewsClient | null = null;

export function getClient(): HackerNewsClient {
  if (_client) return _client;

  const cookie = process.env.HN_COOKIE;
  _client = new HackerNewsClient({ cookie });
  return _client;
}

export function createClient(cookie?: string): HackerNewsClient {
  return new HackerNewsClient({ cookie });
}

export function parsePositiveInt(value: string, label: string): number {
  const n = parseInt(value, 10);
  if (isNaN(n) || n < 1) {
    throw new Error(`Invalid ${label}: "${value}" (must be a positive integer)`);
  }
  return n;
}

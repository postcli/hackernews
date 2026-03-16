const HN_API = 'https://hacker-news.firebaseio.com/v0';
const HN_WEB = 'https://news.ycombinator.com';

export interface HttpClientConfig {
  cookie?: string;
  maxRequestsPerSecond?: number;
}

export class HttpClient {
  private cookie: string;
  private minInterval: number;
  private lastRequest = 0;

  constructor(config: HttpClientConfig) {
    this.cookie = config.cookie ?? '';
    this.minInterval = 1000 / (config.maxRequestsPerSecond ?? 10);
  }

  private async throttle(): Promise<void> {
    const now = Date.now();
    const elapsed = now - this.lastRequest;
    if (elapsed < this.minInterval) {
      await new Promise((r) => setTimeout(r, this.minInterval - elapsed));
    }
    this.lastRequest = Date.now();
  }

  private webHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'User-Agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    };
    if (this.cookie) {
      headers['Cookie'] = `user=${this.cookie}`;
    }
    return headers;
  }

  /** Fetch from the public Firebase API */
  async apiGet<T = any>(path: string): Promise<T> {
    await this.throttle();
    const url = `${HN_API}${path}.json`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} GET ${url}`);
    }
    return res.json() as Promise<T>;
  }

  /** GET a web page (returns HTML string) */
  async webGet(path: string): Promise<string> {
    await this.throttle();
    const url = `${HN_WEB}${path}`;
    const res = await fetch(url, {
      headers: this.webHeaders(),
      redirect: 'manual',
    });
    return res.text();
  }

  /** POST to the HN web interface (form-encoded) */
  async webPost(path: string, data: Record<string, string>): Promise<{ status: number; body: string; headers: Headers }> {
    await this.throttle();
    const url = `${HN_WEB}${path}`;
    const body = new URLSearchParams(data).toString();
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        ...this.webHeaders(),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
      redirect: 'manual',
    });
    const text = await res.text();
    return { status: res.status, body: text, headers: res.headers };
  }

  isAuthenticated(): boolean {
    return this.cookie.length > 0;
  }
}

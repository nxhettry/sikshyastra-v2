import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import type { Express } from "express";

export interface TestResponse<T = any> {
  status: number;
  body: T;
  text: string;
}

/** Thin fetch wrapper around an Express app listening on a random local port. */
export class HttpTestClient {
  private constructor(private readonly server: Server, private readonly baseUrl: string) {}

  static async start(app: Express): Promise<HttpTestClient> {
    const server = await new Promise<Server>((resolve) => {
      const listening = app.listen(0, "127.0.0.1", () => resolve(listening));
    });
    const { port } = server.address() as AddressInfo;
    return new HttpTestClient(server, `http://127.0.0.1:${port}/api`);
  }

  stop(): Promise<void> {
    return new Promise((resolve, reject) => this.server.close((error) => (error ? reject(error) : resolve())));
  }

  async request<T = any>(
    method: string,
    path: string,
    options: { body?: unknown; cookie?: string; headers?: Record<string, string> } = {}
  ): Promise<TestResponse<T>> {
    const response = await fetch(this.baseUrl + path, {
      method,
      headers: {
        "content-type": "application/json",
        ...(options.cookie ? { cookie: options.cookie } : {}),
        ...options.headers,
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    // Keep a leading BOM so CSV exports can be checked byte for byte.
    const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await response.arrayBuffer());
    let body: any = null;
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
    return { status: response.status, body, text };
  }

  /** Logs in and returns the session cookie header. */
  async login(schoolSlug: string, username: string, password: string): Promise<string> {
    const response = await fetch(`${this.baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ schoolSlug, username, password }),
    });
    if (!response.ok) throw new Error(`Login failed for ${username}: ${response.status}`);
    return response.headers
      .getSetCookie()
      .map((cookie) => cookie.split(";")[0])
      .join("; ");
  }
}

export const query = (params: Record<string, string | number | undefined>) =>
  "?" +
  new URLSearchParams(
    Object.entries(params)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [key, String(value)])
  ).toString();

// src/server/lib/http.ts
// OWNER: Ammar. HTTP utilities: json(), readBody(), withErrorHandling(), APIError.
import type { IncomingMessage, ServerResponse } from 'node:http';

export class APIError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export function json(res: ServerResponse, data: unknown, status = 200): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

export async function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let raw = '';
    let bytes = 0;
    req.on('data', (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes > 65_536) {
        req.destroy();
        reject(new APIError(413, 'Request too large'));
        return;
      }
      raw += chunk.toString();
    });
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); }
      catch { reject(new APIError(400, 'Invalid JSON body')); }
    });
    req.on('error', reject);
  });
}

type Handler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

export function withErrorHandling(handler: Handler): Handler {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (err) {
      if (err instanceof APIError) {
        json(res, { error: err.message }, err.status);
      } else {
        console.error('Unhandled error:', err);
        json(res, { error: 'Internal server error' }, 500);
      }
    }
  };
}

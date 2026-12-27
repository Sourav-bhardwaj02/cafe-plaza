import type { Response } from 'express';

export type EventChannel = 'public' | 'admin' | `order:${string}`;

interface SseClient {
  id: string;
  res: Response;
  channel: EventChannel;
}

const clients = new Set<SseClient>();
let clientCounter = 0;

// Keepalive ping every 25s so proxies/mobile networks keep SSE alive
const keepAlive = setInterval(() => {
  for (const c of clients) {
    try {
      c.res.write(': keepalive\n\n');
    } catch {
      clients.delete(c);
    }
  }
}, 25000);
if (typeof keepAlive.unref === 'function') {
  keepAlive.unref();
}

export function subscribeSse(res: Response, channel: EventChannel) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');

  // Vercel Serverless Functions time out on long-lived SSE sockets; respond cleanly with retry hint
  if (process.env.VERCEL === '1') {
    res.setHeader('Connection', 'close');
    res.flushHeaders?.();
    res.write(
      `retry: 30000\nevent: connected\ndata: ${JSON.stringify({ channel, serverless: true, at: new Date().toISOString() })}\n\n`,
    );
    res.end();
    return () => {};
  }

  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const client: SseClient = {
    id: `sse_${++clientCounter}`,
    res,
    channel,
  };
  clients.add(client);

  res.write(`event: connected\ndata: ${JSON.stringify({ channel, at: new Date().toISOString() })}\n\n`);

  const cleanup = () => {
    clients.delete(client);
  };
  res.on('close', cleanup);
  res.on('error', cleanup);
  return cleanup;
}

export function emitEvent(
  channel: EventChannel,
  event: string,
  payload: Record<string, unknown> = {},
) {
  const frame = `event: ${event}\ndata: ${JSON.stringify({ ...payload, at: new Date().toISOString() })}\n\n`;
  for (const c of clients) {
    if (c.channel === channel) {
      try {
        c.res.write(frame);
      } catch {
        clients.delete(c);
      }
    }
  }
}

export function getActiveSseCount() {
  return clients.size;
}

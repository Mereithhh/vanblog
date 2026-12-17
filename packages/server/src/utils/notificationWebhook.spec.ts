import { createServer, Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { postNotificationWebhook } from './notificationWebhook';

describe('Webhook redirects', () => {
  const payload = { event: 'afterComment', data: { id: 1 } };
  const delivered = jest.fn();
  const external = jest.fn();
  let origin: string;
  let destination: string;
  const other = createServer((_req, res) => {
    external();
    res.end();
  });
  const server = createServer((req, res) => {
    const path = req.url;
    if (path === '/receive') {
      let body = '';
      req.on('data', (buf) => (body += buf));
      req.on('end', () => {
        delivered(req.method, body);
        res.end();
      });
      return;
    }
    req.resume();
    const location = path === '/cross' ? destination : path === '/loop' ? path : '/receive';
    res.writeHead(Number(path.slice(1)) || 307, { Location: location }).end();
  });

  const listen = (s: Server) =>
    new Promise<string>((resolve) => {
      s.listen(0, '127.0.0.1', () =>
        resolve('http://127.0.0.1:' + (s.address() as AddressInfo).port),
      );
    });

  beforeAll(async () => {
    destination = await listen(other);
    origin = await listen(server);
  });

  afterAll(async () => {
    await Promise.all(
      [other, server].map(
        (s) =>
          new Promise<void>((resolve) => {
            s.close(() => resolve());
            s.closeAllConnections();
          }),
      ),
    );
  });

  it.each([307, 308])('preserves the method and body on a same-origin %i', async (code) => {
    delivered.mockClear();
    await postNotificationWebhook(origin + '/' + code, payload);
    expect(delivered).toHaveBeenCalledTimes(1);
    expect(delivered).toHaveBeenCalledWith('POST', JSON.stringify(payload));
  });

  it.each(['cross', 'loop', '301', '302', '303'])(
    'rejects %s before forwarding data',
    async (path) => {
      delivered.mockClear();
      await expect(postNotificationWebhook(origin + '/' + path, payload)).rejects.toThrow(/重定向/);
      expect(external).not.toHaveBeenCalled();
      expect(delivered).not.toHaveBeenCalled();
    },
  );
});

import { createSqliteConnection } from 'src/database/sqlite/client';
import { SQLITE_TABLE_MAPPINGS } from 'src/database/sqlite/mappings';
import { createSqliteModel } from 'src/database/sqlite/model-adapter';
import { CommentProvider } from './comment.provider';
import { renderCommentMarkdown } from './comment.utils';
import { pickClientIp, getNetIp } from '../log/utils';

function makeModels() {
  const conn = createSqliteConnection(':memory:');
  const get = (name: string) =>
    createSqliteModel(conn.db, SQLITE_TABLE_MAPPINGS.find((m) => m.name === name)!);
  return {
    conn,
    CommentModel: get('Comment'),
    CommentUserModel: get('CommentUser'),
    CommentReactionModel: get('CommentReaction'),
  };
}

describe('Built-in Comment System & Security (#615, #257, #66, #393)', () => {
  it('escapes raw HTML and blocks javascript: URLs in comment markdown', () => {
    const html = renderCommentMarkdown('Hello <script>alert(1)</script> [click](javascript:alert(2))');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<a ');
    expect(html).not.toContain('href="javascript:');
    expect(html).toContain('&lt;script&gt;');
  });

  it('rejects HTML/XSS payloads in client IP headers (#615)', async () => {
    const req = {
      headers: {
        'x-real-ip': '<img src=x onerror=alert(1)>',
        'cf-connecting-ip': '<script>evil()</script>',
      },
      socket: { remoteAddress: '127.0.0.1' },
    };
    expect(pickClientIp(req)).toBe('');
    const netIp = await getNetIp(req);
    expect(netIp.ip).toBe('');
  });

  it('supports threaded comments, deduped likes (#257), required email (#66), and reactions (#393)', async () => {
    const { conn, CommentModel, CommentUserModel, CommentReactionModel } = makeModels();
    let walineSetting: any = { ipQps: 0, requireEmail: true };
    const provider = new CommentProvider(
      CommentModel,
      CommentUserModel,
      CommentReactionModel,
      { getWalineSetting: async () => walineSetting } as any,
      { getSiteInfo: async () => ({ siteName: 'TestBlog', baseUrl: 'http://localhost' }) } as any,
      { sign: () => 'jwt-token', verify: () => null } as any,
    );

    // Require email when enabled (#66)
    await expect(
      provider.createComment(
        { url: '/post/1', nick: 'Alice', comment: 'Hi' },
        { ip: '1.2.3.4', ua: 'Mozilla/5.0' },
      ),
    ).rejects.toThrow(/邮箱/);

    // Create root comment + nested reply
    const root = await provider.createComment(
      { url: '/post/1', nick: 'Alice', mail: 'alice@example.com', comment: 'First comment!' },
      { ip: '1.2.3.4', ua: 'Mozilla/5.0 Chrome/120.0' },
    );
    expect(root.id).toBe(1);
    expect(root.status).toBe('approved');

    const reply = await provider.createComment(
      { url: '/post/1', nick: 'Bob', mail: 'bob@example.com', comment: 'Nice!', pid: root.id },
      { ip: '5.6.7.8', ua: 'Mozilla/5.0' },
    );
    expect(reply.pid).toBe(root.id);
    expect(reply.rid).toBe(root.id);

    // Like deduplication (#257): same visitor toggling like increments once, second toggles off
    const l1 = await provider.toggleLike(root.id, 'v:abc', true);
    const l2 = await provider.toggleLike(root.id, 'v:abc', true);
    expect(l1.like).toBe(1);
    expect(l2.like).toBe(1);
    const l3 = await provider.toggleLike(root.id, 'v:abc', false);
    expect(l3.like).toBe(0);

    // Reactions (#393)
    const r1 = await provider.toggleReaction('/post/1', 0, 'v:abc');
    expect(r1.items[0].count).toBe(1);
    expect(r1.items[0].active).toBe(true);
    const r2 = await provider.toggleReaction('/post/1', 0, 'v:abc');
    expect(r2.items[0].count).toBe(0);

    // Batch count compatibility
    const counts = await provider.getCommentCounts(['/post/1', '/post/999']);
    expect(counts).toEqual([2, 0]);

    // List threaded comments
    const list = await provider.listPublicComments({ path: '/post/1', page: 1, pageSize: 10 });
    expect(list.count).toBe(2);
    expect(list.data).toHaveLength(1);
    expect(list.data[0].children).toHaveLength(1);
    expect(list.data[0].children[0].replyTo).toBe('Alice');

    conn.sqlite.close();
  });
});

import { createSqliteConnection } from 'src/database/sqlite/client';
import { SQLITE_TABLE_MAPPINGS } from 'src/database/sqlite/mappings';
import { createSqliteModel } from 'src/database/sqlite/model-adapter';
import { CommentProvider } from './comment.provider';
import { renderCommentMarkdown } from './comment.utils';
import { pickClientIp, getNetIp } from '../log/utils';

function makeModels() {
  const conn = createSqliteConnection(':memory:');
  const get = (name: string) =>
    createSqliteModel(
      conn.db,
      SQLITE_TABLE_MAPPINGS.find((m) => m.name === name)!,
    );
  return {
    conn,
    ArticleModel: get('Article'),
    CommentModel: get('Comment'),
    CommentUserModel: get('CommentUser'),
    CommentReactionModel: get('CommentReaction'),
  };
}

describe('Built-in Comment System & Security (#615, #257, #66, #393)', () => {
  it('escapes raw HTML and blocks javascript: URLs in comment markdown', () => {
    const html = renderCommentMarkdown(
      'Hello <script>alert(1)</script> [click](javascript:alert(2))',
    );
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
    const { conn, ArticleModel, CommentModel, CommentUserModel, CommentReactionModel } = makeModels();
    let walineSetting: any = { ipQps: 0, requireEmail: true };
    const provider = new CommentProvider(
      CommentModel,
      CommentUserModel,
      CommentReactionModel,
      { getWalineSetting: async () => walineSetting } as any,
      { getSiteInfo: async () => ({ siteName: 'TestBlog', baseUrl: 'http://localhost' }) } as any,
      { sign: () => 'jwt-token', verify: () => null } as any,
      ArticleModel,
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
  it('joins numeric and named discussions without crossing numeric pathname collisions', async () => {
    const { conn, ArticleModel, CommentModel, CommentUserModel, CommentReactionModel } = makeModels();
    const provider = new CommentProvider(
      CommentModel, CommentUserModel, CommentReactionModel,
      { getWalineSetting: async () => ({ ipQps: 0 }) } as any,
      { getSiteInfo: async () => ({ siteName: 'Test' }) } as any,
      {} as any, ArticleModel,
    );
    try {
      await ArticleModel.create({ id: 4, title: 'Walk', pathname: 'walk' });
      const post = (url: string, comment: string, pid?: number) =>
        provider.createComment({ url, nick: 'Reader', comment, pid }, {});
      const root = await post('/post/4', 'Old comment');
      await CommentModel.updateOne({ id: root.id }, { url: '/post/4' });
      await post('/post/walk', 'New reply', root.id);
      await post('/post/walk', 'New root');
      expect(await provider.getCommentCounts(['/post/walk', '/post/4'])).toEqual([3, 3]);
      const list = await provider.listPublicComments({ path: '/post/4', pageSize: 1 });
      expect(list.totalPages).toBe(2);
      expect(list.count).toBe(3);
      await ArticleModel.create({ id: 9, title: 'Other', pathname: '4' });
      expect(await provider.getCommentCounts(['/post/walk', '/post/4'])).toEqual([1, 2]);
      const legacy = await provider.listPublicComments({ path: '/post/4' });
      expect(legacy.data[0].children).toHaveLength(1);
      expect(legacy.data[0].children[0].replyTo).toBe('Reader');
      await expect(post('/post/walk', 'Wrong thread', root.id)).rejects.toThrow();
    } finally {
      conn.sqlite.close();
    }
  });

  it('previews and merges a Waline export without granting privileges or exposing private data', async () => {
    const { conn, ArticleModel, CommentModel, CommentUserModel, CommentReactionModel } = makeModels();
    const provider = new CommentProvider(
      CommentModel,
      CommentUserModel,
      CommentReactionModel,
      {
        getWalineSetting: async () => ({
          ipQps: 0,
          commentAudit: true,
          otherConfig: JSON.stringify({ SMTP_PASS: 'private', lang: 'en' }),
        }),
      } as any,
      { getSiteInfo: async () => ({ siteName: 'Test', baseUrl: 'http://localhost' }) } as any,
      {} as any,
      ArticleModel,
    );
    const post = { url: '/post', comment: 'test', nick: 'guest' };
    const payload = {
      type: 'waline',
      version: 1,
      data: {
        Users: [
          {
            objectId: 8,
            email: 'private@example.org',
            display_name: 'Writer',
            password: 'secret',
            type: 'administrator',
          },
        ],
        Comment: [
          { ...post, objectId: 3, pid: 2 },
          { ...post, objectId: 2, pid: 'a', nick: 'Bob' },
          {
            ...post,
            _id: { $oid: 'a' },
            user_id: 8,
            url: 'https://old.example/post/?q=2',
            sticky: '0',
            like: '4',
            comment: '<script>unsafe</script>',
            insertedAt: { $date: '2020-01-01T00:00:00Z' },
          },
          { ...post, objectId: 4, status: 'waiting' },
          { ...post, objectId: 5, status: 'spam' },
          { ...post, objectId: 6, pid: 999 },
          { ...post, objectId: 7, pid: 7 },
          { ...post, objectId: 9, pid: 'a', url: '/elsewhere' },
          { ...post, objectId: 5 },
        ],
      },
    };
    try {
      const config = await provider.getPublicCommentConfig();
      expect(config).toHaveProperty('lang', 'en');
      expect(config).not.toHaveProperty('SMTP_PASS');
      await expect(provider.importWaline({ data: { Users: [] } }, false)).rejects.toThrow();
      expect(await provider.importWaline(payload)).toEqual({
        ready: 5,
        invalid: 3,
        skipped: 1,
        imported: 0,
      });
      expect(await provider.getCommentCounts(['/post'])).toEqual([0]);
      expect((await provider.importWaline(payload, false)).imported).toBe(5);
      expect((await provider.importWaline(payload, false)).skipped).toBe(6);
      const list = await provider.listPublicComments({ path: '/post' });
      expect(list.count).toBe(3);
      expect(JSON.stringify(list)).not.toContain('private@example.org');
      const [root] = list.data;
      expect(root).toMatchObject({
        nick: 'Writer',
        sticky: false,
        like: 4,
        isAdmin: false,
        time: 1577836800000,
      });
      expect(root.comment).not.toContain('<script>');
      expect(root.children[1]).toMatchObject({
        rid: root.id,
        pid: root.children[0].id,
        replyTo: 'Bob',
      });
      const meta = { ip: '127.0.0.1', ua: '' };
      await expect(
        provider.createComment({ ...post, url: '/wrong', pid: root.id }, meta),
      ).rejects.toThrow();
      expect((await provider.createComment({ ...post, comment: 'new' }, meta)).status).toBe(
        'waiting',
      );
      await expect(provider.createComment({ ...post, comment: 'new' }, meta)).rejects.toThrow(
        /已经发过/,
      );
    } finally {
      conn.sqlite.close();
    }
  });
});

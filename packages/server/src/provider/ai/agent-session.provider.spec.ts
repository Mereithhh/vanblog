import { createSqliteConnection } from 'src/database/sqlite/client';
import { SQLITE_TABLE_MAPPINGS } from 'src/database/sqlite/mappings';
import { createSqliteModel } from 'src/database/sqlite/model-adapter';
import { AgentSessionProvider } from './agent-session.provider';

describe('AgentSessionProvider (SQLite integration)', () => {
  let sqliteConn: ReturnType<typeof createSqliteConnection>;
  let settingModel: any;
  let provider: AgentSessionProvider;
  const adminUser = { id: 0, name: 'admin' };
  const otherUser = { id: 2, name: 'collab' };

  beforeEach(() => {
    sqliteConn = createSqliteConnection(':memory:');
    const settingMapping = SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'Setting')!;
    settingModel = createSqliteModel(sqliteConn.db, settingMapping);
    provider = new AgentSessionProvider(settingModel);
  });

  afterEach(() => {
    sqliteConn.sqlite.close();
  });

  it('saves, lists, loads, renames, isolates by user, and deletes sessions with compact memory', async () => {
    const s1 = await provider.saveSession(adminUser, 'sess_alpha1', {
      skillId: 'analyst',
      compactSummary: '核心目标：分析上月热门文章',
      compactedUpToTurnId: 'a_1',
      compactedCount: 4,
      estimatedTokens: 3200,
      turns: [
        { id: 'u_1', role: 'user', content: '帮我查上个月最受欢迎的文章' },
        {
          id: 'a_1',
          role: 'assistant',
          content: '上月阅读量最高的是 #208。',
          traces: [
            {
              id: 'call_1',
              name: 'get_analytics',
              args: { scope: 'all' },
              readOnly: true,
              status: 'ok',
              summary: 'top post #208',
              durationMs: 240,
            },
          ],
        },
      ],
    });

    expect(s1.title).toContain('帮我查上个月最受欢迎的文章');
    expect(s1.hasCompactSummary).toBe(true);
    expect(s1.messageCount).toBe(2);

    // Isolated per user
    expect(await provider.listSessions(otherUser)).toHaveLength(0);
    expect(await provider.getSession(otherUser, 'sess_alpha1')).toBeNull();

    // Load full session
    const loaded = await provider.getSession(adminUser, 'sess_alpha1');
    expect(loaded?.compactSummary).toBe('核心目标：分析上月热门文章');
    expect(loaded?.compactedUpToTurnId).toBe('a_1');
    expect(loaded?.turns).toHaveLength(2);
    expect(loaded?.turns[1].traces?.[0].durationMs).toBe(240);

    // Rename
    const renamed = await provider.renameSession(adminUser, 'sess_alpha1', '12月访问量复盘');
    expect(renamed?.title).toBe('12月访问量复盘');
    const list = await provider.listSessions(adminUser);
    expect(list).toHaveLength(1);
    expect(list[0].title).toBe('12月访问量复盘');

    // Delete
    const del = await provider.deleteSession(adminUser, 'sess_alpha1');
    expect(del.deleted).toBe(true);
    expect(await provider.listSessions(adminUser)).toHaveLength(0);
    expect(await provider.getSession(adminUser, 'sess_alpha1')).toBeNull();
  });
});

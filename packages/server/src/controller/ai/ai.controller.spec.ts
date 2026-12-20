import { AiController } from './ai.controller';
import { isDemoSite } from 'src/utils/demo';

jest.mock('src/utils/demo', () => ({ isDemoSite: jest.fn() }));

describe('editor writing status', () => {
  const setting = {
    enabled: true,
    baseUrl: 'https://example.org',
    model: 'test',
    apiKey: '',
    profiles: [{ id: 'edit', apiKey: 'masked', model: 'edit', baseUrl: 'https://example.org' }],
    routes: { editing: 'edit', writing: 'deleted' },
  };
  const status = (values: object, baseUrl = 'https://blog.example.org') =>
    new AiController(
      { getSetting: async () => values } as any,
      {} as any,
      { getSiteInfo: async () => ({ baseUrl }) } as any,
    ).writingStatus();

  it('reports each task separately and omits connection details', async () => {
    (isDemoSite as jest.Mock).mockReturnValue(false);
    expect((await status(setting)).data).toEqual({
      community: true,
      isDemo: false,
      editing: true,
      writing: false,
      metadata: false,
    });
    expect((await status({ ...setting, enabled: false })).data.editing).toBe(false);
  });

  it('reports a blocked site and distinguishes third-party gateways', async () => {
    (isDemoSite as jest.Mock).mockReturnValue(false);
    const previous = process.env.VANBLOG_COMMUNITY_AI_URL;
    try {
      process.env.VANBLOG_COMMUNITY_AI_URL = 'https://custom.example.org';
      for (const url of [
        'http://blog.test',
        'https://blog.test:8443',
        'https://localhost',
        'https://127.0.0.1',
        'invalid',
      ]) {
        expect((await status(setting, url)).data).toMatchObject({
          customGateway: 'https://custom.example.org',
          community: false,
          communityBlocked: 'origin',
          editing: true,
        });
      }
      expect((await status(setting)).data.community).toBe(true);
    } finally {
      if (previous === undefined) delete process.env.VANBLOG_COMMUNITY_AI_URL;
      else process.env.VANBLOG_COMMUNITY_AI_URL = previous;
    }
  });

  it('never offers live editing on demo sites', async () => {
    (isDemoSite as jest.Mock).mockReturnValue(true);
    expect((await status({ ...setting, apiKey: 'masked' })).data).toEqual({
      isDemo: true,
      editing: false,
      writing: false,
      metadata: false,
    });
  });
});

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
  const status = (values: object) =>
    new AiController({ getSetting: async () => values } as any, {} as any).writingStatus();

  it('reports each task separately and omits connection details', async () => {
    (isDemoSite as jest.Mock).mockReturnValue(false);
    expect((await status(setting)).data).toEqual({
      community: true, isDemo: false, editing: true, writing: false, metadata: false,
    });
    expect((await status({ ...setting, enabled: false })).data.editing).toBe(false);
  });

  it('never offers live editing on demo sites', async () => {
    (isDemoSite as jest.Mock).mockReturnValue(true);
    expect((await status({ ...setting, apiKey: 'masked' })).data).toEqual({
      isDemo: true, editing: false, writing: false, metadata: false,
    });
  });
});

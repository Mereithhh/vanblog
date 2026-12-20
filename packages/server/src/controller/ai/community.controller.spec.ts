import { ForbiddenException } from '@nestjs/common';
import { CommunityController, communityEndpoint } from './community.controller';
import { isDemoSite } from 'src/utils/demo';

jest.mock('src/utils/demo', () => ({
  isDemoSite: jest.fn(),
  rejectDemoWrite: () => {
    if (isDemoSite()) throw new ForbiddenException();
  },
}));

describe('community writing', () => {
  const initial = process.env.VANBLOG_COMMUNITY_AI_URL;
  const settings = { findOne: jest.fn() };
  const meta = { getSiteInfo: jest.fn() };
  const api = new CommunityController(settings as any, meta as any);
  const edit = { content: 'draft', action: 'polish', consent: true };
  beforeEach(() => {
    jest.clearAllMocks();
    (isDemoSite as jest.Mock).mockReturnValue(false);
    process.env.VANBLOG_COMMUNITY_AI_URL = 'https://writer.example.org';
  });
  afterEach(() => {
    if (initial === undefined) delete process.env.VANBLOG_COMMUNITY_AI_URL;
    else process.env.VANBLOG_COMMUNITY_AI_URL = initial;
  });

  it('defaults to the official service, respects opt-out and never permits demo requests', async () => {
    delete process.env.VANBLOG_COMMUNITY_AI_URL;
    expect(communityEndpoint()).toBe('https://vanblog-ai.mereith.com');
    process.env.VANBLOG_COMMUNITY_AI_URL='off';
    expect(communityEndpoint()).toBe('');
    process.env.VANBLOG_COMMUNITY_AI_URL = 'http://outside.example.org';
    expect(communityEndpoint()).toBe('');
    process.env.VANBLOG_COMMUNITY_AI_URL = 'https://writer.example.org';
    (isDemoSite as jest.Mock).mockReturnValue(true);
    expect(communityEndpoint()).toBe('');
    await expect(api.edit(edit)).rejects.toBeInstanceOf(ForbiddenException);
    expect(settings.findOne).not.toHaveBeenCalled();
  });

  it.each([
    { consent: false },
    { action: 'custom' },
    { action: 'adopt' },
    { content: '文'.repeat(4001) },
    { content: ' ' },
  ])('rejects invalid input before reading site data %#', async (bad) => {
    expect(await api.edit({ ...edit, ...bad })).toMatchObject({ data: { code: 'invalid' } });
    expect(meta.getSiteInfo).not.toHaveBeenCalled();
  });

  it('requires a public HTTPS address before generating a key', async () => {
    meta.getSiteInfo.mockResolvedValue({ baseUrl: 'http://localhost:3000' });
    expect(await api.edit(edit)).toMatchObject({ data: { code: 'origin' } });
    expect(settings.findOne).not.toHaveBeenCalled();
  });
});

import { matchesFilter } from 'src/database/sqlite/model-adapter';
import { ArticleProvider } from './article/article.provider';
import { DraftProvider } from './draft/draft.provider';

describe.each(['article', 'draft'])('%s title search (#648)', (kind) => {
  it.each([
    ['C++', 'Learn c++', 'Learn C'],
    ['Node.js', 'Using NODE.JS', 'Using NodeXjs'],
    ['[basics]', '[Basics] guide', 'Basics guide'],
  ])('matches %s as a literal substring', async (title, match, miss) => {
    const query = {
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([]),
    };
    const model = {
      find: jest.fn().mockReturnValue(query),
      countDocuments: jest.fn().mockReturnValue({ exec: async () => 0 }),
    };
    const articles = new ArticleProvider(model as any, {} as any, {} as any, {} as any);
    const options = { page: 1, pageSize: 10, title };
    if (kind === 'article') {
      await articles.getByOption({ ...options, regMatch: true }, false);
    } else {
      await new DraftProvider(model as any, articles).getByOption(options);
    }

    const filter = model.find.mock.calls[0][0];
    expect(matchesFilter({ title: match }, filter)).toBe(true);
    expect(matchesFilter({ title: miss }, filter)).toBe(false);
    expect(model.countDocuments).toHaveBeenCalledWith(filter);
  });
});

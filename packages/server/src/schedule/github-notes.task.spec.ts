import { GithubNotesTask, noteDraft, sourceConfig } from './github-notes.task';
import * as demo from 'src/utils/demo';

const source = { repo: 'owner/notes', folder: 'docs', category: 'Notes', enabled: true };
const hash = (digit: string) => digit.repeat(40);
const file = (name: string, digit: string) => ({
  type: 'blob',
  mode: '100644',
  size: 100,
  path: 'docs/' + name + '.md',
  sha: hash(digit),
});
const commit = { sha: hash('a'), commit: { tree: { sha: hash('b') } } };
const json = (value: unknown) => new Response(JSON.stringify(value));
function environment() {
  let row;
  const settings = {
    findOne: () => ({ exec: async () => structuredClone(row) }),
    create: async (v) => {
      row = structuredClone(v);
    },
    updateOne: (_filter, patch) => {
      const change = async () => {
        row = structuredClone({ ...row, ...patch });
      };
      return { exec: change, then: (ok, err) => change().then(ok, err) };
    },
  };
  const drafts = { createSyncedDraft: jest.fn().mockResolvedValue({ id: 1 }) };
  const task = new GithubNotesTask(settings as any, drafts as any);
  const fetcher = jest.spyOn(globalThis, 'fetch');
  const tree = (...items: ReturnType<typeof file>[]) =>
    fetcher.mockResolvedValueOnce(json(commit)).mockResolvedValueOnce(json({ tree: items }));
  return { drafts, task, fetcher, tree };
}
afterEach(() => jest.restoreAllMocks());

test('only accepts a public GitHub repository name and normal path segments', () => {
  expect(sourceConfig({ ...source, repo: 'https://github.com/owner/notes.git' }).repo).toBe(
    'owner/notes',
  );
  for (const repo of [
    'http://localhost/x',
    'user/..',
    'file:///tmp/foo',
    'owner/name/other',
    'owner/notes?url=x',
  ])
    expect(() => sourceConfig({ ...source, repo })).toThrow();
  expect(() => sourceConfig({ ...source, folder: 'docs/../x' })).toThrow();
});
test('relative images are pinned and inline examples stay intact', () => {
  const draft = noteDraft(
    '---\ntitle: 旧笔记\nprivate: true\n---\n![a](./图.png) `![a](demo.png)` ![b](https://example.org/b) <img src="../图.png">',
    'notes/a.md',
    'https://example.org/sha/',
    'note',
  );
  expect(draft.title).toEqual('旧笔记');
  expect(draft.private).toBe(true);
  expect(draft.content).toBe(
    '![a](https://example.org/sha/notes/%E5%9B%BE.png) `![a](demo.png)` ![b](https://example.org/b) <img src="https://example.org/sha/%E5%9B%BE.png">',
  );
});
test('only changed paths create new drafts, even when titles match', async () => {
  const { drafts, task, fetcher, tree } = environment();
  await task.configure(source);
  const a = file('a', '1'),
    b = file('b', '2');
  tree(a, b).mockResolvedValueOnce(new Response('A')).mockResolvedValueOnce(new Response('B'));
  await task.tick();
  expect(fetcher.mock.calls[2][0]).toBe(
    'https://raw.githubusercontent.com/owner/notes/' + hash('a') + '/docs/a.md',
  );
  expect(fetcher.mock.calls[0][1].redirect).toBe('error');
  expect(drafts.createSyncedDraft).toHaveBeenCalledTimes(2);
  tree(a, b);
  expect((await task.run()).imported).toBe(0);
  tree(a, file('b', '3')).mockResolvedValueOnce(new Response('changed'));
  expect((await task.run()).imported).toBe(1);
  expect(drafts.createSyncedDraft).toHaveBeenCalledTimes(3);
  await task.configure({ ...source, enabled: false });
  fetcher.mockClear();
  await task.tick();
  expect(fetcher).not.toHaveBeenCalled();
});
test('on interrupted imports the next run resumes at the first unsaved file', async () => {
  const { drafts, task, tree } = environment();
  await task.configure(source);
  const a = file('a', '1'),
    b = file('b', '2');
  tree(a, b)
    .mockResolvedValueOnce(new Response('OK'))
    .mockResolvedValueOnce(new Response('', { status: 429 }));
  await expect(task.run()).rejects.toThrow('GitHub HTTP 429');
  expect((await task.status()).pending).toBe(1);
  tree(a, b).mockResolvedValueOnce(new Response('new'));
  await task.run();
  expect(drafts.createSyncedDraft).toHaveBeenCalledTimes(2);
  expect((await task.status()).error).toBe('');
});
test('no overlapping runs, untrusted redirects or scheduled writes in demo mode', async () => {
  const { task, fetcher } = environment();
  await task.configure(source);
  fetcher.mockResolvedValueOnce(new Response('', { status: 302 }));
  const first = task.run();
  await expect(task.run()).rejects.toThrow('already running');
  await expect(first).rejects.toThrow('GitHub HTTP 302');
  jest.spyOn(demo, 'isDemoSite').mockReturnValue(true);
  await task.tick();
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test('invalid metadata does not block later notes, protected flags remain protected', async () => {
  const { drafts, task, tree } = environment();
  await task.configure(source);
  tree(file('bad', '1'), file('ok', '2'))
    .mockResolvedValueOnce(new Response('---\nx: [1\n---\nbad'))
    .mockResolvedValueOnce(new Response('---\nprivate: 1\nhidden: "true"\n---\ngood'));
  const result = await task.run();
  expect(result).toMatchObject({
    imported: 1,
    pending: 1,
    error: 'Invalid front matter: docs/bad.md',
  });
  expect(drafts.createSyncedDraft).toHaveBeenCalledWith(
    expect.objectContaining({ private: true, hidden: true }),
    expect.stringMatching(/^[a-f0-9]{24}$/),
  );
});

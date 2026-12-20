import { describe, it, expect } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { markConflicts, conflictFree, recommended } from '../../src/lib/migration';
import { inspectArchive } from '../../src/lib/archive';

describe('Markdown ZIP migration', () => {
  it('resolves local images in their own folders and keeps examples and remote images', () => {
    const article = strToU8(
      '---\ntitle: 移动\nprivate: true\ncover: ./my%20pic.png\n---\n![one][ref]\n[ref]: ./my%20pic.png\n![not found](gone.png)\n![external](https://image.test/a.png)\n`![code](sample.png)`',
    );
    const plan = inspectArchive(
      zipSync({
        '甲/a.md': article,
        '乙/b.md': article,
        '甲/my pic.png': new Uint8Array(1),
        '乙/my pic.png': new Uint8Array(2),
      }),
      'default',
    );
    expect(plan.duplicates.has('移动')).toBe(true);
    expect(plan.missing.size).toBe(2);
    expect(plan.images.size).toBe(2);
    const draft = plan.drafts[0].build(
      new Map([
        ['甲/my pic.png', '/one'],
        ['乙/my pic.png', '/two'],
      ]),
    );
    expect(draft.private).toBe(true);
    expect(draft.cover).toBe('/one');
    expect(draft.content).toContain('[ref]: /one');
    expect(draft.content).toContain('https://image.test/a.png');
    expect(draft.content).toContain('`![code](sample.png)`');
  });
  it('rejects unsafe names, empty archives and excessive article counts', () => {
    for (const name of [
      '../file.md',
      'a/../../b.md',
      '/root.md',
      'constructor/a.md',
      'dir\\a.md',
      'no-post.txt',
    ]) {
      expect(() => inspectArchive(zipSync({ [name]: strToU8('x') }), 'default')).toThrow();
    }
    expect(() =>
      inspectArchive(
        zipSync(
          Object.fromEntries(Array.from({ length: 201 }, (_, i) => [i + '.md', strToU8('x')])),
        ),
        'default',
      ),
    ).toThrow();
  });
});

it('maps Hugo bundles, Jekyll paths and excludes invalid or sensitive rows', () => {
  const plan = inspectArchive(
    zipSync({
      'content/_index.md': strToU8('ignore'),
      'post/first/index.md': strToU8(
        '+++\ntitle="Hello"\nslug="first"\ndate=2022-03-04T00:00:00Z\ncategories=["Tech","Notes"]\n[cover]\nimage="hero.jpg"\n+++\nHello',
      ),
      'post/first/hero.jpg': new Uint8Array(1),
      '_posts/2019-01-02-test.md': strToU8('---\npassword: secret-string\nhide: true\n---\n# Test'),
      'broken.md': strToU8('+++\nbroken =\n+++\nbody'),
      '_drafts/new.md': strToU8('A draft'),
      'note.md': strToU8('---\nslug: 99\n---\nBody'),
    }),
    'General',
  );
  expect(plan.skipped).toBe(1);
  const [hugo, jekyll, broken, draft, numeric] = plan.drafts;
  expect(hugo.draft).toMatchObject({
    title: 'Hello',
    pathname: 'first',
    category: 'Tech',
    createdAt: new Date('2022-03-04'),
  });
  expect(hugo.images.has('post/first/hero.jpg')).toBe(true);
  expect(jekyll.draft).toMatchObject({
    title: 'Test',
    pathname: 'test',
    createdAt: new Date('2019-01-02'),
    private: true,
    hidden: true,
  });
  expect(JSON.stringify(jekyll.draft)).not.toContain('secret-string');
  expect(broken.issues).toContain('format');
  expect(draft.issues).toContain('draft');
  expect(plan.drafts.filter(recommended)).toEqual([hugo, numeric]);
  markConflicts(
    plan.drafts,
    [{ title: ' HELLO ', id: 99 }],
    [{ title: 'Other', pathname: 'First' }],
  );
  expect(numeric.issues).toContain('collision');
  expect(hugo.issues).toEqual(expect.arrayContaining(['duplicate', 'collision']));
  expect(conflictFree(hugo, new Map()).pathname).toBe('');
  expect(plan.drafts.filter(recommended)).toHaveLength(0);
});

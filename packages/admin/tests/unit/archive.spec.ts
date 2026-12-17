import { describe, it, expect } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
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

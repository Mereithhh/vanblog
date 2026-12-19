import { describe, expect, it } from 'vitest';
import { inspectWriting, outlines, writingPrompt } from '../../src/lib/writingKit';

describe('Writing without a model', () => {
  it('checks markdown without flagging examples, network requests or exposing URL queries', () => {
    const result = inspectWriting(
      '~~~md\n![](secret.png)\n### Heading\n~~~\n\n### Start\n\n![](img.jpg?token=secret)\n\n[empty]()',
    );
    expect(result.issues).toEqual([
      { kind: 'heading', text: 'Start' },
      { kind: 'image', text: 'img.jpg' },
      { kind: 'link', text: 'empty' },
    ]);
    expect(result.headings).toBe(1);
    expect(result.suggested).toBe('');
  });
  it('uses the first paragraph once and keeps existing manual dividers', () => {
    const lead = 'See [the docs](https://example.org) for details.';
    const result = inspectWriting(lead + '\n\n## Next\n\nBody');
    expect(result.suggested).toBe(lead + '\n\n<!-- more -->\n\n## Next\n\nBody');
    expect(inspectWriting(result.suggested).suggested).toBe('');
    expect(inspectWriting('<!--more-->\nprivate').suggested).toBe('');
    expect(inspectWriting('Only one line').suggested).toBe('');
  });
  it('localizes outlines and passes only the supplied text and instruction', () => {
    expect(outlines('en')[0].body).toContain('## Steps');
    expect(outlines('zh-TW')[1].body).toContain('## 實際結果');
    expect(writingPrompt('concise', 'only this', 'Use short sentences', 'en')).toMatch(
      /Remove repetition[\s\S]*Use short sentences[\s\S]*only this$/,
    );
  });
});

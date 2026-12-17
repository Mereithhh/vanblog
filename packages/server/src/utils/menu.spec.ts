import { normalizeMenu, publicMenu } from './menu';

describe('Menu visibility and legacy data (#625)', () => {
  it('keeps single-child menus, stable sibling IDs, metadata and legacy false flags', () => {
    const raw = [
      {
        name: 'Posts',
        children: { name: 'Latest', value: '/post/1', hidden: 'false', icon: 'book' },
      },
      { id: 0, name: 'Mail', value: 'mailto:contact@example.test' },
    ];
    const normalized = normalizeMenu(raw as any);
    expect(normalized[0].children).toEqual([
      { id: 0, name: 'Latest', value: '/post/1', hidden: false, icon: 'book', level: 1 },
    ]);
    expect(normalized[0].id).not.toBe(normalized[1].id);
    const reversed = normalized.slice().reverse();
    expect(normalizeMenu(reversed, true)).toEqual(reversed);
    expect(publicMenu(normalized)).toEqual(normalized);
    expect(raw[0].children).not.toHaveProperty('id');
  });

  it('hides a branch without changing child visibility in the stored menu', () => {
    const menu = normalizeMenu([
      {
        name: 'Root',
        value: '/',
        hidden: true,
        children: [
          { name: 'Visible', value: '/one' },
          { name: 'Hidden', value: '/two', hidden: 'true' },
        ],
      },
    ] as any);
    expect(publicMenu(menu)).toEqual([]);
    menu[0].hidden = false;
    expect(publicMenu(menu)[0].children.map((c) => c.name)).toEqual(['Visible']);
    expect(menu[0].children).toHaveLength(2);
  });

  it('ignores broken legacy rows on read and rejects invalid updates as a whole', () => {
    const inputs = [
      { name: 'Link', value: '/a' },
      { name: 'Broken', value: 'javascript:void(0)' },
    ] as any;
    expect(normalizeMenu(inputs)).toHaveLength(1);
    expect(() => normalizeMenu(inputs, true)).toThrow();
    expect(() => normalizeMenu(null, true)).toThrow();
  });
});

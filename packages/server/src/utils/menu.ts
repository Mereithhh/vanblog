import { BadRequestException } from '@nestjs/common';
import { MenuItem } from 'src/types/menu.dto';
import { isTrue } from './isTrue';

// Older sites can have one child object, string flags, or no id. Keep existing
// sibling IDs stable across edits and reordering. A bad legacy row must not block startup.
export function normalizeMenu(items: MenuItem[], strict = false, level = 0): MenuItem[] {
  if (!Array.isArray(items)) {
    if (strict) throw new BadRequestException('菜单必须是数组');
    return [];
  }
  const ids = new Set<number>();
  return items.flatMap((item, index) => {
    const name = typeof item?.name === 'string' ? item.name.trim() : '';
    const value = typeof item?.value === 'string' ? item.value.trim() : '';
    const scheme = value.match(/^([a-z][\w+.-]*):/i)?.[1]?.toLowerCase();
    if (
      !name ||
      (!value && !item?.children) ||
      /[\u0000-\u001f]/.test(value) ||
      (scheme && !['http', 'https', 'mailto', 'tel'].includes(scheme))
    ) {
      if (strict) throw new BadRequestException('请填写有效的菜单名称和链接');
      return [];
    }
    let id = Number.isSafeInteger(item.id) ? item.id : index;
    while (ids.has(id)) id++;
    ids.add(id);
    const result: MenuItem = { ...item, id, name, value, level };
    if (item.hidden != null) result.hidden = isTrue(item.hidden);
    if (item.children != null) {
      const children = Array.isArray(item.children) ? item.children : [item.children];
      result.children = normalizeMenu(children, strict, level + 1);
    }
    return [result];
  });
}

// Public meta and CMS exports must agree, including when all items are hidden.
export function publicMenu(items: MenuItem[]): MenuItem[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item) => item && !isTrue(item.hidden))
    .map((item) => (item.children ? { ...item, children: publicMenu(item.children) } : item));
}

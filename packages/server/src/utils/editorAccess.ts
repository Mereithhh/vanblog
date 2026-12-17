import { BadRequestException, ForbiddenException } from '@nestjs/common';

// Content ownership follows the account's database identity. A display name
// can change, and a deleted collaborator's numeric login ID may be reused.
export function editorKey(req: any): string | undefined {
  const user = req?.user;
  if (!user || user.id === 0 || user.permissions?.includes('all')) return;
  if (!user.accountKey) throw new ForbiddenException();
  return user.accountKey;
}

export function requireEditor(req: any, item: any) {
  const key = editorKey(req);
  if (key && (!Array.isArray(item?.editors) || !item.editors.includes(key)))
    throw new ForbiddenException();
}

export function editFields<T extends object>(req: any, input: T, creating = false): T {
  const key = editorKey(req);
  const fields: any = {};
  for (const [name, value] of Object.entries(input || {})) {
    if (name === 'id' || name === '_id') continue;
    if (
      name.startsWith('$') ||
      name.includes('.') ||
      ['__proto__', 'constructor', 'prototype'].includes(name)
    )
      throw new BadRequestException('Invalid field');
    if (name === 'editors') {
      if (key) continue;
      if (
        !Array.isArray(value) ||
        value.length > 100 ||
        value.some((k) => typeof k !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(k))
      )
        throw new BadRequestException('Invalid editors');
    }
    if (
      name === 'pathname' &&
      value != null &&
      (typeof value !== 'string' ||
        value.length > 255 ||
        /[\/\\?#\u0000-\u001f]/.test(value) ||
        value === '.' ||
        value === '..')
    )
      throw new BadRequestException('Invalid article path');
    if (name === 'series' && (typeof value !== 'string' || value.length > 100))
      throw new BadRequestException('Invalid series');
    if (
      name === 'chapter' &&
      (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > 1000000)
    )
      throw new BadRequestException('Invalid chapter');
    if (
      name === 'authorUrl' &&
      (typeof value !== 'string' || (value && !/^(https?:\/\/|\/(?![\/\\]))/i.test(value)))
    )
      throw new BadRequestException('Invalid author URL');
    fields[name] = value;
  }
  if (key && creating) fields.editors = [key];
  return fields;
}

import { ForbiddenException } from '@nestjs/common';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { config } from 'src/config';
import { StaticType, StoragePath } from 'src/types/setting.dto';

export function resolveStaticDeletePath(type: StaticType, name: string): string {
  if (
    !Object.prototype.hasOwnProperty.call(StoragePath, type) ||
    typeof name !== 'string' ||
    name.includes('\0') ||
    path.win32.parse(name).root
  ) {
    throw new ForbiddenException('非法路径');
  }

  // Page assets can be nested, but deletion must never target the storage root.
  const parts = name.split(/[\\/]/).filter((part) => part && part !== '.');
  if (!parts.length || parts.includes('..')) {
    throw new ForbiddenException('非法路径');
  }

  // Check the storage directory itself and every descendant before following it.
  let target = path.resolve(config.staticPath);
  for (const part of [StoragePath[type], ...parts]) {
    target = path.join(target, part);
    if (fs.lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new ForbiddenException('不允许通过符号链接删除文件');
    }
  }
  return target;
}

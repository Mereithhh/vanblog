import { ForbiddenException } from '@nestjs/common';
import { config } from 'src/config';
import { isTrue } from './isTrue';

export function isDemoSite() {
  return isTrue(config.demo) || String(config.demo) === '1';
}

// Demo users are authenticated. A 401 would discard their session in the admin UI.
export function rejectDemoWrite(message = '演示站禁止修改此项！') {
  if (isDemoSite()) throw new ForbiddenException(message);
}

import * as crypto from 'node:crypto';

export const ADMIN_USER = 'e2eadmin';
export const ADMIN_PASS = 'VanBlogE2E#2026';

function sha256(str: string): string {
  return crypto.createHash('sha256').update(str).digest('hex');
}

/** Matches packages/admin/src/services/van-blog/encryptPwd.js exactly. */
export function encryptPwd(username: string, password: string): string {
  const u = username.toLowerCase();
  return sha256(u + sha256(sha256(sha256(sha256(password))) + sha256(u)));
}

export async function getAdminToken(request: any): Promise<string> {
  const res = await request.post('/api/admin/auth/login', {
    data: { username: ADMIN_USER, password: encryptPwd(ADMIN_USER, ADMIN_PASS) },
  });
  const json = await res.json();
  if (!json?.data?.token) {
    throw new Error(`Admin login failed: ${JSON.stringify(json)}`);
  }
  return json.data.token;
}

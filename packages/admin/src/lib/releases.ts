const project = 'https://github.com/Mereithhh/vanblog';

// The public version feed announces stable releases. It does not guarantee an OTA bundle.
export function availableRelease(current: string, latest: string): string | null {
  const version = /^v?(\d+)\.(\d+)\.(\d+)(?:-([\w.-]+))?(?:\+[\w.-]+)?$/;
  const local = version.exec(current);
  const remote = version.exec(latest);
  if (!local || !remote || remote[4]) return null;
  const tag = 'v' + remote.slice(1, 4).join('.');
  for (let i = 1; i <= 3; i++) {
    const delta = Number(remote[i]) - Number(local[i]);
    if (delta !== 0) return delta > 0 ? tag : null;
  }
  return local[4] ? tag : null;
}

export function feedbackUrl(kind: 'bug' | 'idea', version: string, editor: boolean) {
  const params = new URLSearchParams({
    template: kind === 'bug' ? 'bug-report.yml' : 'reature-request.yml',
  });
  if (kind === 'bug' && version) params.set('version', version);
  if (editor) params.set('title', kind === 'bug' ? '[问题反馈]: [Editor] ' : '[优化建议]: [Editor] ');
  return project + '/issues/new?' + params;
}

export const releasesUrl = project + '/releases/tag/';
export const issuesUrl = project + '/issues';
export const updateSettings = '/site/setting?tab=advance#ota';

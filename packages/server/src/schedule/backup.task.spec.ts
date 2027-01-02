import { EventEmitter } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { config } from 'src/config';
import { BackupController } from 'src/controller/admin/backup/backup.controller';
import { PluginProvider } from 'src/provider/plugin/plugin.provider';
import { BackupTask } from './backup.task';

describe('Backup events', () => {
  const provider = {
    getAll: async () => [{ content: 'private' }],
    getAllCategories: async () => [],
    getAllTags: async () => [],
    getUser: async () => ({}),
    getStaticSetting: async () => ({}),
    exportAll: async () => [],
    exportAllComments: async () => [{ id: 1 }, { id: 2 }],
  } as any;
  const plugins = new PluginProvider(null);
  const hook = jest.spyOn(plugins, 'runHook').mockResolvedValue([]);
  const controller = new BackupController(
    provider,
    provider,
    provider,
    provider,
    provider,
    provider,
    provider,
    provider,
    provider,
    provider,
    provider,
    provider,
    plugins,
  );
  const backup = new BackupTask(
    plugins,
    provider,
    provider,
    provider,
    provider,
    provider,
    provider,
    provider,
    provider,
  );

  beforeEach(() => hook.mockClear());

  it('notifies only when the scheduled backup is written, without sending the file contents', async () => {
    const previous = config.staticPath;
    const dir = mkdtempSync(join(tmpdir(), 'vanblog-backup-'));
    try {
      config.staticPath = dir;
      const path = await backup.executeBackupNow();
      expect(path).toMatch(/auto-backup-\d{4}-\d{2}-\d{2}-\d{6}-[0-9a-f]{12}\.json$/);
      if (process.platform !== 'win32') {
        expect(statSync(path).mode & 0o777).toBe(0o600);
      }
      expect(JSON.parse(readFileSync(path, 'utf8')).articles).toHaveLength(1);
      expect(hook).toHaveBeenCalledWith('onBackup', {
        source: 'scheduled',
        articleCount: 1,
        commentCount: 2,
        completedAt: expect.any(String),
      });
      config.staticPath = path;
      await expect(backup.executeBackupNow()).rejects.toThrow();
      expect(hook).toHaveBeenCalledTimes(1);
    } finally {
      config.staticPath = previous;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('sends a single manual event only on a successful download', async () => {
    const res = Object.assign(new EventEmitter(), {
      attachment: jest.fn().mockReturnThis(),
      send: jest.fn(),
      statusCode: 500,
    });
    await controller.getAll(res as any);
    res.emit('finish');
    expect(hook).not.toHaveBeenCalled();
    res.statusCode = 200;
    await controller.getAll(res as any);
    expect(hook).not.toHaveBeenCalled();
    res.emit('finish');
    res.emit('finish');
    expect(hook).toHaveBeenCalledTimes(1);
    expect(hook).toHaveBeenCalledWith('onBackup', {
      source: 'manual',
      articleCount: 1,
      commentCount: 2,
      completedAt: expect.any(String),
    });
  });
});

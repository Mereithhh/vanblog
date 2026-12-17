import { BadRequestException, ConflictException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron } from '@nestjs/schedule';
import type { Model } from 'mongoose';
import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import { parse } from 'yaml';
import { DraftProvider } from 'src/provider/draft/draft.provider';
import type { SettingDocument } from 'src/scheme/setting.schema';
import type { GithubNotes } from 'src/types/setting.dto';
import { isDemoSite, rejectDemoWrite } from 'src/utils/demo';

const key = { type: 'githubNotes' } as const;
const MB = 1024 * 1024;
type Entry = { type: string; mode: string; path: string; sha: string; size: number };
const sha = /^[a-f0-9]{40}$/;
const segment = (part: string) =>
  !!part && !['.', '..'].includes(part) && !/[\u0000-\u001f\\]/.test(part);
const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/');
const publicStatus = ({ seen, ...settings }: GithubNotes) => settings;
export function sourceConfig(value: unknown) {
  const input = value as Partial<GithubNotes>;
  const field = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const repo = field(input?.repo)
    .replace(/^https:\/\/github\.com\//i, '')
    .replace(/\/$/, '')
    .replace(/\.git$/i, '');
  const branch = field(input?.branch) || 'HEAD';
  const folder = field(input?.folder).replace(/^\/+|\/+$/g, '');
  const category = field(input?.category);
  if (
    !/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9_.-]{1,100}$/.test(repo) ||
    !repo.split('/').every(segment) ||
    branch.length > 200 ||
    !branch.split('/').every(segment) ||
    folder.length > 500 ||
    (folder && !folder.split('/').every(segment)) ||
    !category ||
    category.length > 100
  )
    throw new BadRequestException('Invalid GitHub repository, branch, folder or category');
  return { repo, branch, folder, category, enabled: input?.enabled === true };
}

// Only signed-in administrators select a public GitHub repository. Never follow
// redirects or fetch a URL supplied by a Markdown file or a tree entry.
async function download(url: string, max: number) {
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
    headers: { 'User-Agent': 'VanBlog-notes' },
  });
  if (!response.ok || !response.body) throw new Error('GitHub HTTP ' + response.status);
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > max) throw new Error('GitHub response too large');
      chunks.push(Buffer.from(value));
    }
  } finally {
    await reader.cancel();
  }
  return Buffer.concat(chunks).toString('utf8');
}

export function noteDraft(raw: string, file: string, base: string, category: string) {
  const header = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  const meta = header ? parse(header[1], { maxAliasCount: 10 }) : {};
  const markdown = raw.slice(header?.[0].length || 0);
  const image = (url: string) => {
    if (!url || /^(?:[a-z][\w+.-]*:|[/\\#])/i.test(url)) return url;
    try {
      const path = posix.normalize(
        posix.join(posix.dirname(file), decodeURIComponent(url.split(/[?#]/)[0])),
      );
      if (!path.split('/').every(segment)) return url;
      return base + encodePath(path);
    } catch {
      return url;
    }
  };
  const content = markdown.replace(
    /```[^]*?```|~~~[^]*?~~~|`[^`\n]*`|(!\[[^\]\n]*\]\(\s*|<img\b[^>]*?\bsrc\s*=\s*)(?:<([^>\n]+)>|"([^"\n]+)"|'([^'\n]+)'|([^)\s>]+))/gi,
    (match, start, bracket, double, single, plain) => {
      const url = bracket || double || single || plain;
      if (!start || !url) return match;
      const at = match.lastIndexOf(url);
      return match.slice(0, at) + image(url) + match.slice(at + url.length);
    },
  );
  return {
    title: (
      (typeof meta?.title === 'string' && meta.title.trim()) ||
      posix.basename(file).replace(/\.md$/i, '')
    ).slice(0, 200),
    category,
    content,
    tags: Array.isArray(meta?.tags)
      ? meta.tags.filter((t) => typeof t === 'string').slice(0, 50)
      : [],
    private: /^(true|1)$/i.test(String(meta?.private)),
    hidden: /^(true|1)$/i.test(String(meta?.hidden)),
    disableComments: meta?.comment === false,
    cover: typeof meta?.cover === 'string' ? image(meta.cover) : '',
  };
}
@Injectable()
export class GithubNotesTask {
  private busy = false;
  private logger = new Logger(GithubNotesTask.name);
  constructor(
    @InjectModel('Setting') private readonly settings: Model<SettingDocument>,
    private readonly drafts: DraftProvider,
  ) {}
  private async load(): Promise<GithubNotes | undefined> {
    const row = await this.settings.findOne(key).exec();
    return row?.value as GithubNotes;
  }
  async status() {
    const state = await this.load();
    return state ? publicStatus(state) : null;
  }
  private async exclusive<T>(operation: () => Promise<T>) {
    if (this.busy) throw new ConflictException('GitHub sync already running');
    this.busy = true;
    try {
      return await operation();
    } finally {
      this.busy = false;
    }
  }
  async configure(body: unknown) {
    return this.exclusive(async () => {
      const cfg = sourceConfig(body);
      const prev = await this.load();
      const same =
        prev && prev.repo === cfg.repo && prev.branch === cfg.branch && prev.folder === cfg.folder;
      const value: GithubNotes = { ...(same ? prev : { seen: [] }), ...cfg };
      if (prev) await this.settings.updateOne(key, { value });
      else await this.settings.create({ ...key, value });
      return publicStatus(value);
    });
  }

  @Cron('0 17 * * * *')
  async tick() {
    if (this.busy || isDemoSite()) return;
    try {
      await this.run(true);
    } catch {
      this.logger.warn('GitHub notes sync failed. See the import settings.');
    }
  }

  async run(scheduled = false) {
    rejectDemoWrite();
    return this.exclusive(async () => {
      const state = await this.load();
      if (scheduled && !state?.enabled) return;
      if (!state) throw new BadRequestException('Configure a public repository first');
      const { repo, branch, folder, category } = sourceConfig(state);
      const api = 'https://api.github.com/repos/' + repo;
      const save = () => this.settings.updateOne(key, { value: state }).exec();
      state.lastRun = new Date().toISOString();
      state.error = '';
      state.imported = 0;
      state.pending = 0;
      try {
        const commit = JSON.parse(
          await download(api + '/commits/' + encodeURIComponent(branch), 5 * MB),
        );
        if (!sha.test(commit.sha) || !sha.test(commit.commit?.tree?.sha))
          throw new Error('Invalid commit');
        const tree = JSON.parse(
          await download(api + '/git/trees/' + commit.commit.tree.sha + '?recursive=1', 8 * MB),
        );
        if (tree.truncated || !Array.isArray(tree.tree))
          throw new Error('Incomplete repository tree');
        const docs: Entry[] = tree.tree.filter(
          (e: Entry) =>
            e.type === 'blob' &&
            e.mode !== '120000' &&
            (!folder || e.path.startsWith(folder + '/')) &&
            /\.md$/i.test(e.path),
        );
        if (
          !docs.length ||
          docs.length > 500 ||
          docs.some((e) => !sha.test(e.sha) || !e.path.split('/').every(segment) || e.size > MB)
        )
          throw new Error('Select a folder with 1–500 Markdown files, up to 1 MB each.');
        const base = `https://raw.githubusercontent.com/${repo}/${commit.sha}/`;
        const paths = new Set(docs.map((e) => e.path));
        const seen = new Map(
          state.seen.filter((e) => paths.has(e.path)).map((e) => [e.path, e.sha]),
        );
        const changed = docs.filter((e) => seen.get(e.path) !== e.sha);
        state.pending = changed.length;
        const started = Date.now();
        let invalid = 0;
        for (const doc of changed) {
          if (state.imported >= 25 || invalid >= 25) break;
          if (Date.now() - started > 30000) break;
          const raw = await download(base + encodePath(doc.path), MB);
          let draft: ReturnType<typeof noteDraft>;
          try {
            draft = noteDraft(raw, doc.path, base, category);
          } catch {
            invalid++;
            if (!state.error) state.error = 'Invalid front matter: ' + doc.path;
            continue;
          }
          const draftKey = createHash('sha256')
            .update(JSON.stringify([repo, branch, doc.path, commit.sha, doc.sha]))
            .digest('hex')
            .slice(0, 24);
          if (await this.drafts.createSyncedDraft(draft, draftKey)) state.imported++;
          // Only checkpoint successful writes. Never upsert by title, edit an
          // earlier draft, republish an article or delete local work.
          seen.set(doc.path, doc.sha);
          state.seen = Array.from(seen, ([path, sha]) => ({ path, sha }));
          state.pending--;
          await save();
        }
      } catch (error) {
        const detail = String(error?.message || '');
        state.error =
          /^(GitHub HTTP \d{3}|Select a folder|Incomplete repository tree|GitHub response too large)/.test(
            detail,
          )
            ? detail
            : 'Sync failed. Check GitHub connectivity and Markdown front matter.';
        await save();
        throw new BadRequestException(state.error);
      }
      await save();
      return publicStatus(state);
    });
  }
}

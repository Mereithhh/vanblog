import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(input?: string | Date | number | null, includeTime = true): string {
  if (!input) return '-';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '-';
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (!includeTime) return date;
  return `${date} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Clamps timezone-skewed timestamps so relative time never displays negative durations (#369). */
export function formatTimeAgo(input?: string | Date | number | null, nowMs = Date.now()): string {
  if (!input) return '-';
  let str = typeof input === 'string' ? input.trim() : '';
  let ts = NaN;
  if (typeof input === 'number') {
    ts = input;
  } else if (input instanceof Date) {
    ts = input.getTime();
  } else if (str) {
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(str)) {
      str = `${str.replace(' ', 'T')}Z`;
    }
    ts = Date.parse(str);
  }
  if (!Number.isFinite(ts)) return '-';
  const diffSec = Math.floor((nowMs - ts) / 1000);
  if (diffSec <= 0) return '刚刚';
  if (diffSec <= 60) return `${diffSec}秒前`;
  if (diffSec <= 3600) return `${Math.floor(diffSec / 60)}分钟前`;
  if (diffSec <= 86400) return `${Math.floor(diffSec / 3600)}小时前`;
  return `${Math.floor(diffSec / 86400)}天前`;
}

/** Splits tags on English/Chinese commas, semicolons, and newlines — never plain space (#489). */
export function parseTagTokens(raw: string): string[] {
  return Array.from(
    new Set(
      String(raw || '')
        .split(/[,，;；\r\n]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
}

/** Canonical audit endpoint avoiding /log segment blocked by ad-blockers (#289). */
export function buildAuditSearchUrl(type: string, page: number, pageSize = 10): string {
  return `/api/admin/audit?event=${encodeURIComponent(type)}&page=${page}&pageSize=${pageSize}`;
}

/** Protects Arrow/Backspace/Delete inside text inputs/textareas while keeping Ctrl/Cmd+S working (#390, #233). */
export function isEditableElement(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if (target.isContentEditable) return true;
  return false;
}

export function isSaveShortcut(e: KeyboardEvent): boolean {
  return (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's';
}

/** Pads plain paragraph line breaks with two trailing spaces when soft-break preference is enabled (#311). */
export function applySoftLineBreakToText(text: string): string {
  const lines = text.split(/\r?\n/);
  let inFence = false;
  return lines
    .map((line, idx) => {
      const trimmed = line.trim();
      if (/^(`{3,}|~{3,})/.test(trimmed)) {
        inFence = !inFence;
        return line;
      }
      if (inFence || idx === lines.length - 1) return line;
      if (!trimmed || /^#{1,6}\s/.test(trimmed) || /  $/.test(line)) return line;
      const nextTrimmed = (lines[idx + 1] || '').trim();
      if (!nextTrimmed || /^(`{3,}|~{3,}|#{1,6}\s|[-*+]\s|\d+\.\s|>|\|)/.test(nextTrimmed)) {
        return line;
      }
      return `${line}  `;
    })
    .join('\n');
}

/** Strictly escapes HTML/XML before rendering ANSI system log lines (#615). */
export function escapeLogHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function countMarkdownWords(md: string): number {
  const plain = String(md || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*`~\[\]()!_-]/g, ' ');
  // Avoid allocating one match and one array slot per Chinese character.
  let count = 0,
    word = false;
  for (const char of plain) {
    if (char >= '\u4e00' && char <= '\u9fff') {
      count++;
      word = false;
    } else if (/\s/.test(char)) word = false;
    else if (!word) {
      word = true;
      count++;
    }
  }
  return count;
}

export function sanitizeSlug(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

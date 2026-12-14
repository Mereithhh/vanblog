import { useEffect, useRef, useState } from 'react';

type Writing = { title: string; content: string };
type Backup = Writing & { at: number; key: string };

function same(a: Writing, b: Writing) {
  return a.title === b.title && a.content === b.content;
}

function readCopy(store: Storage, key: string): Backup | null {
  try {
    const copy = JSON.parse(store.getItem(key) || 'null');
    if (typeof copy?.title === 'string' && typeof copy.content === 'string' && Number.isFinite(copy.at)) {
      return { title: copy.title, content: copy.content, at: copy.at, key };
    }
  } catch {
    /* Ignore a damaged copy without hiding other tabs' work. */
  }
  return null;
}

// A different tab may have continued writing since the recovery dialog opened.
function removeUnchanged(store: Storage, copy: Backup) {
  const latest = readCopy(store, copy.key);
  if (latest && latest.at === copy.at && same(latest, copy)) store.removeItem(copy.key);
}

// Each mounted editor owns its own copy. Store only title and content, never
// passwords or other metadata. Protected posts use tab-scoped session storage.
export function useWritingBackup(prefix: string, protectedPost: boolean, text: Writing) {
  const [key] = useState(() => prefix + '.' + crypto.getRandomValues(new Uint32Array(3)).join('-'));
  const [saved, setSaved] = useState<Writing | null>(null);
  const [candidates, setCandidates] = useState<Backup[]>([]);
  const [written, setWritten] = useState<Writing | null>(null);
  const [failed, setFailed] = useState(false);
  const pending = candidates[0];
  const dirty = saved && !same(saved, text);
  const timer = useRef<number | undefined>(undefined);
  const flush = useRef<(() => void) | null>(null);
  const recovered = useRef<Backup | null>(null);

  function clear() {
    window.clearTimeout(timer.current);
    flush.current = null;
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
      if (recovered.current)
        removeUnchanged(protectedPost ? sessionStorage : localStorage, recovered.current);
    } catch {
      /* Storage may be disabled. */
    }
    recovered.current = null;
    setWritten(null);
    setFailed(false);
  }

  function loaded(original: Writing, isProtected: boolean) {
    setSaved(original);
    try {
      const storage = isProtected ? sessionStorage : localStorage;
      const copies: Backup[] = [];
      for (const name of Object.keys(storage)) {
        if (!name.startsWith(prefix + '.')) continue;
        const copy = readCopy(storage, name);
        if (!copy) continue;
        if (same(copy, original)) removeUnchanged(storage, copy);
        else copies.push(copy);
      }
      setCandidates(copies.sort((a, b) => b.at - a.at));
    } catch {
      /* Start with the server copy. */
    }
  }

  useEffect(() => {
    if (!saved || pending) return;
    if (!dirty) {
      if (written || flush.current) clear();
      return;
    }
    const copy = { title: text.title, content: text.content };
    const write = () => {
      try {
        const storage = protectedPost ? sessionStorage : localStorage;
        if (protectedPost) localStorage.removeItem(key);
        storage.setItem(key, JSON.stringify({ ...copy, at: Date.now() }));
        if (recovered.current) removeUnchanged(storage, recovered.current);
        recovered.current = null;
        setWritten(copy);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    };
    flush.current = write;
    timer.current = window.setTimeout(write, 450);
    return () => window.clearTimeout(timer.current);
  }, [saved, pending, text.title, text.content, protectedPost, key]);

  useEffect(() => {
    const persist = () => flush.current?.();
    const warn = (event: BeforeUnloadEvent) => {
      if (!flush.current) return;
      persist();
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    window.addEventListener('pagehide', persist);
    return () => {
      window.removeEventListener('beforeunload', warn);
      window.removeEventListener('pagehide', persist);
      persist();
    };
  }, []);

  return {
    loaded,
    saved,
    pending,
    dirty,
    failed,
    candidates,
    status: !dirty
      ? 'serverSaved'
      : failed
        ? 'backupFailed'
        : written && same(text, written)
          ? 'localSaved'
          : 'unsaved',
    choose(name: string) {
      setCandidates((list) => [...list.filter((c) => c.key === name), ...list.filter((c) => c.key !== name)]);
    },
    resolve(restore: boolean) {
      if (restore) {
        recovered.current = pending;
        setCandidates([]);
      } else {
        try {
          removeUnchanged(protectedPost ? sessionStorage : localStorage, pending);
        } catch {
          /* unavailable */
        }
        setCandidates((list) => list.slice(1));
      }
    },
    markSaved(next: Writing) {
      clear();
      setSaved(next);
    },
    updateTitle(title: string) {
      setSaved((previous) => previous && { ...previous, title });
    },
  };
}

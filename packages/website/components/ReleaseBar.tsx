import { useEffect, useLayoutEffect, useState } from "react";
import styles from "./ReleaseBar.module.css";

// Both official homepages link to the same announcement, with separate
// preferences per origin. New announcements have their own dismissal state.
export const releaseVersion = "v2.10.0";
const storageKey = "vanblog.dismissedRelease";
export const releasePath = "/blog/vanblog-2-10-0";

// The demo serves pre-rendered HTML. Hide a dismissed update before first paint.
export const releaseInit = `try{if(localStorage.getItem("${storageKey}")==="${releaseVersion}")document.documentElement.classList.add("vb-release-closed")}catch(e){}`;

// On client-side navigation check before paint, including the docs SPA.
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function ReleaseBar({ href, label, closeLabel, sidebar }: {
  href: string;
  label: string;
  closeLabel: string;
  sidebar?: boolean;
}) {
  const [closed, setClosed] = useState(false);
  useBeforePaint(() => {
    try {
      if (localStorage.getItem(storageKey) === releaseVersion) setClosed(true);
    } catch { /* Storage can be disabled. */ }
  }, []);

  function dismiss() {
    setClosed(true);
    try {
      localStorage.setItem(storageKey, releaseVersion);
    } catch { /* Closing still works on this page. */ }
  }

  if (closed) return null;
  return (
    <aside className={styles.bar} data-release-bar={releaseVersion} data-sidebar={sidebar || undefined}>
      <div className={styles.inner}>
        <a className={styles.link} href={href}>
          <strong>{releaseVersion}</strong>
          <span>{label}</span>
          <svg width="15" height="15" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="1.55"
            strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true">
            <path d="M2.5 9H15M10 4l5 5-5 5" />
          </svg>
        </a>
        <button type="button" aria-label={closeLabel} onClick={dismiss}>
          <svg width="14" height="14" viewBox="0 0 16 16" stroke="currentColor" fill="none"
            strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d="M3 3l10 10M3 13L13 3" />
          </svg>
        </button>
      </div>
    </aside>
  );
}

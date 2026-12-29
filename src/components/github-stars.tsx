"use client";

import { useEffect, useSyncExternalStore } from "react";
import { GithubLogo } from "@/components/icons";
import {
  GITHUB_REPO_URL,
  fetchGithubStarsCount,
  formatGithubStars,
  githubStarsCacheFresh,
  readGithubStarsCacheFromStorage,
  resolveGithubStarsCount,
  writeGithubStarsCache,
} from "@/lib/github-stars";

const listeners = new Set<() => void>();
let memoryCount: number | null | undefined;

function emitGithubStars() {
  for (const listener of listeners) listener();
}

function subscribeGithubStars(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readGithubStarsSnapshot() {
  if (memoryCount !== undefined) return memoryCount;
  return readGithubStarsCacheFromStorage()?.count ?? null;
}

function publishGithubStars(count: number | null) {
  memoryCount = count;
  emitGithubStars();
}

export function GithubStarsLink() {
  const count = useSyncExternalStore(
    subscribeGithubStars,
    readGithubStarsSnapshot,
    () => null,
  );

  useEffect(() => {
    const cached = readGithubStarsCacheFromStorage();
    if (cached) publishGithubStars(cached.count);
    if (githubStarsCacheFresh(cached)) return;

    let cancelled = false;
    const load = async () => {
      const fetched = window.claraDesktop?.githubStars
        ? await window.claraDesktop.githubStars()
        : await fetchGithubStarsCount();
      if (cancelled) return;
      const next = resolveGithubStarsCount({
        cached: cached?.count ?? null,
        fetched,
      });
      if (fetched !== null) writeGithubStarsCache(fetched);
      publishGithubStars(next);
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const label = count === null ? null : formatGithubStars(count);

  return (
    <a
      className="github-stars sidebar-help"
      href={GITHUB_REPO_URL}
      target="_blank"
      rel="noreferrer"
      aria-label={
        label
          ? `Abrir projeto no GitHub, ${label} estrelas`
          : "Abrir projeto no GitHub"
      }
    >
      <GithubLogo size={16} />
      {label ? <span>{label}</span> : null}
    </a>
  );
}

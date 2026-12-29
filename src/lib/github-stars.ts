export const GITHUB_REPO_URL = "https://github.com/cesaroeduardo/clara-finance";
export const GITHUB_STARS_API_URL =
  "https://api.github.com/repos/cesaroeduardo/clara-finance";
export const GITHUB_STARS_CACHE_KEY = "clara-github-stars";
export const GITHUB_STARS_TTL_MS = 6 * 60 * 60 * 1000;

export type GithubStarsCache = {
  count: number;
  fetchedAt: number;
};

export function isGithubStarsApiUrl(url: string) {
  return url === GITHUB_STARS_API_URL;
}

export function formatGithubStars(count: number) {
  if (!Number.isFinite(count) || count < 0) return null;
  return new Intl.NumberFormat("pt-BR", {
    notation: "compact",
    compactDisplay: "short",
    maximumFractionDigits: 1,
  })
    .format(Math.floor(count))
    .replace(/\u00a0/g, " ");
}

export function parseGithubStarsPayload(payload: unknown) {
  if (!payload || typeof payload !== "object") return null;
  const count = (payload as { stargazers_count?: unknown }).stargazers_count;
  if (typeof count !== "number" || !Number.isInteger(count) || count < 0) {
    return null;
  }
  return count;
}

export function readGithubStarsCache(
  raw: string | null,
  now = Date.now(),
): GithubStarsCache | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GithubStarsCache>;
    if (
      typeof parsed.count !== "number" ||
      !Number.isInteger(parsed.count) ||
      parsed.count < 0 ||
      typeof parsed.fetchedAt !== "number" ||
      !Number.isFinite(parsed.fetchedAt)
    ) {
      return null;
    }
    if (parsed.fetchedAt > now + 60_000) return null;
    return { count: parsed.count, fetchedAt: parsed.fetchedAt };
  } catch {
    return null;
  }
}

export function githubStarsCacheFresh(
  cache: GithubStarsCache | null,
  now = Date.now(),
  ttl = GITHUB_STARS_TTL_MS,
) {
  return Boolean(cache && now - cache.fetchedAt < ttl);
}

export function resolveGithubStarsCount(input: {
  cached: number | null;
  fetched: number | null;
}) {
  if (input.fetched !== null) return input.fetched;
  return input.cached;
}

export function readGithubStarsCacheFromStorage(now = Date.now()) {
  try {
    return readGithubStarsCache(
      localStorage.getItem(GITHUB_STARS_CACHE_KEY),
      now,
    );
  } catch {
    return null;
  }
}

export function writeGithubStarsCache(count: number, now = Date.now()) {
  try {
    localStorage.setItem(
      GITHUB_STARS_CACHE_KEY,
      JSON.stringify({ count, fetchedAt: now }),
    );
  } catch {
    // A tela segue mesmo se o navegador bloquear o armazenamento.
  }
}

export async function fetchGithubStarsCount(
  fetcher: typeof fetch = fetch,
): Promise<number | null> {
  try {
    const response = await fetcher(GITHUB_STARS_API_URL, {
      method: "GET",
      headers: { Accept: "application/vnd.github+json" },
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
    });
    if (!response.ok) return null;
    return parseGithubStarsPayload(await response.json());
  } catch {
    return null;
  }
}

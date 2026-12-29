import {
  GITHUB_STARS_API_URL,
  isGithubStarsApiUrl,
} from "./navigation-policy.ts";

export async function fetchGithubStarsCount(
  fetcher: typeof fetch = fetch,
): Promise<number | null> {
  if (!isGithubStarsApiUrl(GITHUB_STARS_API_URL)) return null;
  try {
    const response = await fetcher(GITHUB_STARS_API_URL, {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "ClaraFinance",
      },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return null;
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object") return null;
    const count = (payload as { stargazers_count?: unknown }).stargazers_count;
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0) {
      return null;
    }
    return count;
  } catch {
    return null;
  }
}

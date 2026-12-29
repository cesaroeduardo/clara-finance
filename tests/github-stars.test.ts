import assert from "node:assert/strict";
import test from "node:test";
import {
  GITHUB_STARS_API_URL,
  GITHUB_STARS_TTL_MS,
  fetchGithubStarsCount,
  formatGithubStars,
  githubStarsCacheFresh,
  isGithubStarsApiUrl,
  parseGithubStarsPayload,
  readGithubStarsCache,
  resolveGithubStarsCount,
} from "../src/lib/github-stars";

test("formata estrelas no padrão compacto em português", () => {
  assert.equal(formatGithubStars(0), "0");
  assert.equal(formatGithubStars(330), "330");
  assert.equal(formatGithubStars(1000), "1 mil");
  assert.equal(formatGithubStars(1200), "1,2 mil");
  assert.equal(formatGithubStars(12500), "12,5 mil");
  assert.equal(formatGithubStars(-1), null);
  assert.equal(formatGithubStars(Number.NaN), null);
});

test("lê só stargazers_count inteiro e não negativo", () => {
  assert.equal(parseGithubStarsPayload({ stargazers_count: 330 }), 330);
  assert.equal(parseGithubStarsPayload({ stargazers_count: 1.5 }), null);
  assert.equal(parseGithubStarsPayload({ stargazers_count: -2 }), null);
  assert.equal(parseGithubStarsPayload({}), null);
  assert.equal(parseGithubStarsPayload(null), null);
});

test("cache local vale por algumas horas e ignora lixo", () => {
  const now = 1_000_000;
  const fresh = readGithubStarsCache(
    JSON.stringify({ count: 330, fetchedAt: now - 60_000 }),
    now,
  );
  assert.deepEqual(fresh, { count: 330, fetchedAt: now - 60_000 });
  assert.equal(githubStarsCacheFresh(fresh, now), true);
  const stale = readGithubStarsCache(
    JSON.stringify({
      count: 330,
      fetchedAt: now - GITHUB_STARS_TTL_MS - 1,
    }),
    now,
  );
  assert.equal(githubStarsCacheFresh(stale, now), false);
  assert.equal(readGithubStarsCache("{", now), null);
  assert.equal(
    readGithubStarsCache(JSON.stringify({ count: "330" }), now),
    null,
  );
});

test("falha de rede usa o cache e, sem cache, não mostra número", async () => {
  assert.equal(resolveGithubStarsCount({ cached: 330, fetched: null }), 330);
  assert.equal(resolveGithubStarsCount({ cached: null, fetched: null }), null);
  assert.equal(resolveGithubStarsCount({ cached: 300, fetched: 330 }), 330);

  const failed = await fetchGithubStarsCount(async () => {
    throw new Error("offline");
  });
  assert.equal(failed, null);

  const rejected = await fetchGithubStarsCount(async () => {
    return new Response("nope", { status: 403 });
  });
  assert.equal(rejected, null);
});

test("a busca usa só o endpoint público do repositório", async () => {
  assert.equal(isGithubStarsApiUrl(GITHUB_STARS_API_URL), true);
  assert.equal(
    isGithubStarsApiUrl(
      "https://api.github.com/repos/cesaroeduardo/clara-finance/stargazers",
    ),
    false,
  );

  let requested = "";
  const count = await fetchGithubStarsCount(async (input, init) => {
    requested = String(input);
    assert.equal(init?.credentials, "omit");
    assert.equal(init?.referrerPolicy, "no-referrer");
    return Response.json({
      stargazers_count: 330,
      full_name: "cesaroeduardo/clara-finance",
    });
  });
  assert.equal(requested, GITHUB_STARS_API_URL);
  assert.equal(count, 330);
});

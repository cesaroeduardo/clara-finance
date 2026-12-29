import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fetchGithubStarsCount } from "./github-stars.ts";
import { GITHUB_STARS_API_URL } from "./navigation-policy.ts";

describe("estrelas do GitHub no desktop", () => {
  it("lê stargazers_count só do endpoint liberado", async () => {
    let requested = "";
    const count = await fetchGithubStarsCount(async (input) => {
      requested = String(input);
      return Response.json({ stargazers_count: 330 });
    });
    assert.equal(requested, GITHUB_STARS_API_URL);
    assert.equal(count, 330);
  });

  it("falha em silêncio quando a rede ou o payload falham", async () => {
    assert.equal(
      await fetchGithubStarsCount(async () => {
        throw new Error("offline");
      }),
      null,
    );
    assert.equal(
      await fetchGithubStarsCount(async () => new Response("nope", { status: 403 })),
      null,
    );
    assert.equal(
      await fetchGithubStarsCount(async () => Response.json({ stargazers_count: "330" })),
      null,
    );
  });
});

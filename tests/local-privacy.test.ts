import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { NextRequest } from "next/server";
import {
  isAllowedRequestHost,
  isLocalNetworkHost,
  isPublicPreview,
  modeOf,
} from "../src/lib/http";
import { financeDatabaseFile } from "../src/lib/db";
import {
  initializeMerchantAssets,
  listMerchantAssets,
} from "../src/lib/merchant-assets";
import { merchantAssetFor } from "../src/lib/merchants";

test("rede local exige opt-in explicito e preserva bloqueio de hosts publicos", () => {
  const previous = process.env.ALLOW_LAN_ACCESS;
  try {
    for (const value of [undefined, "false", "1"]) {
      if (value === undefined) delete process.env.ALLOW_LAN_ACCESS;
      else process.env.ALLOW_LAN_ACCESS = value;
      assert.equal(isLocalNetworkHost("127.0.0.1"), true);
      assert.equal(isLocalNetworkHost("localhost"), true);
      assert.equal(isLocalNetworkHost("::1"), true);
      assert.equal(isLocalNetworkHost("192.168.1.20"), false);
      assert.equal(isLocalNetworkHost("computador.local"), false);
      assert.throws(() =>
        modeOf(new NextRequest("http://192.168.1.20/api/data")),
      );
    }
    process.env.ALLOW_LAN_ACCESS = "true";
    assert.equal(
      modeOf(new NextRequest("http://192.168.1.20/api/data")),
      "personal",
    );
    assert.equal(isLocalNetworkHost("example.com"), false);
  } finally {
    if (previous === undefined) delete process.env.ALLOW_LAN_ACCESS;
    else process.env.ALLOW_LAN_ACCESS = previous;
  }
});

test("preview público libera hosts remotos só com ALLOW_PUBLIC_PREVIEW", () => {
  const previous = process.env.ALLOW_PUBLIC_PREVIEW;
  try {
    delete process.env.ALLOW_PUBLIC_PREVIEW;
    assert.equal(isAllowedRequestHost("clara.cesaroeduardo.com"), false);
    assert.throws(() =>
      modeOf(new NextRequest("https://clara.cesaroeduardo.com/api/data")),
    );
    process.env.ALLOW_PUBLIC_PREVIEW = "true";
    assert.equal(isPublicPreview(), true);
    assert.equal(isAllowedRequestHost("clara.cesaroeduardo.com"), true);
    assert.equal(
      modeOf(
        new NextRequest("https://clara.cesaroeduardo.com/api/data?mode=demo"),
      ),
      "demo",
    );
    assert.equal(
      modeOf(
        new NextRequest(
          "https://clara.cesaroeduardo.com/api/data?mode=personal",
        ),
      ),
      "demo",
    );
    assert.equal(
      modeOf(new NextRequest("https://clara.cesaroeduardo.com/api/data")),
      "demo",
    );
  } finally {
    if (previous === undefined) delete process.env.ALLOW_PUBLIC_PREVIEW;
    else process.env.ALLOW_PUBLIC_PREVIEW = previous;
  }
});

test("preview público usa SQLite em memória e não guarda modo pessoal", () => {
  const previousPreview = process.env.ALLOW_PUBLIC_PREVIEW;
  const previousPath = process.env.DATABASE_PATH;
  const file = path.join(
    process.cwd(),
    "work",
    "public-preview-should-not-exist.sqlite",
  );
  try {
    process.env.ALLOW_PUBLIC_PREVIEW = "true";
    process.env.DATABASE_PATH = file;
    assert.equal(financeDatabaseFile(), ":memory:");
    fs.mkdirSync("work", { recursive: true });
    fs.rmSync(file, { force: true });
    const result = spawnSync(
      process.execPath,
      [
        "--import",
        "tsx",
        "--eval",
        `const { db, getData } = await import("./src/lib/db.ts");
         const database = db();
         const personalAccounts = database.prepare("SELECT count(*) AS n FROM accounts WHERE mode='personal'").get().n;
         const personalTransactions = database.prepare("SELECT count(*) AS n FROM transactions WHERE mode='personal'").get().n;
         const demo = getData("demo");
         const personal = getData("personal");
         console.log(JSON.stringify({
           name: database.name,
           personalAccounts,
           personalTransactions,
           demoAccounts: demo.accounts.length,
           demoMode: demo.mode,
           pluggyConfigured: demo.pluggyConfigured,
           personalSnapshotAccounts: personal.accounts.length,
           personalSnapshotTransactions: personal.transactions.length,
           personalSnapshotConnections: personal.connections.length,
         }));`,
      ],
      {
        encoding: "utf8",
        cwd: process.cwd(),
        env: {
          ...process.env,
          ALLOW_PUBLIC_PREVIEW: "true",
          DATABASE_PATH: file,
        },
      },
    );
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const snapshot = JSON.parse(
      result.stdout.trim().split("\n").at(-1) || "{}",
    ) as {
      name: string;
      personalAccounts: number;
      personalTransactions: number;
      demoAccounts: number;
      demoMode: string;
      pluggyConfigured: boolean;
      personalSnapshotAccounts: number;
      personalSnapshotTransactions: number;
      personalSnapshotConnections: number;
    };
    assert.equal(snapshot.name === ":memory:" || snapshot.name === "", true);
    assert.equal(fs.existsSync(file), false);
    assert.equal(snapshot.personalAccounts, 0);
    assert.equal(snapshot.personalTransactions, 0);
    assert.equal(snapshot.demoMode, "demo");
    assert.ok(snapshot.demoAccounts > 0);
    assert.equal(snapshot.pluggyConfigured, false);
    assert.equal(snapshot.personalSnapshotAccounts, 0);
    assert.equal(snapshot.personalSnapshotTransactions, 0);
    assert.equal(snapshot.personalSnapshotConnections, 0);
  } finally {
    fs.rmSync(file, { force: true });
    if (previousPreview === undefined) delete process.env.ALLOW_PUBLIC_PREVIEW;
    else process.env.ALLOW_PUBLIC_PREVIEW = previousPreview;
    if (previousPath === undefined) delete process.env.DATABASE_PATH;
    else process.env.DATABASE_PATH = previousPath;
  }
});

test("migra nomes e imagens uma vez, sem copiar para demo ou instalacoes novas", () => {
  fs.mkdirSync("work", { recursive: true });
  const directory = fs.mkdtempSync(
    path.join(process.cwd(), "work", "merchant-test-"),
  );
  const file = path.join(directory, "test.sqlite");
  const image = "data:image/png;base64,dGVzdA==";
  fs.writeFileSync(
    `${file}.legacy-merchants.json`,
    JSON.stringify([{ match: "Fornecedor privado ficticio", src: image }]),
  );
  const database = new Database(":memory:");
  const fresh = new Database(":memory:");
  try {
    for (const db of [database, fresh])
      db.exec("CREATE TABLE schema_migrations(version INTEGER PRIMARY KEY)");
    initializeMerchantAssets(database, file);
    const assets = listMerchantAssets(database, "personal");
    assert.equal(
      merchantAssetFor("FORNECEDOR PRIVADO FICTICIO", assets),
      image,
    );
    assert.deepEqual(listMerchantAssets(database, "demo"), []);
    database.exec("DELETE FROM merchant_assets");
    initializeMerchantAssets(database, file);
    assert.deepEqual(listMerchantAssets(database, "personal"), []);
    initializeMerchantAssets(fresh, path.join(directory, "fresh.sqlite"));
    assert.deepEqual(listMerchantAssets(fresh, "personal"), []);
  } finally {
    database.close();
    fresh.close();
  }
});

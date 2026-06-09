/**
 * hub.db のキャプチャinboxデータを Neon に移行するスクリプト
 *
 * 使い方:
 *   1. .env.local に DATABASE_URL を設定する
 *   2. node scripts/migrate-from-sqlite.mjs
 */

import Database from "better-sqlite3";
import { neon } from "@neondatabase/serverless";
import path from "path";
import { fileURLToPath } from "url";
import { config } from "dotenv";

config({ path: ".env.local" });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = "/Users/uedamakoto/src/second-brain-workspace/data/hub.db";

const CAPTURE_SOURCES = new Set(["ios-shortcuts", "manual", "ai-chat", "cursor"]);

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("ERROR: DATABASE_URL が .env.local に設定されていません");
    process.exit(1);
  }

  const sql = neon(url);

  // テーブル作成
  console.log("テーブルを作成中...");
  await sql`
    CREATE TABLE IF NOT EXISTS entries (
      id          TEXT PRIMARY KEY,
      created_at  TEXT NOT NULL,
      title       TEXT NOT NULL,
      content     TEXT NOT NULL DEFAULT '',
      type        TEXT NOT NULL DEFAULT 'thought',
      tags_json   TEXT NOT NULL DEFAULT '[]',
      status      TEXT NOT NULL DEFAULT 'inbox',
      source      TEXT NOT NULL DEFAULT 'manual',
      stars       INTEGER NOT NULL DEFAULT 0,
      summary     TEXT
    )
  `;

  // SQLite から読み込み
  console.log(`SQLite を読み込み中: ${DB_PATH}`);
  const db = new Database(DB_PATH, { readonly: true });
  const rows = db.prepare(
    `SELECT * FROM entries WHERE source IN ('ios-shortcuts','manual','ai-chat','cursor')`
  ).all();
  db.close();

  console.log(`移行対象: ${rows.length} 件`);

  // Neon に挿入
  let count = 0;
  for (const row of rows) {
    await sql`
      INSERT INTO entries (id, created_at, title, content, type, tags_json, status, source, stars, summary)
      VALUES (
        ${row.id},
        ${row.createdAt},
        ${row.title},
        ${row.content ?? ""},
        ${row.type},
        ${row.tagsJson ?? "[]"},
        ${row.status},
        ${row.source},
        ${row.stars ?? 0},
        ${row.summary ?? null}
      )
      ON CONFLICT (id) DO NOTHING
    `;
    count++;
    if (count % 10 === 0) process.stdout.write(`\r${count}/${rows.length} 件...`);
  }

  console.log(`\n✅ 移行完了: ${count} 件`);
}

main().catch((e) => { console.error(e); process.exit(1); });

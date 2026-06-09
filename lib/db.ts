/**
 * Neon (PostgreSQL) データベース層
 * better-sqlite3 の同期APIと異なり、全て async/await で書く
 */

import { neon } from "@neondatabase/serverless";

function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL が設定されていません");
  return neon(url);
}

export type Entry = {
  id: string;
  createdAt: string;
  title: string;
  content: string;
  type: string;
  tags: string[];
  status: string;
  source: string;
  stars: number;
  summary: string | null;
};

/** テーブル初期化（初回のみ実行） */
export async function initSchema() {
  const sql = getSql();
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
}

function toEntry(row: Record<string, unknown>): Entry {
  return {
    id: row.id as string,
    createdAt: row.created_at as string,
    title: row.title as string,
    content: row.content as string,
    type: row.type as string,
    tags: JSON.parse((row.tags_json as string) ?? "[]"),
    status: row.status as string,
    source: row.source as string,
    stars: row.stars as number,
    summary: row.summary as string | null,
  };
}

/** キャプチャinbox の全エントリ取得（新しい順） */
export async function getCaptureEntries(): Promise<Entry[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM entries
    ORDER BY created_at DESC
  `;
  return rows.map(toEntry);
}

/** 1件取得 */
export async function getEntry(id: string): Promise<Entry | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM entries WHERE id = ${id}
  `;
  return rows[0] ? toEntry(rows[0]) : null;
}

/** 新規追加 */
export async function createEntry(data: {
  title: string;
  content: string;
  type: string;
  source: string;
}): Promise<Entry> {
  const sql = getSql();
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  await sql`
    INSERT INTO entries (id, created_at, title, content, type, source)
    VALUES (${id}, ${createdAt}, ${data.title}, ${data.content}, ${data.type}, ${data.source})
  `;
  return (await getEntry(id))!;
}

/** 更新 */
export async function updateEntry(
  id: string,
  patch: Partial<Pick<Entry, "title" | "content" | "stars" | "status" | "summary">>
): Promise<Entry | null> {
  const sql = getSql();
  if (patch.title !== undefined) {
    await sql`UPDATE entries SET title = ${patch.title} WHERE id = ${id}`;
  }
  if (patch.content !== undefined) {
    await sql`UPDATE entries SET content = ${patch.content} WHERE id = ${id}`;
  }
  if (patch.stars !== undefined) {
    await sql`UPDATE entries SET stars = ${patch.stars} WHERE id = ${id}`;
  }
  if (patch.status !== undefined) {
    await sql`UPDATE entries SET status = ${patch.status} WHERE id = ${id}`;
  }
  if (patch.summary !== undefined) {
    await sql`UPDATE entries SET summary = ${patch.summary} WHERE id = ${id}`;
  }
  return getEntry(id);
}

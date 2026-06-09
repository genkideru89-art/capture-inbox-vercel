import { NextRequest, NextResponse } from "next/server";
import { getCaptureEntries, createEntry } from "@/lib/db";

/** 一覧取得 */
export async function GET() {
  const entries = await getCaptureEntries();
  return NextResponse.json(entries);
}

/** 新規追加 */
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { title, content = "", type = "thought", source = "manual" } = body;
  if (!title) {
    return NextResponse.json({ error: "title は必須です" }, { status: 422 });
  }
  const entry = await createEntry({ title, content, type, source });
  return NextResponse.json(entry, { status: 201 });
}

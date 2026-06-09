import { NextRequest, NextResponse } from "next/server";
import { getEntry, updateEntry } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

/** 1件取得 */
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const entry = await getEntry(id);
  if (!entry) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(entry);
}

/** 更新 */
export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const patch = await req.json();
  const entry = await updateEntry(id, patch);
  if (!entry) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(entry);
}

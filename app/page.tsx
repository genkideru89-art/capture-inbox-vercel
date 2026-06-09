"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

type Entry = {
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

const SOURCE_LABEL: Record<string, string> = {
  "ios-shortcuts": "iOS",
  manual: "手動",
  "ai-chat": "AI対話",
  cursor: "Cursor",
};

const TYPE_COLOR: Record<string, string> = {
  thought: "bg-purple-100 text-purple-800",
  note: "bg-blue-100 text-blue-800",
  task: "bg-orange-100 text-orange-800",
  document: "bg-gray-100 text-gray-800",
  "ai-input": "bg-green-100 text-green-800",
};

export default function Home() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/entries")
      .then((r) => r.json())
      .then((data) => {
        setEntries(data);
        setLoading(false);
      });
  }, []);

  async function handleSave() {
    if (!selected) return;
    const res = await fetch(`/api/entries/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editTitle, content: editContent }),
    });
    const updated = await res.json();
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    setSelected(updated);
    setEditing(false);
  }

  async function handleAdd() {
    if (!newTitle.trim()) return;
    const res = await fetch("/api/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTitle, content: newContent, source: "manual" }),
    });
    const created = await res.json();
    setEntries((prev) => [created, ...prev]);
    setNewTitle("");
    setNewContent("");
    setAdding(false);
    setSelected(created);
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* 左ペイン：一覧 */}
      <div className="w-80 border-r bg-white flex flex-col">
        <div className="p-4 border-b flex items-center justify-between">
          <div>
            <h1 className="font-bold text-lg">キャプチャ inbox</h1>
            <p className="text-sm text-gray-500">{entries.length} 件</p>
          </div>
          <Button size="sm" onClick={() => setAdding(true)}>＋ 追加</Button>
        </div>

        {adding && (
          <div className="p-3 border-b bg-blue-50 flex flex-col gap-2">
            <input
              className="border rounded px-2 py-1 text-sm w-full"
              placeholder="タイトル"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              autoFocus
            />
            <Textarea
              className="text-sm"
              placeholder="本文（任意）"
              rows={3}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAdd}>保存</Button>
              <Button size="sm" variant="outline" onClick={() => setAdding(false)}>キャンセル</Button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {loading && <p className="p-4 text-sm text-gray-400">読み込み中...</p>}
          {entries.map((entry) => (
            <button
              key={entry.id}
              onClick={() => { setSelected(entry); setEditing(false); }}
              className={`w-full text-left p-3 border-b hover:bg-gray-50 transition-colors ${
                selected?.id === entry.id ? "bg-blue-50 border-l-2 border-l-blue-500" : ""
              }`}
            >
              <p className="text-sm font-medium line-clamp-2">{entry.title}</p>
              <div className="flex items-center gap-1 mt-1">
                <span className="text-xs text-gray-400">
                  {entry.createdAt.slice(0, 10)}
                </span>
                {entry.source && (
                  <Badge variant="outline" className="text-xs px-1 py-0">
                    {SOURCE_LABEL[entry.source] ?? entry.source}
                  </Badge>
                )}
                <span className={`text-xs px-1 rounded ${TYPE_COLOR[entry.type] ?? "bg-gray-100"}`}>
                  {entry.type}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 右ペイン：詳細 */}
      <div className="flex-1 p-6 overflow-y-auto">
        {!selected ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            左のリストからエントリを選択してください
          </div>
        ) : editing ? (
          <Card className="p-6 flex flex-col gap-4 max-w-2xl">
            <input
              className="border rounded px-3 py-2 text-lg font-bold w-full"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
            <Textarea
              rows={12}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
            />
            <div className="flex gap-2">
              <Button onClick={handleSave}>保存</Button>
              <Button variant="outline" onClick={() => setEditing(false)}>キャンセル</Button>
            </div>
          </Card>
        ) : (
          <div className="max-w-2xl flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-xl font-bold">{selected.title}</h2>
              <Button
                size="sm"
                variant="outline"
                onClick={() => { setEditTitle(selected.title); setEditContent(selected.content); setEditing(true); }}
              >
                編集
              </Button>
            </div>
            <div className="flex gap-2 text-sm text-gray-500">
              <span>{selected.createdAt.slice(0, 10)}</span>
              <span>·</span>
              <span>{SOURCE_LABEL[selected.source] ?? selected.source}</span>
              <span>·</span>
              <span>{selected.type}</span>
            </div>
            {selected.content && (
              <Card className="p-4">
                <pre className="whitespace-pre-wrap text-sm text-gray-700 font-sans">
                  {selected.content}
                </pre>
              </Card>
            )}
            {selected.summary && (
              <Card className="p-4 bg-yellow-50">
                <p className="text-xs text-yellow-700 font-bold mb-1">AI 要約</p>
                <p className="text-sm text-gray-700">{selected.summary}</p>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

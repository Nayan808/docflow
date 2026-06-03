"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Doc {
  id: string;
  title: string;
  updatedAt: string;
  sharedBy?: { name: string; email: string };
  permission?: string;
}

interface DocsData {
  owned: Doc[];
  shared: Doc[];
}

export default function DocumentsPage() {
  const router = useRouter();
  const [data, setData] = useState<DocsData | null>(null);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    const [docsRes, meRes] = await Promise.all([
      fetch("/api/documents"),
      fetch("/api/auth/me"),
    ]);
    if (!docsRes.ok) { router.push("/login"); return; }
    setData(await docsRes.json());
    if (meRes.ok) setUser(await meRes.json());
  }

  useEffect(() => { load(); }, []);

  async function createDoc() {
    setCreating(true);
    const res = await fetch("/api/documents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "Untitled Document" }) });
    const doc = await res.json();
    router.push(`/documents/${doc.id}`);
  }

  async function deleteDoc(id: string) {
    if (!confirm("Delete this document?")) return;
    await fetch(`/api/documents/${id}`, { method: "DELETE" });
    load();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const doc = await res.json();
      if (!res.ok) { setUploadError(doc.error ?? "Upload failed"); return; }
      router.push(`/documents/${doc.id}`);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const fmt = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">DocFlow</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">{user?.name}</span>
          <button
            onClick={logout}
            className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-100"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Actions */}
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={createDoc}
            disabled={creating}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <span className="text-lg leading-none">+</span>
            {creating ? "Creating…" : "New Document"}
          </button>

          <label className="flex items-center gap-2 cursor-pointer bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <span>{uploading ? "Uploading…" : "Import .txt / .md"}</span>
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.md,.markdown"
              className="hidden"
              onChange={handleUpload}
              disabled={uploading}
            />
          </label>
          {uploadError && <p className="text-sm text-red-600">{uploadError}</p>}
        </div>

        {/* My Documents */}
        <Section title="My Documents" count={data?.owned.length ?? 0}>
          {data?.owned.length === 0 && (
            <p className="text-sm text-gray-400 py-4">No documents yet. Create one above.</p>
          )}
          {data?.owned.map((doc) => (
            <DocRow
              key={doc.id}
              doc={doc}
              badge="Owner"
              badgeColor="blue"
              fmt={fmt}
              onDelete={() => deleteDoc(doc.id)}
            />
          ))}
        </Section>

        {/* Shared with Me */}
        {(data?.shared.length ?? 0) > 0 && (
          <Section title="Shared with Me" count={data?.shared.length ?? 0}>
            {data?.shared.map((doc) => (
              <DocRow
                key={doc.id}
                doc={doc}
                badge={`Shared by ${doc.sharedBy?.name ?? "someone"}`}
                badgeColor="green"
                fmt={fmt}
              />
            ))}
          </Section>
        )}
      </main>
    </div>
  );
}

function Section({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-8">
      <div className="flex items-baseline gap-2 mb-3">
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        <span className="text-xs text-gray-400">{count}</span>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
        {children}
      </div>
    </div>
  );
}

function DocRow({
  doc,
  badge,
  badgeColor,
  fmt,
  onDelete,
}: {
  doc: Doc;
  badge: string;
  badgeColor: "blue" | "green";
  fmt: (d: string) => string;
  onDelete?: () => void;
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-green-50 text-green-700",
  };

  return (
    <div className="flex items-center px-4 py-3 hover:bg-gray-50 group">
      <Link href={`/documents/${doc.id}`} className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{doc.title}</p>
        <p className="text-xs text-gray-400 mt-0.5">Updated {fmt(doc.updatedAt)}</p>
      </Link>
      <span className={`ml-3 px-2 py-0.5 rounded-full text-xs font-medium ${colors[badgeColor]}`}>
        {badge}
      </span>
      {onDelete && (
        <button
          onClick={onDelete}
          className="ml-3 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity text-sm px-2"
        >
          ✕
        </button>
      )}
    </div>
  );
}

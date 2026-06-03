"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import ShareModal from "@/components/ShareModal";

const RichEditor = dynamic(() => import("@/components/RichEditor"), { ssr: false });

interface DocData {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
  isOwner: boolean;
  canEdit: boolean;
}

const AUTOSAVE_DELAY = 1200;

export default function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [doc, setDoc] = useState<DocData | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved");
  const [showShare, setShowShare] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = useRef<{ title: string; content: string } | null>(null);

  useEffect(() => {
    fetch(`/api/documents/${id}`)
      .then(async (res) => {
        if (res.status === 404 || res.status === 401) { setNotFound(true); return; }
        const d = await res.json();
        setDoc(d);
        setTitle(d.title);
        setContent(d.content);
      });
  }, [id]);

  const scheduleSave = useCallback(
    (newTitle: string, newContent: string) => {
      pendingSave.current = { title: newTitle, content: newContent };
      setSaveStatus("unsaved");
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(async () => {
        if (!pendingSave.current) return;
        setSaveStatus("saving");
        try {
          await fetch(`/api/documents/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(pendingSave.current),
          });
          setSaveStatus("saved");
          pendingSave.current = null;
        } catch {
          setSaveStatus("unsaved");
        }
      }, AUTOSAVE_DELAY);
    },
    [id]
  );

  function handleTitleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setTitle(e.target.value);
    scheduleSave(e.target.value, content);
  }

  function handleContentChange(json: string) {
    setContent(json);
    scheduleSave(title, json);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Document not found or you don't have access.</p>
          <Link href="/documents" className="text-blue-600 hover:underline text-sm">
            ← Back to documents
          </Link>
        </div>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400 text-sm">Loading…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 bg-white sticky top-0 z-20">
        <Link href="/documents" className="text-gray-400 hover:text-gray-700 text-sm shrink-0">
          ← Docs
        </Link>

        <input
          value={title}
          onChange={handleTitleChange}
          disabled={!doc.canEdit}
          className="flex-1 text-sm font-medium text-gray-900 bg-transparent focus:outline-none px-1 py-0.5 rounded hover:bg-gray-50 focus:bg-gray-50 disabled:cursor-default min-w-0"
          aria-label="Document title"
        />

        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-xs ${
            saveStatus === "saved" ? "text-gray-400" :
            saveStatus === "saving" ? "text-blue-500" :
            "text-amber-500"
          }`}>
            {saveStatus === "saved" ? "Saved" : saveStatus === "saving" ? "Saving…" : "Unsaved"}
          </span>

          {!doc.isOwner && (
            <span className="px-2 py-0.5 rounded-full bg-green-50 text-green-700 text-xs font-medium">
              Shared
            </span>
          )}

          {doc.isOwner && (
            <button
              onClick={() => setShowShare(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Share
            </button>
          )}
        </div>
      </header>

      {/* Editor */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto min-h-full">
          <RichEditor
            content={content}
            onChange={handleContentChange}
            editable={doc.canEdit}
          />
        </div>
      </div>

      {showShare && (
        <ShareModal docId={id} onClose={() => setShowShare(false)} />
      )}
    </div>
  );
}

"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect, useCallback } from "react";

interface Props {
  content: string;
  onChange: (json: string) => void;
  editable?: boolean;
}

export default function RichEditor({ content, onChange, editable = true }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: "Start writing…" }),
    ],
    content: tryParse(content),
    editable,
    onUpdate: ({ editor }) => {
      onChange(JSON.stringify(editor.getJSON()));
    },
  });

  useEffect(() => {
    if (editor && content) {
      const current = JSON.stringify(editor.getJSON());
      if (current !== content) {
        editor.commands.setContent(tryParse(content), { emitUpdate: false });
      }
    }
  }, [content, editor]);

  if (!editor) return null;

  return (
    <div className="flex flex-col h-full">
      {editable && <Toolbar editor={editor} />}
      <div className="flex-1 overflow-auto">
        <EditorContent
          editor={editor}
          className="min-h-full prose prose-sm max-w-none px-8 py-6 focus:outline-none"
        />
      </div>
    </div>
  );
}

function tryParse(json: string) {
  try {
    return JSON.parse(json);
  } catch {
    return { type: "doc", content: [{ type: "paragraph" }] };
  }
}

function Toolbar({ editor }: { editor: ReturnType<typeof useEditor> }) {
  if (!editor) return null;

  const btn = (active: boolean) =>
    `px-2.5 py-1.5 rounded text-sm font-medium transition-colors ${
      active ? "bg-gray-200 text-gray-900" : "text-gray-600 hover:bg-gray-100"
    }`;

  return (
    <div className="flex flex-wrap items-center gap-1 px-4 py-2 border-b border-gray-200 bg-white sticky top-0 z-10">
      {/* Text style */}
      <ToolGroup>
        <button onClick={() => editor.chain().focus().toggleBold().run()} className={btn(editor.isActive("bold"))} title="Bold (⌘B)"><b>B</b></button>
        <button onClick={() => editor.chain().focus().toggleItalic().run()} className={btn(editor.isActive("italic"))} title="Italic (⌘I)"><i>I</i></button>
        <button onClick={() => editor.chain().focus().toggleUnderline().run()} className={btn(editor.isActive("underline"))} title="Underline (⌘U)"><u>U</u></button>
        <button onClick={() => editor.chain().focus().toggleStrike().run()} className={btn(editor.isActive("strike"))} title="Strikethrough"><s>S</s></button>
      </ToolGroup>

      <Divider />

      {/* Headings */}
      <ToolGroup>
        {([1, 2, 3] as const).map((level) => (
          <button
            key={level}
            onClick={() => editor.chain().focus().toggleHeading({ level }).run()}
            className={btn(editor.isActive("heading", { level }))}
            title={`Heading ${level}`}
          >
            H{level}
          </button>
        ))}
        <button onClick={() => editor.chain().focus().setParagraph().run()} className={btn(!editor.isActive("heading"))} title="Paragraph">¶</button>
      </ToolGroup>

      <Divider />

      {/* Lists */}
      <ToolGroup>
        <button onClick={() => editor.chain().focus().toggleBulletList().run()} className={btn(editor.isActive("bulletList"))} title="Bullet list">• List</button>
        <button onClick={() => editor.chain().focus().toggleOrderedList().run()} className={btn(editor.isActive("orderedList"))} title="Numbered list">1. List</button>
      </ToolGroup>

      <Divider />

      {/* Alignment */}
      <ToolGroup>
        <button onClick={() => editor.chain().focus().setTextAlign("left").run()} className={btn(editor.isActive({ textAlign: "left" }))} title="Align left">←</button>
        <button onClick={() => editor.chain().focus().setTextAlign("center").run()} className={btn(editor.isActive({ textAlign: "center" }))} title="Center">↔</button>
        <button onClick={() => editor.chain().focus().setTextAlign("right").run()} className={btn(editor.isActive({ textAlign: "right" }))} title="Align right">→</button>
      </ToolGroup>

      <Divider />

      {/* Misc */}
      <ToolGroup>
        <button onClick={() => editor.chain().focus().toggleBlockquote().run()} className={btn(editor.isActive("blockquote"))} title="Blockquote">&ldquo;</button>
        <button onClick={() => editor.chain().focus().toggleCode().run()} className={btn(editor.isActive("code"))} title="Inline code">{"`"}</button>
        <button onClick={() => editor.chain().focus().toggleCodeBlock().run()} className={btn(editor.isActive("codeBlock"))} title="Code block">{"</>"}</button>
      </ToolGroup>

      <Divider />

      {/* Undo/Redo */}
      <ToolGroup>
        <button onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} className="px-2.5 py-1.5 rounded text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-30" title="Undo (⌘Z)">↩</button>
        <button onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} className="px-2.5 py-1.5 rounded text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-30" title="Redo (⌘⇧Z)">↪</button>
      </ToolGroup>
    </div>
  );
}

function ToolGroup({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-0.5">{children}</div>;
}

function Divider() {
  return <div className="w-px h-5 bg-gray-200 mx-1" />;
}

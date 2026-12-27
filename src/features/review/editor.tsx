"use client";
import { useEffect, useRef } from "react";
import {
  EditorView,
  lineNumbers,
  Decoration,
  placeholder,
  keymap,
} from "@codemirror/view";
import { Compartment } from "@codemirror/state";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from "@codemirror/commands";
import {
  syntaxHighlighting,
  HighlightStyle,
  bracketMatching,
} from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { java } from "@codemirror/lang-java";
import { rust } from "@codemirror/lang-rust";
import { go } from "@codemirror/lang-go";
import { cpp } from "@codemirror/lang-cpp";
import { json } from "@codemirror/lang-json";
import { unwrapSnippet } from "./source";
import type { Finding } from "./sample";

const grammar = {
  py: python,
  js: javascript,
  jsx: () => javascript({ jsx: true }),
  ts: () => javascript({ typescript: true }),
  tsx: () => javascript({ typescript: true, jsx: true }),
  c: cpp,
  cpp,
  java,
  go,
  rs: rust,
  json,
};
const style = HighlightStyle.define([
  {
    tag: [tags.keyword, tags.operatorKeyword],
    color: "var(--keyword)",
    fontWeight: "600",
  },
  {
    tag: [
      tags.function(tags.variableName),
      tags.definition(tags.function(tags.variableName)),
      tags.typeName,
    ],
    color: "var(--fn)",
  },
  { tag: [tags.number, tags.bool, tags.null], color: "var(--num)" },
  { tag: tags.string, color: "var(--str)" },
  { tag: tags.comment, color: "var(--comment)", fontStyle: "italic" },
]);
export default function Editor({
  initial,
  ext,
  issues,
  jump,
  onEdit,
}: {
  initial: string;
  ext: string;
  issues: Finding[];
  jump?: { line: number };
  onEdit: (text: string, pasted?: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    view = useRef<EditorView | null>(null);
  const marks = useRef(new Compartment()),
    mode = useRef(new Compartment());
  const edit = useRef(onEdit);
  edit.current = onEdit;
  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      doc: initial,
      extensions: [
        history(),
        lineNumbers(),
        bracketMatching(),
        mode.current.of([]),
        marks.current.of([]),
        syntaxHighlighting(style),
        placeholder("Paste code or drop a source file here…"),
        EditorView.contentAttributes.of({
          "aria-label": "Source code",
          spellcheck: "false",
        }),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) return;
          const paste = update.transactions.find((tr) =>
            tr.isUserEvent("input.paste"),
          );
          const parts: string[] = [];
          paste?.changes.iterChanges((_a, _b, _c, _d, inserted) =>
            parts.push(inserted.toString()),
          );
          edit.current(
            update.state.doc.toString(),
            paste ? parts.join("\n") : undefined,
          );
        }),
      ],
    });
    view.current = editor;
    return () => editor.destroy();
  }, []);
  useEffect(() => {
    view.current?.dispatch({
      effects: mode.current.reconfigure([
        grammar[ext as keyof typeof grammar](),
        EditorView.clipboardInputFilter.of((text, state) => {
          const { selection, doc } = state;
          return selection.ranges.length === 1 &&
            selection.main.from === 0 &&
            selection.main.to === doc.length
            ? unwrapSnippet(text, ext)
            : text;
        }),
      ]),
    });
  }, [ext]);
  useEffect(() => {
    const editor = view.current!;
    const lines = new Set<number>();
    const ranges = issues.flatMap(({ line, severity }) => {
      if (line < 1 || line > editor.state.doc.lines || lines.has(line))
        return [];
      lines.add(line);
      return [
        Decoration.line({ class: "mark " + severity }).range(
          editor.state.doc.line(line).from,
        ),
      ];
    });
    editor.dispatch({
      effects: marks.current.reconfigure(
        EditorView.decorations.of(Decoration.set(ranges, true)),
      ),
    });
  }, [issues]);
  useEffect(() => {
    const e = view.current!;
    if (!jump || jump.line > e.state.doc.lines) return;
    const anchor = e.state.doc.line(jump.line).from;
    e.dispatch({
      selection: { anchor },
      effects: EditorView.scrollIntoView(anchor, { y: "center" }),
    });
    e.focus();
  }, [jump]);
  return <div ref={host} className="editor-host" />;
}

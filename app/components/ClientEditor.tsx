"use client";
import dynamic from "next/dynamic";

const EditorApp = dynamic(() => import("./EditorApp").then((mod) => mod.EditorApp), {
  ssr: false,
  loading: () => <main className="loading-screen"><div className="loading-mark">✦</div><p>도안 작업실을 펼치는 중이에요…</p></main>,
});
export function ClientEditor() { return <EditorApp />; }

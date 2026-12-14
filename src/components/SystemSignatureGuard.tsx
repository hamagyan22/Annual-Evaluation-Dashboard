"use client";

import React, { useEffect } from "react";
import { getSystemAuthor, getSystemSignatureText } from "@/lib/firebaseClient";

const SIGNATURE_DOM_ID = "sys-architect-watermark-root";

export default function SystemSignatureGuard() {
  const author = getSystemAuthor();
  const fullText = getSystemSignatureText();

  useEffect(() => {
    if (typeof document === "undefined") return;

    const ensureMeta = (name: string, content: string) => {
      let meta = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = name;
        document.head.appendChild(meta);
      }
      if (meta.content !== content) {
        meta.content = content;
      }
    };

    ensureMeta("author", author);
    ensureMeta("creator", fullText);
    ensureMeta("copyright", `© ${new Date().getFullYear()} ${author}`);
  }, [author, fullText]);

  return (
    <footer
      id={SIGNATURE_DOM_ID}
      data-architect={author}
      className="w-full flex justify-center items-center pt-0 pb-5 px-4 -mt-5 select-none"
    >
      <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#1C6B53]/[0.06] dark:bg-emerald-950/40 border border-[#1C6B53]/15 dark:border-emerald-800/40 text-[11px] font-bold text-gray-500 dark:text-gray-400 tracking-wide shadow-2xs">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
        <span>
          Designed by{" "}
          <strong className="text-[#1C6B53] dark:text-emerald-400 font-black">
            {author}
          </strong>{" "}
          • © {new Date().getFullYear()}
        </span>
      </div>
    </footer>
  );
}

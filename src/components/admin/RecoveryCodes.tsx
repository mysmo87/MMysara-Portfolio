"use client";

import { useState } from "react";
import { Button } from "./ui";

/** Shows single-use recovery codes once, with copy and download options. */
export function RecoveryCodes({ codes }: { codes: string[] }) {
  const [copied, setCopied] = useState(false);
  const text = codes.join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const download = () => {
    const blob = new Blob(
      [`Knowledge base administration: recovery codes\nEach code works once. Keep them somewhere safe and private.\n\n${text}\n`],
      { type: "text/plain" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "recovery-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <ul className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-abyss/60 p-4 font-mono text-[14px] tracking-wider text-ivory" aria-label="Recovery codes">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" onClick={copy}>
          {copied ? "Copied" : "Copy codes"}
        </Button>
        <Button type="button" onClick={download}>
          Download as text
        </Button>
      </div>
    </div>
  );
}

"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export default function CopyMenuLinkButton({ value }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      type="button"
      onClick={copyLink}
      className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#e9582a] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#cf4821]"
    >
      {copied ? <Check size={15} /> : <Copy size={15} />}
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}

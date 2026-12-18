"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function VerifyEmailContent() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  const email = params.get("email") || "";
  const [state, setState] = useState(token ? "loading" : "missing");
  const [message, setMessage] = useState(token ? "Verifying your email…" : "Verification link is missing.");
  const [resending, setResending] = useState(false);
  const verificationStarted = useRef(false);

  useEffect(() => {
    if (!token || verificationStarted.current) return;
    verificationStarted.current = true;
    fetch("/api/auth/verify-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, email }) })
      .then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.message); setState("success"); setMessage(result.message); setTimeout(() => router.push(result.alreadyVerified ? "/login" : "/dashboard"), 1400); })
      .catch((error) => { setState("expired"); setMessage(error.message || "Unable to verify email."); });
  }, [router, token]);

  async function resendLink() {
    setResending(true);
    try { const response = await fetch("/api/auth/resend-verification", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }); const result = await response.json(); if (!response.ok) throw new Error(result.message); setState("sent"); setMessage(result.message); }
    catch (error) { setMessage(error.message || "Unable to resend link."); }
    finally { setResending(false); }
  }

  return <main className="grid min-h-screen place-items-center bg-[#fffaf3] px-6"><div className={`w-full max-w-md rounded-3xl border bg-white p-8 text-center shadow-xl transition-all duration-500 ${state === "success" ? "animate-bounce border-green-200" : "border-[#eee5d7]"}`}><div className={`mx-auto grid h-16 w-16 place-items-center rounded-full text-3xl ${state === "success" ? "bg-green-100" : "bg-[#fff2d9]"}`}>{state === "success" ? "✓" : "✉"}</div><h1 className="mt-5 text-2xl font-black text-[#202219]">{state === "success" ? "Email verified! 😊" : "Verify your email! 😒"}</h1><p className={`mt-3 text-[#73746a] } `}>{message}</p>{state === "expired" && email && <button type="button" onClick={resendLink} disabled={resending} className="mt-6 rounded-xl bg-[#e9582a] px-5 py-3 font-bold text-white transition hover:bg-[#cf4821] disabled:opacity-60">{resending ? "Sending…" : "Send verification link again"}</button>}{state === "sent" && <p className="mt-5 text-sm font-bold text-[#e9582a]">Check your inbox and verify within 5 minutes.</p>}</div></main>;
}

export default function VerifyEmailPage() { return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#fffaf3]">Verifying your email…</main>}><VerifyEmailContent /></Suspense>; }

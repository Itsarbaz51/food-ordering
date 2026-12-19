"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, ChefHat, Eye, EyeOff, LockKeyhole, Mail, Store, UserRound } from "lucide-react";

export default function AuthForm({ mode = "login", portal = "restaurant" }) {
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [otpExpiresAt, setOtpExpiresAt] = useState(0);
  const [resendingOtp, setResendingOtp] = useState(false);

  async function resendOtp() {
    setResendingOtp(true);
    setError("");
    try {
      const response = await fetch("/api/auth/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ identifier: email }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to resend code");
      setOtp("");
      setOtpExpiresAt(Date.now() + 300000);
    } catch (err) {
      setError(err.message || "Unable to resend code");
    } finally {
      setResendingOtp(false);
    }
  }
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState([]);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors([]);
    setNotice("");
    setLoading(true);

    try {
      if (forgotMode) {
        const response = await fetch(otpSent ? "/api/auth/reset-password" : "/api/auth/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(otpSent ? { identifier: email, otp, password: resetPassword } : { identifier: email }) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to continue");
        if (!otpSent) { setOtpSent(true); setOtpExpiresAt(Date.now() + 300000); }
        else { setForgotMode(false); setOtpSent(false); setOtp(""); setResetPassword(""); }
        return;
      }
      const response = await fetch(isSignup ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isSignup
            ? { name, restaurantName, email, phone, password }
            : { identifier: email, password, portal }
        ),
      });
      const result = await response.json();

      if (!response.ok) {
        const details = Object.entries(result.errors || {}).flatMap(([field, messages]) => (messages || []).map((message) => `${field}: ${message}`));
        setFieldErrors(details);
        throw new Error(result.message || "Something went wrong");
      }

      if (result.requiresEmailVerification) {
        setNotice(result.message || "Please check your email to verify your account.");
        return;
      }

      const role = result.data?.user?.role;
      window.location.assign(role === "super_admin" ? "/admin" : ["owner", "manager"].includes(role) ? "/dashboard" : "/dashboard/welcome");
    } catch (err) {
      setError(err.message || "Please try again");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-[#fffaf3] lg:grid-cols-[.9fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-[#202219] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="absolute -right-20 top-1/4 h-80 w-80 rounded-full bg-[#e9582a]/20 blur-3xl" />
        <Link href="/" className="relative flex items-center gap-2 text-xl font-black"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#e9582a]"><ChefHat size={21} /></span>Tably</Link>
        <div className="relative max-w-lg pb-16">
          <p className="text-sm font-bold uppercase tracking-[.2em] text-[#ffad8f]">Restaurant operations, made simple</p>
          <h1 className="mt-5 text-5xl font-black leading-tight">Good food deserves a smoother service.</h1>
          <p className="mt-5 text-lg leading-8 text-white/65">Keep your menu, incoming orders, and pickup updates together while your team focuses on the food.</p>
          <div className="mt-8 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#e9582a]"><Store size={20} /></span>
            <div><p className="font-bold">One simple workspace</p><p className="mt-1 text-sm text-white/55">For your counter and kitchen</p></div>
          </div>
        </div>
        <p className="relative text-sm text-white/45">Simple tools for local restaurants and cafes.</p>
      </aside>

      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-14 xl:px-24">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-lg font-black lg:hidden"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e9582a] text-white"><ChefHat size={18} /></span>Tably</Link>
          <Link href="/" className="ml-auto inline-flex items-center gap-2 text-sm font-semibold text-[#73746a] hover:text-[#202219]"><ArrowLeft size={16} /> Home</Link>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <div className="mb-8">
            <p className="text-sm font-bold uppercase tracking-[.16em] text-[#e9582a]">{portal === "admin" ? "Platform team" : "Restaurant workspace"}</p>
            <h2 className="mt-3 text-4xl font-black tracking-tight text-[#202219]">{isSignup ? "Create your account" : portal === "admin" ? "Admin sign in" : "Welcome back"}</h2>
            <p className="mt-3 leading-6 text-[#73746a]">
              {isSignup ? "Set up your restaurant and start managing orders." : portal === "admin" ? "Sign in with your platform administrator account." : "Sign in to manage your menu and restaurant orders."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <>
                <label className="block text-sm font-bold text-[#34362d]">Your name
                  <span className="mt-1.5 flex items-center rounded-xl border border-[#e5dfd4] bg-white px-3 focus-within:border-[#e9582a]"><UserRound size={18} className="text-[#89877e]" /><input required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Aman Khan" className="w-full bg-transparent px-3 py-3.5 font-normal outline-none" /></span>
                </label>
                <label className="block text-sm font-bold text-[#34362d]">Restaurant name
                  <span className="mt-1.5 flex items-center rounded-xl border border-[#e5dfd4] bg-white px-3 focus-within:border-[#e9582a]"><Store size={18} className="text-[#89877e]" /><input required minLength={2} maxLength={100} value={restaurantName} onChange={(event) => setRestaurantName(event.target.value)} placeholder="e.g. The Little Bun" className="w-full bg-transparent px-3 py-3.5 font-normal outline-none" /></span>
                </label>
              </>
            )}
            <label className="block text-sm font-bold text-[#34362d]">{isSignup ? "Email address" : "Email or phone"}
              <span className="mt-1.5 flex items-center rounded-xl border border-[#e5dfd4] bg-white px-3 focus-within:border-[#e9582a]"><Mail size={18} className="text-[#89877e]" /><input type={isSignup ? "email" : "text"} required autoComplete={isSignup ? "email" : "username"} value={email} onChange={(event) => setEmail(event.target.value)} placeholder={isSignup ? "you@restaurant.com" : "you@restaurant.com or 9876543210"} className="w-full bg-transparent px-3 py-3.5 font-normal outline-none" /></span>
            </label>
            {isSignup && (
              <label className="block text-sm font-bold text-[#34362d]">Mobile number
                <span className="mt-1.5 flex items-center rounded-xl border border-[#e5dfd4] bg-white px-3 focus-within:border-[#e9582a]"><span className="border-r border-[#e5dfd4] pr-3 text-sm font-semibold text-[#73746a]">+91</span><input type="tel" required inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} value={phone} onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="98765 43210" className="w-full bg-transparent px-3 py-3.5 font-normal outline-none" /></span>
              </label>
            )}
            {!forgotMode && <label className="block text-sm font-bold text-[#34362d]">Password
              <span className="mt-1.5 flex items-center rounded-xl border border-[#e5dfd4] bg-white px-3 focus-within:border-[#e9582a]"><LockKeyhole size={18} className="shrink-0 text-[#89877e]" /><input type={showPassword ? "text" : "password"} required minLength={isSignup ? 8 : 1} autoComplete={isSignup ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isSignup ? "At least 8 characters" : "Enter your password"} className="w-full bg-transparent px-3 py-3.5 font-normal outline-none" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} className="shrink-0 rounded-lg p-1.5 text-[#89877e] transition hover:bg-[#f1ece2] hover:text-[#202219]"><span className="sr-only">{showPassword ? "Hide password" : "Show password"}</span>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span>
            </label>}
            {forgotMode && otpSent && <><label className="block text-sm font-bold text-[#34362d]">Verification code
              <span className="mt-1.5 flex items-center rounded-xl border border-[#e9582a] bg-[#fffaf3] px-3"><input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" className="w-full bg-transparent py-3.5 text-center text-2xl font-black tracking-[.55em] outline-none" /></span>
            </label><label className="block text-sm font-bold text-[#34362d]">New password
              <span className="mt-1.5 flex items-center rounded-xl border border-[#e5dfd4] bg-white px-3"><LockKeyhole size={18} className="text-[#89877e]" /><input required minLength={8} type={showPassword ? "text" : "password"} value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} placeholder="At least 8 characters" className="w-full bg-transparent py-3.5 outline-none" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} className="p-1.5 text-[#89877e]">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span>
            </label><div className="flex items-center justify-between rounded-xl bg-[#fff2d9] p-3 text-sm font-bold text-[#77551b]"><span>Code valid for 5 minutes.</span><button type="button" onClick={resendOtp} disabled={resendingOtp} className="text-[#e9582a] underline disabled:opacity-50">{resendingOtp ? "Sending..." : "Send OTP again"}</button></div></>}

            {(error || fieldErrors.length > 0) && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700"><p>{error}</p>{fieldErrors.length > 0 && <ul className="mt-1 list-disc pl-5">{fieldErrors.map((message, index) => <li key={`${message}-${index}`}>{message}</li>)}</ul>}</div>}
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-[#e9582a] px-5 py-4 font-bold text-white transition hover:bg-[#cf4821] disabled:cursor-wait disabled:opacity-60">
              {loading ? "Please wait…" : forgotMode ? (otpSent ? "Reset password" : "Send verification code") : isSignup ? "Create restaurant account" : "Sign in"} {!loading && <ArrowRight className="ml-1 inline" size={17} />}
            </button>
          </form>

          {!isSignup && !forgotMode && <button type="button" onClick={() => { setForgotMode(true); setError(""); }} className="mt-5 w-full text-center text-sm font-bold text-[#e9582a] hover:underline">Forgot password?</button>}
          {forgotMode && <button type="button" onClick={() => { setForgotMode(false); setOtpSent(false); setError(""); }} className="mt-5 w-full text-center text-sm font-bold text-[#73746a] hover:text-[#202219]">Back to sign in</button>}
          {!forgotMode && portal === "admin" ? (
            <p className="mt-6 rounded-xl bg-[#f1ece2] p-4 text-sm leading-6 text-[#73746a]">Admin accounts are created by the platform administrator. Restaurant owners can <Link href="/login" className="font-bold text-[#e9582a]">sign in here</Link>.</p>
          ) : (
            <p className="mt-6 text-center text-sm text-[#73746a]">
              {isSignup ? "Already have an account? " : "New to Tably? "}
              <Link href={isSignup ? "/login" : "/signup"} className="font-bold text-[#e9582a] hover:underline">{isSignup ? "Log in" : "Create a restaurant account"}</Link>
            </p>
          )}
        </div>
        <p className="text-center text-xs text-[#9a988f]">By continuing, you agree to use Tably for your restaurant business.</p>
      </section>
      {notice && <div role="status" className="fixed inset-0 z-50 grid place-items-center bg-[#202219]/50 px-5 backdrop-blur-sm"><div className="w-full max-w-sm animate-[popup_.35s_ease-out] rounded-3xl border border-[#f0d6a0] bg-white p-7 text-center shadow-2xl"><div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#fff2d9] text-3xl">✉</div><h3 className="mt-4 text-2xl font-black text-[#202219]">Check your email</h3><p className="mt-3 leading-6 text-[#73746a]">{notice}</p><button type="button" onClick={() => setNotice("")} className="mt-6 w-full rounded-xl bg-[#e9582a] px-5 py-3 font-bold text-white transition hover:bg-[#cf4821]">Okay</button></div></div>}
    </main>
  );
}

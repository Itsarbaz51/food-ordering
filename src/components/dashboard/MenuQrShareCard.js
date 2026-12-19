"use client";

import { useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, MessageCircle, QrCode, X } from "lucide-react";

export default function MenuQrShareCard({ restaurantName, menuUrl }) {
  const [qrPreview, setQrPreview] = useState(null);
  const [creatingQr, setCreatingQr] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function copyMenuLink() {
    await navigator.clipboard.writeText(new URL(menuUrl, window.location.origin).href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function createMenuQr() {
    setCreatingQr(true);
    setError("");

    try {
      const link = new URL(menuUrl, window.location.origin).href;
      const qrDataUrl = await QRCode.toDataURL(link, {
        width: 720,
        margin: 2,
        errorCorrectionLevel: "H",
        color: { dark: "#202219", light: "#ffffff" },
      });
      const canvas = document.createElement("canvas");
      canvas.width = 820;
      canvas.height = 940;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not prepare the menu QR image.");

      context.fillStyle = "#fffaf3";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#202219";
      context.font = "700 38px Arial";
      context.textAlign = "center";
      context.fillText(restaurantName || "Restaurant", canvas.width / 2, 58, 760);
      context.fillStyle = "#73746a";
      context.font = "500 22px Arial";
      context.fillText("Scan to explore our menu", canvas.width / 2, 102);

      const qrImage = new Image();
      await new Promise((resolve, reject) => {
        qrImage.onload = resolve;
        qrImage.onerror = reject;
        qrImage.src = qrDataUrl;
      });
      context.drawImage(qrImage, 50, 130, 720, 720);
      context.fillStyle = "#e9582a";
      context.font = "700 22px Arial";
      context.fillText("Developed by Tablyaxentralabs.in", canvas.width / 2, 895);

      setQrPreview({ dataUrl: canvas.toDataURL("image/png"), link });
    } catch (qrError) {
      setError(qrError.message || "Unable to create menu QR code.");
    } finally {
      setCreatingQr(false);
    }
  }

  async function shareOnWhatsApp() {
    const link = new URL(menuUrl, window.location.origin).href;
    const message = `🍽️ ${restaurantName || "Restaurant"}\n\nExplore our menu and order online:\n${link}\n\n✨ Developed by Tablyaxentralabs.in`;
    const cleanMessage = `Menu from ${restaurantName || "Restaurant"}\n\nExplore our menu and order online:\n${link}\n\nPowered by Tablyaxentralabs.in`;
    try {
      const qrDataUrl = await QRCode.toDataURL(link, { width: 720, margin: 2, errorCorrectionLevel: "H", color: { dark: "#202219", light: "#ffffff" } });
      const qrBlob = await (await fetch(qrDataUrl)).blob();
      const qrFile = new File([qrBlob], `${(restaurantName || "restaurant").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-menu-qr.png`, { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [qrFile] })) { await navigator.share({ title: `${restaurantName || "Restaurant"} menu`, text: cleanMessage, files: [qrFile] }); return; }
    } catch (shareError) { if (shareError?.name === "AbortError") return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(cleanMessage)}`, "_blank", "noopener,noreferrer");
  }

  const fileName = `${(restaurantName || "restaurant").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase()}-menu-qr.png`;

  return <>
    <div className="mt-5 rounded-2xl border border-[#eee5d7] bg-[#fffaf3] p-4">
      <p className="text-xs font-bold uppercase tracking-[.15em] text-[#e9582a]">Share menu</p>
      <p className="mt-1 text-sm text-[#73746a]">Share your menu link or let customers scan the QR code.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <button type="button" onClick={copyMenuLink} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e5dfd4] bg-white px-3 py-2.5 text-sm font-bold text-[#202219] transition hover:border-[#e9582a] hover:text-[#e9582a]"><span>{copied ? <Check size={16} /> : <Copy size={16} />}</span>{copied ? "Copied" : "Copy link"}</button>
        <button type="button" onClick={shareOnWhatsApp} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25d366] px-3 py-2.5 text-sm font-bold text-white transition hover:bg-[#1da851]"><MessageCircle size={16} />WhatsApp</button>
        <button type="button" onClick={createMenuQr} disabled={creatingQr} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#202219] px-3 py-2.5 text-sm font-bold text-white transition hover:bg-[#34372b] disabled:opacity-60"><QrCode size={16} />{creatingQr ? "Creating..." : "QR code"}</button>
      </div>
    </div>
    {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    {qrPreview && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#202219]/70 p-4">
      <section role="dialog" aria-modal="true" aria-label="Menu QR preview" className="w-full max-w-lg overflow-hidden rounded-3xl bg-[#fffaf3] shadow-2xl">
        <div className="flex items-start justify-between gap-4 bg-[#202219] p-6 text-white sm:p-8">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#ffad8f]">Scan to explore</p><h2 className="mt-2 text-2xl font-black">{restaurantName || "Restaurant"}</h2><p className="mt-1 text-sm text-white/60">Your menu, ready to share</p></div>
          <button type="button" onClick={() => setQrPreview(null)} aria-label="Close QR preview" className="rounded-xl p-2 text-white/70 hover:bg-white/10"><X size={20} /></button>
        </div>
        <div className="p-6 sm:p-8">
          <div className="mx-auto w-fit rounded-3xl bg-white p-3 shadow-[0_12px_35px_rgba(32,34,25,.12)]"><img src={qrPreview.dataUrl} alt={`Menu QR code for ${restaurantName || "restaurant"}`} className="h-64 w-64 sm:h-72 sm:w-72" /></div>
          <p className="mt-4 text-center text-xs font-semibold text-[#e9582a]">Developed by Tablyaxentralabs.in</p>
          <p className="mt-3 break-all rounded-xl bg-[#f6f2ea] p-3 text-xs text-[#73746a]">{qrPreview.link}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <a href={qrPreview.dataUrl} download={fileName} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e9582a] px-4 py-3 text-sm font-bold text-white hover:bg-[#cf4821]"><Download size={16} />Download QR</a>
            <button type="button" onClick={shareOnWhatsApp} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25d366] px-4 py-3 text-sm font-bold text-white hover:bg-[#1da851]"><MessageCircle size={16} />Share on WhatsApp</button>
          </div>
        </div>
      </section>
    </div>}
  </>;
}

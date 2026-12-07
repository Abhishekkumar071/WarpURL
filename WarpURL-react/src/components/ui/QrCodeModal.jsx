import { useState, useEffect } from "react";
import { X, Download, Copy, Check, QrCode } from "lucide-react";
import toast from "react-hot-toast";
import { urlAPI, extractShortSlug, resolveFullShortUrl } from "../../api/client";
import Button from "./Button";
import WarpSpinner from "./WarpSpinner";
import TiltCard3D from "./TiltCard3D";

const SIZES = [200, 300, 512];

export default function QrCodeModal({ url, onClose }) {
  const [size, setSize] = useState(300);
  const [svgDataUrl, setSvgDataUrl] = useState(null);
  const [svgRaw, setSvgRaw] = useState("");
  const [loading, setLoading] = useState(true);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [copied, setCopied] = useState(false);

  const shortCode = extractShortSlug(url?.shortUrl);
  const fullShortUrl = resolveFullShortUrl(url?.shortUrl);

  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    let objectUrl = null;

    if (!shortCode) return;
    setLoading(true);

    urlAPI
      .getQrCode(shortCode, "svg", size)
      .then(({ data }) => {
        if (!active) return;
        setSvgRaw(data);
        const blob = new Blob([data], { type: "image/svg+xml" });
        objectUrl = URL.createObjectURL(blob);
        setSvgDataUrl(objectUrl);
      })
      .catch((err) => {
        if (!err?.isRateLimited) toast.error("Failed to generate QR code");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [shortCode, size]);

  const downloadBlob = (blob, filename) => {
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(href);
  };

  const handleDownloadSvg = () => {
    if (!svgRaw) return;
    downloadBlob(new Blob([svgRaw], { type: "image/svg+xml" }), `${shortCode}-qr.svg`);
    toast.success("SVG QR downloaded!");
  };

  const handleDownloadPng = async () => {
    setDownloadingPng(true);
    try {
      const { data } = await urlAPI.getQrCode(shortCode, "png", size);
      downloadBlob(data, `${shortCode}-qr.png`);
      toast.success("PNG QR downloaded!");
    } catch (err) {
      if (!err?.isRateLimited) toast.error("Failed to export PNG QR");
    } finally {
      setDownloadingPng(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullShortUrl);
      setCopied(true);
      toast.success("Short link copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(15,23,42,0.55)", backdropFilter: "blur(10px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl overflow-hidden border animate-scale-in"
        style={{
          background: "rgba(255,255,255,0.97)",
          backdropFilter: "blur(28px)",
          borderColor: "rgba(37,99,235,0.2)",
          boxShadow: "0 32px 80px rgba(15,23,42,0.2)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <img
              src="/images/3d/qr-custom-slug-3d.svg"
              alt="QR Studio"
              className="w-11 h-11 rounded-xl border border-blue-100 bg-blue-50/50 p-1 object-contain"
            />
            <div>
              <h2 className="font-display font-bold text-xl text-slate-900 flex items-center gap-1.5">
                <QrCode size={16} className="text-warp-600" /> QR Code Studio
              </h2>
              <p className="text-xs text-warp-500 font-mono-custom truncate max-w-[230px]">
                /{shortCode}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
          >
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col items-center gap-5">
          <TiltCard3D
            intensity={8}
            className="w-56 h-56 rounded-2xl border border-slate-200 bg-white p-3 flex items-center justify-center shadow-glass"
          >
            {loading ? (
              <WarpSpinner size={44} />
            ) : svgDataUrl ? (
              <img
                src={svgDataUrl}
                alt={`QR Code for ${shortCode}`}
                className="w-full h-full object-contain rounded-lg"
              />
            ) : (
              <span className="text-xs text-slate-400">Preview unavailable</span>
            )}
          </TiltCard3D>

          {/* Copy Target Link Pill */}
          <button
            type="button"
            onClick={handleCopy}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-blue-50/70 hover:border-warp-300 transition-all text-left group"
          >
            <span className="text-xs font-mono-custom text-slate-600 truncate">{fullShortUrl}</span>
            <span className="shrink-0 text-warp-600 flex items-center gap-1 text-xs font-semibold">
              {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
              {copied ? "Copied" : "Copy"}
            </span>
          </button>

          {/* Size Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-display uppercase tracking-wider text-slate-400 mr-1">
              Export Size:
            </span>
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                  size === s
                    ? "text-white border-transparent shadow-sm"
                    : "bg-white text-slate-500 border-slate-200 hover:border-warp-300 hover:text-warp-600"
                }`}
                style={size === s ? { background: "linear-gradient(135deg,#2563eb,#0ea5e9)" } : undefined}
              >
                {s}px
              </button>
            ))}
          </div>

          {/* Export Actions */}
          <div className="grid grid-cols-2 gap-3 w-full">
            <Button variant="secondary" onClick={handleDownloadSvg} disabled={!svgRaw || loading}>
              <Download size={14} /> Save SVG
            </Button>
            <Button onClick={handleDownloadPng} loading={downloadingPng} disabled={loading}>
              <Download size={14} /> Save PNG
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

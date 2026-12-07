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
  const [cardTheme, setCardTheme] = useState("paper"); // "paper" | "charcoal"
  const [svgDataUrl, setSvgDataUrl] = useState(null);
  const [svgRaw, setSvgRaw] = useState("");
  const [loading, setLoading] = useState(true);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [copied, setCopied] = useState(false);

  const shortCode = extractShortSlug(url?.shortUrl);
  const fullShortUrl = resolveFullShortUrl(url?.shortUrl);

  useEffect(() => {
    const h = (e) => {
      if (e.key === "Escape") onClose();
    };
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
        if (!err?.isRateLimited) toast.error("Could not generate QR code");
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
    toast.success("Saved SVG QR code.");
  };

  const handleDownloadPng = async () => {
    setDownloadingPng(true);
    try {
      const { data } = await urlAPI.getQrCode(shortCode, "png", size);
      downloadBlob(data, `${shortCode}-qr.png`);
      toast.success("Saved PNG QR code.");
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
      toast.success("Short link copied.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed");
    }
  };

  const isDarkCard = cardTheme === "charcoal";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(28, 25, 23, 0.45)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[22px] bg-white border border-paper-200 shadow-studio-modal overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-paper-200">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-terracotta-50 border border-terracotta-200 flex items-center justify-center shrink-0">
              <QrCode size={17} className="text-terracotta-600" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-ink-900">QR share card</h2>
              <p className="text-xs font-mono-custom text-terracotta-600 truncate">/{shortCode}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-ink-400 hover:bg-paper-100 hover:text-ink-900 transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col items-center gap-5">
          {/* Interactive Share Card Frame Theme Toggle */}
          <div className="flex items-center justify-between w-full text-xs">
            <span className="font-medium text-ink-500">Preview surface</span>
            <div className="inline-flex p-0.5 rounded-lg bg-paper-100 border border-paper-200">
              <button
                type="button"
                onClick={() => setCardTheme("paper")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  cardTheme === "paper" ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-900"
                }`}
              >
                Warm linen
              </button>
              <button
                type="button"
                onClick={() => setCardTheme("charcoal")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  cardTheme === "charcoal" ? "bg-ink-900 text-white shadow-sm" : "text-ink-500 hover:text-ink-900"
                }`}
              >
                Charcoal
              </button>
            </div>
          </div>

          {/* Printable Share Card Visual */}
          <TiltCard3D
            intensity={5}
            glowColor={isDarkCard ? "rgba(217, 93, 57, 0.18)" : "rgba(217, 93, 57, 0.10)"}
            className={`w-full rounded-2xl border p-5 flex flex-col items-center gap-3.5 transition-colors duration-200 ${
              isDarkCard
                ? "bg-ink-900 border-ink-700 text-white"
                : "bg-paper-50 border-paper-300 text-ink-900"
            }`}
          >
            <div className="w-48 h-48 rounded-xl bg-white p-2.5 flex items-center justify-center border border-paper-200 shadow-sm">
              {loading ? (
                <WarpSpinner size={30} />
              ) : svgDataUrl ? (
                <img
                  src={svgDataUrl}
                  alt={`QR Code for ${shortCode}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-xs text-ink-400">Preview unavailable</span>
              )}
            </div>

            <div className="text-center max-w-full px-2">
              {url?.title && (
                <p
                  className={`text-sm font-semibold truncate ${
                    isDarkCard ? "text-white" : "text-ink-900"
                  }`}
                >
                  {url.title}
                </p>
              )}
              <p
                className={`text-xs font-mono-custom truncate mt-0.5 ${
                  isDarkCard ? "text-[#F5C6B7]" : "text-terracotta-600"
                }`}
              >
                {fullShortUrl.replace(/^https?:\/\//, "")}
              </p>
            </div>
          </TiltCard3D>

          {/* Copy Target Link Pill */}
          <button
            type="button"
            onClick={handleCopy}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-paper-300 bg-paper-50/80 hover:bg-paper-100 transition-colors text-left"
          >
            <span className="text-xs font-mono-custom text-ink-600 truncate">{fullShortUrl}</span>
            <span
              className={`shrink-0 flex items-center gap-1 text-xs font-semibold ${
                copied ? "text-sage-600" : "text-terracotta-600"
              }`}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? "Copied" : "Copy"}
            </span>
          </button>

          {/* Export Resolution Selector */}
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-medium text-ink-500">Export resolution</span>
            <div className="flex items-center gap-1.5">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono-custom font-medium border transition-colors ${
                    size === s
                      ? "bg-terracotta-500 text-white border-terracotta-500"
                      : "bg-white text-ink-600 border-paper-300 hover:bg-paper-100"
                  }`}
                >
                  {s}px
                </button>
              ))}
            </div>
          </div>

          {/* Export Buttons */}
          <div className="grid grid-cols-2 gap-3 w-full">
            <Button variant="secondary" onClick={handleDownloadSvg} disabled={!svgRaw || loading}>
              <Download size={14} /> Download SVG
            </Button>
            <Button onClick={handleDownloadPng} loading={downloadingPng} disabled={loading}>
              <Download size={14} /> Download PNG
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

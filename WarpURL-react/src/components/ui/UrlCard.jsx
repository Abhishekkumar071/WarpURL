import { useState } from "react";
import {
  Copy, Check, BarChart2, ExternalLink, QrCode,
  Pencil, Trash2, PauseCircle, PlayCircle, Clock
} from "lucide-react";
import toast from "react-hot-toast";
import { format } from "date-fns";
import { resolveFullShortUrl, extractShortSlug } from "../../api/client";

export default function UrlCard({
  url,
  index,
  onAnalytics,
  onQr,
  onEdit,
  onToggleActive,
  onDelete,
}) {
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toggling, setToggling] = useState(false);

  const shortSlug = extractShortSlug(url.shortUrl);
  const fullShortUrl = resolveFullShortUrl(url.shortUrl);
  const isActive = url.active !== false;
  const isExpired = Boolean(url.expired);

  const handleCopy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(fullShortUrl);
      setCopied(true);
      toast.success("Short link copied!", { icon: "📋", duration: 1600 });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed");
    }
  };

  const handleToggle = async (e) => {
    e.stopPropagation();
    if (!onToggleActive || toggling) return;
    setToggling(true);
    try {
      await onToggleActive(url);
    } finally {
      setToggling(false);
    }
  };

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3500);
      return;
    }
    onDelete?.(url);
  };

  const truncate = (str, n = 58) =>
    str?.length > n ? str.slice(0, n) + "…" : str;

  const date = url.createdDate
    ? format(new Date(url.createdDate), "MMM d, yyyy")
    : "—";

  const expiryText = url.expiresAt
    ? format(new Date(url.expiresAt), "MMM d, yyyy HH:mm")
    : null;

  return (
    <div
      onClick={() => onAnalytics(url)}
      className={`glass-card glass-interactive p-4 flex flex-col sm:flex-row sm:items-center gap-4 cursor-pointer group ${
        !isActive || isExpired ? "opacity-80" : ""
      }`}
      style={{
        animationDelay: `${index * 0.045}s`,
        animationFillMode: "both",
        animation: "fade-up 0.45s cubic-bezier(0.4,0,0.2,1) both",
      }}
    >
      {/* Left accent bar — appears on hover */}
      <div
        className={`absolute left-0 top-2 bottom-2 w-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${
          isExpired
            ? "bg-red-400"
            : !isActive
            ? "bg-amber-400"
            : "bg-gradient-to-b from-warp-600 to-warp-neon"
        }`}
      />

      {/* Favicon + Info */}
      <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden transition-transform duration-200 group-hover:scale-105">
          <img
            src={`https://www.google.com/s2/favicons?domain=${url.originalUrl}&sz=32`}
            alt=""
            className="w-5 h-5 object-contain"
            onError={(e) => { e.target.style.display = "none"; }}
          />
        </div>

        <div className="flex-1 min-w-0">
          {/* Title + Status Pills */}
          <div className="flex items-center gap-2 flex-wrap mb-0.5">
            {url.title && (
              <span className="text-sm font-semibold text-slate-800 truncate max-w-[240px]">
                {url.title}
              </span>
            )}
            {isExpired ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-50 text-red-600 border border-red-200">
                Expired
              </span>
            ) : !isActive ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                Paused
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                Active
              </span>
            )}
          </div>

          {/* Full Short URL */}
          <div className="flex items-center gap-1.5">
            <a
              href={fullShortUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-mono-custom text-sm font-bold text-warp-600 hover:text-warp-700 hover:underline flex items-center gap-1 truncate"
              title={`Open ${fullShortUrl}`}
            >
              /{shortSlug}
              <ExternalLink size={11} className="opacity-65 shrink-0" />
            </a>
          </div>

          <p className="text-xs text-slate-400 truncate mt-0.5" title={url.originalUrl}>
            {truncate(url.originalUrl)}
          </p>

          <div className="flex items-center gap-3 flex-wrap mt-1">
            <span className="text-[10px] text-slate-400 font-mono-custom">📅 {date}</span>
            <span className="text-[10px] text-slate-400 font-mono-custom">👤 {url.username}</span>
            {expiryText && (
              <span className="text-[10px] text-slate-400 font-mono-custom flex items-center gap-1">
                <Clock size={10} /> {isExpired ? "Expired" : "Expires"} {expiryText}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right side: Clicks + Bitly Action Bar */}
      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
        <div
          className="flex flex-col items-center px-3 py-1.5 rounded-xl border transition-transform duration-200 group-hover:scale-105"
          style={{
            background: "rgba(239,246,255,0.85)",
            borderColor: "rgba(191,219,254,0.8)",
            minWidth: 58,
          }}
        >
          <span className="font-display font-bold text-xl text-warp-600 leading-none">
            {url.clickCount ?? 0}
          </span>
          <span className="font-display text-[9px] uppercase tracking-wider text-warp-400 mt-0.5">
            clicks
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            title="Copy full short URL"
            className={`w-9 h-9 flex items-center justify-center rounded-xl border transition-all duration-150 hover:-translate-y-0.5 ${
              copied
                ? "bg-emerald-50 border-emerald-300 text-emerald-600"
                : "bg-white border-slate-200 text-slate-500 hover:border-warp-300 hover:text-warp-600 hover:shadow-glow"
            }`}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onQr?.(url); }}
            title="QR Code Studio"
            className="w-9 h-9 flex items-center justify-center rounded-xl border bg-white border-slate-200 text-slate-500 hover:border-warp-300 hover:text-warp-600 hover:shadow-glow hover:-translate-y-0.5 transition-all duration-150"
          >
            <QrCode size={14} />
          </button>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onAnalytics(url); }}
            title="View detailed analytics"
            className="w-9 h-9 flex items-center justify-center rounded-xl border bg-white border-slate-200 text-slate-500 hover:border-warp-300 hover:text-warp-600 hover:shadow-glow hover:-translate-y-0.5 transition-all duration-150"
          >
            <BarChart2 size={14} />
          </button>

          <button
            type="button"
            onClick={handleToggle}
            disabled={toggling}
            title={isActive ? "Pause link" : "Resume link"}
            className={`w-9 h-9 flex items-center justify-center rounded-xl border bg-white border-slate-200 transition-all duration-150 hover:-translate-y-0.5 ${
              isActive
                ? "text-slate-500 hover:border-amber-300 hover:text-amber-600"
                : "text-amber-600 border-amber-300 bg-amber-50 hover:border-emerald-300 hover:text-emerald-600"
            }`}
          >
            {isActive ? <PauseCircle size={14} /> : <PlayCircle size={14} />}
          </button>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onEdit?.(url); }}
            title="Edit link"
            className="w-9 h-9 flex items-center justify-center rounded-xl border bg-white border-slate-200 text-slate-500 hover:border-warp-300 hover:text-warp-600 hover:-translate-y-0.5 transition-all duration-150"
          >
            <Pencil size={14} />
          </button>

          <button
            type="button"
            onClick={handleDeleteClick}
            title={confirmDelete ? "Click again to confirm delete" : "Delete link"}
            className={`h-9 flex items-center justify-center rounded-xl border transition-all duration-150 hover:-translate-y-0.5 ${
              confirmDelete
                ? "px-2.5 bg-red-600 border-red-600 text-white text-[11px] font-semibold"
                : "w-9 bg-white border-slate-200 text-slate-400 hover:border-red-300 hover:text-red-500"
            }`}
          >
            {confirmDelete ? "Sure?" : <Trash2 size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
}

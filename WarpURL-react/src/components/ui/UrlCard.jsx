import { useState } from "react";
import {
  Copy, Check, BarChart2, ExternalLink, QrCode,
  Pencil, Trash2, PauseCircle, PlayCircle, Clock, Calendar,
} from "lucide-react";
import toast from "react-hot-toast";
import { format } from "date-fns";
import { resolveFullShortUrl, extractShortSlug } from "../../api/client";

export default function UrlCard({
  url,
  index,
  viewMode = "cards",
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
      toast.success("Link copied.");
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

  const date = url.createdDate
    ? format(new Date(url.createdDate), "MMM d, yyyy")
    : "—";

  const expiryText = url.expiresAt
    ? format(new Date(url.expiresAt), "MMM d, HH:mm")
    : null;

  let displayHost = url.originalUrl;
  try {
    displayHost = new URL(url.originalUrl).hostname.replace(/^www\./, "");
  } catch {
    // Keep raw destination string if URL constructor throws
  }

  const statusPill = isExpired ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-[#B91C1C] border border-red-200 shrink-0">
      Expired
    </span>
  ) : !isActive ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-[#B45309] border border-amber-200 shrink-0">
      Paused
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-sage-50 text-sage-600 border border-[#C6DFD1] shrink-0">
      <span className="w-1.5 h-1.5 rounded-full bg-sage-600" />
      Live
    </span>
  );

  // ── Bordered Interactive Card View (Default) ──────────────────────────
  if (viewMode === "cards") {
    return (
      <div
        onClick={() => onAnalytics(url)}
        className={`relative rounded-2xl bg-white border-[1.5px] border-paper-300/90 hover:border-terracotta-400 p-4 flex flex-col justify-between gap-3.5 cursor-pointer group transition-all duration-200 hover:-translate-y-0.5 shadow-studio hover:shadow-studio-hover ${
          !isActive || isExpired ? "opacity-85 bg-paper-50/75" : ""
        }`}
        style={{
          animationDelay: `${Math.min(index, 8) * 0.035}s`,
          animation: "fade-up 0.35s cubic-bezier(0.22,1,0.36,1) both",
        }}
      >
        {/* Top Accent Line Reveal */}
        <div
          className={`absolute top-0 inset-x-4 h-[3px] rounded-b-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${
            isExpired
              ? "bg-[#B91C1C]"
              : !isActive
              ? "bg-[#B45309]"
              : "bg-terracotta-500"
          }`}
        />

        {/* Card Header: Favicon + Title + Status + Visits Pill */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-paper-200">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-paper-50 border border-paper-300/90 group-hover:border-terracotta-300 flex items-center justify-center shrink-0 overflow-hidden transition-all duration-200 group-hover:scale-105">
              <img
                src={`https://www.google.com/s2/favicons?domain=${url.originalUrl}&sz=32`}
                alt=""
                className="w-4 h-4 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[14.5px] font-bold text-ink-900 truncate max-w-[230px]">
                  {url.title || displayHost}
                </h3>
                {statusPill}
              </div>
              <div className="flex items-center gap-2.5 text-[11px] text-ink-400 mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <Calendar size={11} /> {date}
                </span>
                {expiryText && (
                  <span className="inline-flex items-center gap-1 text-[#B45309]">
                    <Clock size={11} /> {isExpired ? "Expired" : "Expires"} {expiryText}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div
            className="px-2.5 py-1 rounded-xl bg-paper-50 border border-paper-300 group-hover:border-terracotta-300 group-hover:bg-terracotta-50/60 flex items-baseline gap-1 shrink-0 transition-colors"
            title="Total recorded visits"
          >
            <span className="font-mono-custom font-semibold text-sm text-ink-900">
              {(url.clickCount ?? 0).toLocaleString()}
            </span>
            <span className="text-[11px] text-ink-500">
              {url.clickCount === 1 ? "visit" : "visits"}
            </span>
          </div>
        </div>

        {/* Inner Bordered URL Well */}
        <div className="rounded-xl border border-paper-200 bg-paper-50/80 group-hover:bg-white group-hover:border-terracotta-200 px-3.5 py-2.5 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <a
              href={fullShortUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-mono-custom text-[13.5px] font-semibold text-terracotta-600 hover:text-terracotta-700 hover:underline inline-flex items-center gap-1.5 truncate"
              title={`Open ${fullShortUrl}`}
            >
              /{shortSlug}
              <ExternalLink size={12} className="shrink-0 opacity-75" />
            </a>

            <button
              type="button"
              onClick={handleCopy}
              title="Copy short URL"
              className={`h-7 px-2.5 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium shrink-0 transition-all duration-150 ${
                copied
                  ? "bg-sage-50 border-[#B7D7C4] text-sage-700"
                  : "bg-white border-paper-300 text-ink-700 hover:border-terracotta-400 hover:text-terracotta-700"
              }`}
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>

          <p className="text-xs text-ink-500 truncate mt-1.5" title={url.originalUrl}>
            {url.originalUrl}
          </p>
        </div>

        {/* Bottom Bordered Interactive Controls */}
        <div className="flex items-center justify-between gap-1.5 flex-wrap pt-0.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQr?.(url);
              }}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-xl border border-paper-300 bg-white text-xs font-medium text-ink-700 hover:border-terracotta-400 hover:bg-terracotta-50/50 hover:text-terracotta-700 hover:-translate-y-0.5 transition-all duration-150"
            >
              <QrCode size={13} /> QR
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAnalytics(url);
              }}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-xl border border-paper-300 bg-white text-xs font-medium text-ink-700 hover:border-terracotta-400 hover:bg-terracotta-50/50 hover:text-terracotta-700 hover:-translate-y-0.5 transition-all duration-150"
            >
              <BarChart2 size={13} /> Insights
            </button>

            <button
              type="button"
              onClick={handleToggle}
              disabled={toggling}
              className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded-xl border text-xs font-medium hover:-translate-y-0.5 transition-all duration-150 ${
                isActive
                  ? "border-paper-300 bg-white text-ink-700 hover:border-amber-300 hover:bg-amber-50 hover:text-[#B45309]"
                  : "border-amber-300 bg-amber-50 text-[#B45309] hover:border-[#B7D7C4] hover:bg-sage-50 hover:text-sage-700"
              }`}
            >
              {isActive ? <PauseCircle size={13} /> : <PlayCircle size={13} />}
              {isActive ? "Pause" : "Resume"}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit?.(url);
              }}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-xl border border-paper-300 bg-white text-xs font-medium text-ink-700 hover:border-terracotta-400 hover:bg-terracotta-50/50 hover:text-terracotta-700 hover:-translate-y-0.5 transition-all duration-150"
            >
              <Pencil size={13} /> Edit
            </button>
          </div>

          <button
            type="button"
            onClick={handleDeleteClick}
            title={confirmDelete ? "Click again to confirm deletion" : "Delete link"}
            className={`h-8 inline-flex items-center justify-center gap-1 rounded-xl border text-xs font-medium hover:-translate-y-0.5 transition-all duration-150 ${
              confirmDelete
                ? "px-3 bg-[#B91C1C] border-[#B91C1C] text-white"
                : "px-2.5 bg-white border-paper-300 text-ink-500 hover:border-red-300 hover:bg-red-50 hover:text-[#B91C1C]"
            }`}
          >
            <Trash2 size={13} />
            {confirmDelete && <span>Confirm</span>}
          </button>
        </div>
      </div>
    );
  }

  // ── Bordered Compact Row View ─────────────────────────────────────────
  return (
    <div
      onClick={() => onAnalytics(url)}
      className={`glass-card glass-interactive border-[1.5px] border-paper-300/90 hover:border-terracotta-400 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 cursor-pointer group ${
        !isActive || isExpired ? "opacity-80 bg-paper-50/70" : ""
      }`}
      style={{
        animationDelay: `${Math.min(index, 8) * 0.035}s`,
        animation: "fade-up 0.35s cubic-bezier(0.22,1,0.36,1) both",
      }}
    >
      <div
        className={`absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${
          isExpired
            ? "bg-[#B91C1C]"
            : !isActive
            ? "bg-[#B45309]"
            : "bg-terracotta-500"
        }`}
      />

      <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-paper-50 border border-paper-300 flex items-center justify-center shrink-0 overflow-hidden transition-transform duration-200 group-hover:scale-105">
          <img
            src={`https://www.google.com/s2/favicons?domain=${url.originalUrl}&sz=32`}
            alt=""
            className="w-4 h-4 object-contain"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[14px] font-semibold text-ink-900 truncate max-w-[260px]">
              {url.title || displayHost}
            </span>
            {statusPill}
          </div>

          <div className="flex items-center gap-2 flex-wrap mt-0.5">
            <a
              href={fullShortUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-mono-custom text-[13px] font-medium text-terracotta-600 hover:text-terracotta-700 hover:underline inline-flex items-center gap-1 shrink-0"
              title={`Open ${fullShortUrl}`}
            >
              /{shortSlug}
              <ExternalLink size={11} className="opacity-70" />
            </a>
            <span className="text-ink-400 text-xs">·</span>
            <span className="text-xs text-ink-500 truncate max-w-[280px] sm:max-w-[360px]" title={url.originalUrl}>
              {url.originalUrl}
            </span>
          </div>

          <div className="flex items-center gap-3 flex-wrap mt-1 text-[11px] text-ink-400">
            <span className="inline-flex items-center gap-1">
              <Calendar size={11} /> {date}
            </span>
            {expiryText && (
              <span className="inline-flex items-center gap-1 text-[#B45309]">
                <Clock size={11} /> {isExpired ? "Expired" : "Expires"} {expiryText}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-paper-200/70">
        <div className="px-2.5 py-1 rounded-lg bg-paper-50 border border-paper-300 flex items-baseline gap-1.5">
          <span className="font-mono-custom font-semibold text-[13px] text-ink-900">
            {(url.clickCount ?? 0).toLocaleString()}
          </span>
          <span className="text-[11px] text-ink-500">
            {url.clickCount === 1 ? "visit" : "visits"}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          title="Copy short link"
          className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded-xl border text-xs font-medium transition-all duration-150 ${
            copied
              ? "bg-sage-50 border-[#B7D7C4] text-sage-700"
              : "bg-white border-paper-300 text-ink-700 hover:border-terracotta-400 hover:bg-paper-100"
          }`}
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onQr?.(url); }}
            title="QR studio card"
            className="w-8 h-8 flex items-center justify-center rounded-xl border border-paper-300 bg-white text-ink-600 hover:border-terracotta-400 hover:text-terracotta-700 hover:bg-terracotta-50/40 transition-colors"
          >
            <QrCode size={14} />
          </button>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onAnalytics(url); }}
            title="View link insights"
            className="w-8 h-8 flex items-center justify-center rounded-xl border border-paper-300 bg-white text-ink-600 hover:border-terracotta-400 hover:text-terracotta-700 hover:bg-terracotta-50/40 transition-colors"
          >
            <BarChart2 size={14} />
          </button>

          <button
            type="button"
            onClick={handleToggle}
            disabled={toggling}
            title={isActive ? "Pause link" : "Resume link"}
            className={`w-8 h-8 flex items-center justify-center rounded-xl border transition-colors ${
              isActive
                ? "border-paper-300 bg-white text-ink-600 hover:border-amber-300 hover:text-[#B45309] hover:bg-amber-50"
                : "border-amber-300 bg-amber-50 text-[#B45309] hover:border-[#B7D7C4] hover:text-sage-700 hover:bg-sage-50"
            }`}
          >
            {isActive ? <PauseCircle size={14} /> : <PlayCircle size={14} />}
          </button>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onEdit?.(url); }}
            title="Edit link details"
            className="w-8 h-8 flex items-center justify-center rounded-xl border border-paper-300 bg-white text-ink-600 hover:border-terracotta-400 hover:text-terracotta-700 hover:bg-terracotta-50/40 transition-colors"
          >
            <Pencil size={14} />
          </button>

          <button
            type="button"
            onClick={handleDeleteClick}
            title={confirmDelete ? "Click again to confirm deletion" : "Delete link"}
            className={`h-8 flex items-center justify-center rounded-xl border transition-all duration-150 ${
              confirmDelete
                ? "px-2.5 bg-[#B91C1C] border-[#B91C1C] text-white text-xs font-medium"
                : "w-8 border-paper-300 bg-white text-ink-500 hover:border-red-300 hover:text-[#B91C1C] hover:bg-red-50"
            }`}
          >
            {confirmDelete ? "Confirm" : <Trash2 size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
}

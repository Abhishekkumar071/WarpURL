import { useState, useEffect, useCallback } from "react";
import {
  Link2, Search, ArrowUpDown, RotateCcw, Zap, ChevronLeft, ChevronRight,
  SlidersHorizontal, Type, CalendarClock, BarChart3, Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";
import { urlAPI, resolveFullShortUrl, extractShortSlug } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";
import UrlCard from "../../components/ui/UrlCard";
import AnalyticsModal from "../../components/ui/AnalyticsModal";
import QrCodeModal from "../../components/ui/QrCodeModal";
import EditLinkModal from "../../components/ui/EditLinkModal";
import OverviewAnalyticsPanel from "../../components/ui/OverviewAnalyticsPanel";
import TiltCard3D from "../../components/ui/TiltCard3D";
import Button from "../../components/ui/Button";

export default function DashboardPage() {
  const { user } = useAuth();
  const [activeView, setActiveView] = useState("links");

  // Shorten form states
  const [longUrl, setLongUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [title, setTitle] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [shortenLoading, setShortenLoading] = useState(false);

  // Links list & modals
  const [urls, setUrls] = useState([]);
  const [urlsLoading, setUrlsLoading] = useState(true);
  const [analyticsUrl, setAnalyticsUrl] = useState(null);
  const [qrUrl, setQrUrl] = useState(null);
  const [editUrl, setEditUrl] = useState(null);

  // Filter / Sort / Pagination
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [pageMeta, setPageMeta] = useState({
    totalElements: 0,
    totalPages: 0,
    first: true,
    last: true,
    totalUserLinks: 0,
    totalUserClicks: 0,
  });

  /* Debounce search input (350ms) to protect rate limits & DB */
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  /* Fetch Paginated URLs */
  const fetchUrls = useCallback(async () => {
    setUrlsLoading(true);
    try {
      const { data } = await urlAPI.getMyUrls({
        page,
        size,
        search: debouncedSearch,
        sort,
      });
      if (Array.isArray(data)) {
        setUrls(data);
        setPageMeta({
          totalElements: data.length,
          totalPages: data.length ? 1 : 0,
          first: true,
          last: true,
          totalUserLinks: data.length,
          totalUserClicks: data.reduce((s, u) => s + (u.clickCount || 0), 0),
        });
      } else {
        setUrls(data?.content || []);
        setPageMeta({
          totalElements: data?.totalElements ?? 0,
          totalPages: data?.totalPages ?? 0,
          first: data?.first ?? true,
          last: data?.last ?? true,
          totalUserLinks: data?.totalUserLinks ?? 0,
          totalUserClicks: data?.totalUserClicks ?? 0,
        });
      }
    } catch (err) {
      if (!err?.isRateLimited) {
        toast.error("Failed to load your links");
      }
    } finally {
      setUrlsLoading(false);
    }
  }, [page, size, debouncedSearch, sort]);

  useEffect(() => {
    fetchUrls();
  }, [fetchUrls]);

  /* Shorten */
  const handleShorten = async (e) => {
    e.preventDefault();
    const trimmed = longUrl.trim();
    if (!trimmed) {
      toast.error("Please paste a URL first");
      return;
    }
    if (!/^https?:\/\/.+/.test(trimmed)) {
      toast.error("URL must start with http:// or https://");
      return;
    }

    const trimmedAlias = customAlias.trim();
    if (trimmedAlias && !/^[a-zA-Z0-9_-]{3,30}$/.test(trimmedAlias)) {
      toast.error("Custom alias must be 3-30 letters, numbers, hyphens, or underscores");
      return;
    }

    setShortenLoading(true);
    try {
      const payload = {
        originalUrl: trimmed,
        customAlias: trimmedAlias || undefined,
        title: title.trim() || undefined,
        expiresAt: expiresAt ? `${expiresAt}:00` : undefined,
      };
      const { data } = await urlAPI.shorten(payload);

      if (page === 0 && sort === "newest" && !debouncedSearch) {
        setUrls((prev) => [data, ...prev].slice(0, size));
        setPageMeta((prev) => {
          const nextElements = prev.totalElements + 1;
          return {
            ...prev,
            totalElements: nextElements,
            totalUserLinks: prev.totalUserLinks + 1,
            totalPages: Math.max(1, Math.ceil(nextElements / size)),
            last: nextElements <= size,
          };
        });
      } else {
        setPage(0);
        setSearch("");
        setDebouncedSearch("");
        setSort("newest");
      }

      setLongUrl("");
      setCustomAlias("");
      setTitle("");
      setExpiresAt("");
      toast.success("URL warped! ⚡", { duration: 3000 });

      const fullUrl = resolveFullShortUrl(data.shortUrl);
      if (navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(fullUrl);
          toast.success("Short URL copied to clipboard", { icon: "📋", duration: 2000 });
        } catch {
          // Clipboard permission may be restricted in headless contexts
        }
      }
    } catch (err) {
      if (!err?.isRateLimited) {
        toast.error(err.response?.data?.message || "Failed to shorten URL");
      }
    } finally {
      setShortenLoading(false);
    }
  };

  /* Pause / Resume link */
  const handleToggleActive = async (url) => {
    const slug = extractShortSlug(url.shortUrl);
    const nextActive = !(url.active !== false);
    try {
      const { data } = await urlAPI.update(slug, { active: nextActive });
      setUrls((prev) => prev.map((item) => (item.shortUrl === url.shortUrl ? data : item)));
      toast.success(nextActive ? "Link resumed & active!" : "Link paused", { duration: 2000 });
    } catch (err) {
      if (!err?.isRateLimited) {
        toast.error(err.response?.data?.message || "Failed to update link status");
      }
    }
  };

  /* Delete link */
  const handleDelete = async (url) => {
    const slug = extractShortSlug(url.shortUrl);
    try {
      await urlAPI.remove(slug);
      toast.success("Link deleted", { icon: "🗑️", duration: 2000 });

      if (urls.length === 1 && page > 0) {
        setPage((p) => p - 1);
      } else {
        fetchUrls();
      }
    } catch (err) {
      if (!err?.isRateLimited) {
        toast.error(err.response?.data?.message || "Failed to delete link");
      }
    }
  };

  /* Apply updated link from EditLinkModal */
  const handleUpdated = (updatedUrl) => {
    setUrls((prev) =>
      prev.map((item) =>
        item.id === updatedUrl.id || item.shortUrl === updatedUrl.shortUrl ? updatedUrl : item
      )
    );
  };

  const applySampleUrl = () => {
    setLongUrl("https://spring.io/projects/spring-boot");
    setTitle("Spring Boot Official");
    setShowAdvanced(true);
  };

  /* Build smart page number range for pagination UI */
  const getPageNumbers = () => {
    const total = pageMeta.totalPages;
    if (total <= 5) return Array.from({ length: total }, (_, i) => i);
    const pages = new Set([0, total - 1, page - 1, page, page + 1]);
    return [...pages].filter((p) => p >= 0 && p < total).sort((a, b) => a - b);
  };

  const startIdx = pageMeta.totalElements === 0 ? 0 : page * size + 1;
  const endIdx = Math.min((page + 1) * size, pageMeta.totalElements);

  return (
    <div className="min-h-screen flex flex-col">
      <Header activeView={activeView} onViewChange={setActiveView} />

      <main className="flex-1 max-w-6xl mx-auto w-full px-6 pb-16">
        {activeView === "overview" ? (
          <div className="pt-8">
            <OverviewAnalyticsPanel
              onSelectLink={(link) => setAnalyticsUrl(link)}
              onNavigateToLinks={() => setActiveView("links")}
            />
          </div>
        ) : (
          <>
            {/* ── Interactive 3D Hero ───────────────────────────────────────── */}
            <section className="relative py-10 lg:py-12 overflow-hidden">
              {/* Ambient Glow Orbs */}
              <div
                className="absolute pointer-events-none"
                style={{
                  width: 480, height: 280, top: 0, left: -80,
                  background: "radial-gradient(ellipse,rgba(37,99,235,0.08) 0%,transparent 70%)",
                  filter: "blur(50px)",
                  animation: "float 10s ease-in-out infinite",
                }}
              />
              <div
                className="absolute pointer-events-none"
                style={{
                  width: 360, height: 280, top: 0, right: -60,
                  background: "radial-gradient(ellipse,rgba(14,165,233,0.08) 0%,transparent 70%)",
                  filter: "blur(50px)",
                  animation: "float 8s ease-in-out infinite reverse",
                }}
              />

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Left Column: Heading, Form & Stats */}
                <div className="lg:col-span-7">
                  <div
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full border mb-5 text-sm font-medium animate-fade-up"
                    style={{ background: "rgba(239,246,255,0.85)", borderColor: "#bfdbfe", color: "#1d4ed8" }}
                  >
                    <span>👋</span> Welcome back, <strong>{user?.username}</strong>
                  </div>

                  <h1
                    className="font-display font-bold leading-[1.06] mb-3 animate-fade-up"
                    style={{ fontSize: "clamp(30px,4.5vw,52px)", animationDelay: "0.08s" }}
                  >
                    Warp any URL into{" "}
                    <span className="gradient-text">light speed</span>
                  </h1>

                  <p className="text-slate-500 text-base max-w-xl mb-6 animate-fade-up" style={{ animationDelay: "0.14s" }}>
                    Create custom slugs, attach expiration windows, generate instant QR codes, and monitor device telemetry in real time.
                  </p>

                  {/* Shorten Form */}
                  <form
                    onSubmit={handleShorten}
                    className="glass-card p-3.5 sm:p-4 animate-fade-up"
                    style={{ animationDelay: "0.2s" }}
                  >
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div
                        className="flex items-center gap-2.5 flex-1 rounded-xl px-3.5 transition-all duration-200 border border-slate-200/80 bg-white/95 focus-within:border-warp-neon focus-within:ring-2 focus-within:ring-warp-neon/15"
                      >
                        <Link2 size={17} className="text-warp-500 shrink-0" />
                        <input
                          type="url"
                          value={longUrl}
                          onChange={(e) => setLongUrl(e.target.value)}
                          placeholder="https://your-very-long-url.com/paste/it/here..."
                          disabled={shortenLoading}
                          className="flex-1 py-3.5 text-[14px] bg-transparent border-none outline-none text-slate-800 placeholder-slate-400"
                          style={{ fontFamily: "DM Sans, sans-serif" }}
                        />
                        {longUrl && (
                          <button
                            type="button"
                            onClick={() => setLongUrl("")}
                            className="text-slate-400 hover:text-slate-600 text-xs shrink-0 px-1"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      {/* Custom Alias Input */}
                      <div
                        className="flex items-center gap-1.5 rounded-xl px-3.5 sm:w-44 transition-all duration-200 border border-slate-200/80 bg-white/95 focus-within:border-warp-neon focus-within:ring-2 focus-within:ring-warp-neon/15"
                      >
                        <span className="text-sm font-semibold text-warp-500 select-none">/</span>
                        <input
                          type="text"
                          value={customAlias}
                          onChange={(e) => setCustomAlias(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
                          placeholder="custom-slug"
                          disabled={shortenLoading}
                          className="w-full py-3.5 text-[13px] bg-transparent border-none outline-none text-slate-800 placeholder-slate-400"
                          style={{ fontFamily: "DM Sans, sans-serif" }}
                        />
                        {customAlias && (
                          <button
                            type="button"
                            onClick={() => setCustomAlias("")}
                            className="text-slate-400 hover:text-slate-600 text-xs shrink-0 px-1"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      <Button
                        type="submit"
                        loading={shortenLoading}
                        size="lg"
                        style={{ whiteSpace: "nowrap", minWidth: 132 }}
                      >
                        <Zap size={15} /> Warp It
                      </Button>
                    </div>

                    {/* Advanced Controls Toggle */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-slate-200/60">
                      <button
                        type="button"
                        onClick={() => setShowAdvanced((s) => !s)}
                        className="inline-flex items-center gap-1.5 text-xs font-display font-semibold uppercase tracking-wider text-slate-500 hover:text-warp-600 transition-colors"
                      >
                        <SlidersHorizontal size={12} />
                        {showAdvanced ? "Hide Title & Expiry" : "Advanced Options (Title & Expiry)"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveView("overview")}
                        className="inline-flex items-center gap-1.5 text-xs font-display font-semibold uppercase tracking-wider text-warp-600 hover:text-warp-700 transition-colors"
                      >
                        <BarChart3 size={12} />
                        Open Telemetry Overview
                      </button>
                    </div>

                    {showAdvanced && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-slate-100 animate-slide-down">
                        <div>
                          <label className="label-xs flex items-center gap-1">
                            <Type size={11} /> Friendly Link Title (Optional)
                          </label>
                          <div className="input-wrap">
                            <input
                              type="text"
                              value={title}
                              onChange={(e) => setTitle(e.target.value)}
                              maxLength={120}
                              placeholder="e.g. Q4 Product Launch Deck"
                              disabled={shortenLoading}
                              className="input-field py-2.5 text-xs"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="label-xs flex items-center gap-1">
                            <CalendarClock size={11} /> Auto-Expire At (Optional)
                          </label>
                          <div className="input-wrap">
                            <input
                              type="datetime-local"
                              value={expiresAt}
                              onChange={(e) => setExpiresAt(e.target.value)}
                              disabled={shortenLoading}
                              className="input-field py-2.5 text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </form>

                  {/* Stats Strip */}
                  <div
                    className="inline-flex flex-wrap items-center mt-6 rounded-2xl overflow-hidden border animate-fade-up"
                    style={{
                      background: "rgba(255,255,255,0.82)",
                      backdropFilter: "blur(12px)",
                      borderColor: "rgba(203,213,225,0.6)",
                      animationDelay: "0.28s",
                    }}
                  >
                    {[
                      ["Links Created", pageMeta.totalUserLinks.toLocaleString()],
                      ["Total Clicks", pageMeta.totalUserClicks.toLocaleString()],
                      [
                        "Avg per Link",
                        pageMeta.totalUserLinks
                          ? Math.round(pageMeta.totalUserClicks / pageMeta.totalUserLinks)
                          : 0,
                      ],
                    ].map(([k, v]) => (
                      <div key={k} className="flex flex-col items-center px-6 py-3 border-r border-slate-200/60 last:border-r-0">
                        <span className="font-display font-bold text-2xl text-warp-600 leading-none">{v}</span>
                        <span className="font-display text-[9px] uppercase tracking-wider text-slate-400 mt-1">{k}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Column: Interactive 3D Portal Card */}
                <div className="lg:col-span-5 hidden lg:block animate-fade-up" style={{ animationDelay: "0.22s" }}>
                  <TiltCard3D
                    intensity={10}
                    glowColor="rgba(14,165,233,0.22)"
                    className="glass-card p-6 bg-gradient-to-br from-white/95 via-sky-50/75 to-indigo-50/70 border-warp-200/80"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-display font-bold uppercase tracking-widest text-warp-600 bg-warp-50 border border-warp-200 px-2.5 py-1 rounded-full">
                        <Sparkles size={11} /> Warp Engine v2
                      </span>
                      <span className="text-[11px] font-mono-custom text-emerald-600 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        Sub-5ms Cache
                      </span>
                    </div>

                    <div className="relative py-2 flex items-center justify-center">
                      <img
                        src="/images/3d/hero-warp-portal-3d.svg"
                        alt="WarpURL Interactive 3D Portal"
                        className="w-full max-w-[300px] h-auto object-contain drop-shadow-[0_18px_32px_rgba(37,99,235,0.18)]"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-200/60 text-center">
                      <div className="rounded-xl bg-white/80 px-2 py-2 border border-slate-100">
                        <p className="font-display font-bold text-xs text-slate-800">SVG + PNG</p>
                        <p className="text-[10px] text-slate-400">QR Studio</p>
                      </div>
                      <div className="rounded-xl bg-white/80 px-2 py-2 border border-slate-100">
                        <p className="font-display font-bold text-xs text-slate-800">Lifecycle</p>
                        <p className="text-[10px] text-slate-400">Pause & Expiry</p>
                      </div>
                      <div className="rounded-xl bg-white/80 px-2 py-2 border border-slate-100">
                        <p className="font-display font-bold text-xs text-slate-800">Telemetry</p>
                        <p className="text-[10px] text-slate-400">4D Breakdown</p>
                      </div>
                    </div>
                  </TiltCard3D>
                </div>
              </div>
            </section>

            {/* ── URL List Section ─────────────────────────────────────────── */}
            <section>
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h2 className="font-display font-bold text-xl text-slate-900 flex items-center gap-3">
                  Your Links
                  <span
                    className="inline-flex items-center justify-center min-w-[26px] h-6 px-2 rounded-full text-xs font-bold text-white"
                    style={{ background: "linear-gradient(135deg,#2563eb,#0ea5e9)" }}
                  >
                    {pageMeta.totalElements}
                  </span>
                </h2>

                <div className="flex items-center gap-2.5 flex-wrap">
                  {/* Search */}
                  <div
                    className="flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-all duration-200"
                    style={{ background: "rgba(255,255,255,0.88)", borderColor: "rgba(203,213,225,0.7)" }}
                  >
                    <Search size={13} className="text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search title, slug or URL…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="text-sm w-44 sm:w-52 bg-transparent border-none outline-none text-slate-700 placeholder-slate-400"
                      style={{ fontFamily: "DM Sans,sans-serif" }}
                    />
                  </div>

                  {/* Sort */}
                  <div
                    className="flex items-center gap-1.5 rounded-xl border px-3 py-2.5"
                    style={{ background: "rgba(255,255,255,0.88)", borderColor: "rgba(203,213,225,0.7)" }}
                  >
                    <ArrowUpDown size={12} className="text-slate-400" />
                    <select
                      value={sort}
                      onChange={(e) => { setSort(e.target.value); setPage(0); }}
                      className="text-sm bg-transparent border-none outline-none text-slate-600 cursor-pointer"
                      style={{ fontFamily: "DM Sans,sans-serif" }}
                    >
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                      <option value="clicks">Most clicks</option>
                    </select>
                  </div>

                  {/* Page Size */}
                  <div
                    className="flex items-center gap-1.5 rounded-xl border px-3 py-2.5"
                    style={{ background: "rgba(255,255,255,0.88)", borderColor: "rgba(203,213,225,0.7)" }}
                  >
                    <select
                      value={size}
                      onChange={(e) => { setSize(Number(e.target.value)); setPage(0); }}
                      className="text-sm bg-transparent border-none outline-none text-slate-600 cursor-pointer"
                      style={{ fontFamily: "DM Sans,sans-serif" }}
                      aria-label="Links per page"
                    >
                      <option value={10}>10 / page</option>
                      <option value={20}>20 / page</option>
                      <option value={50}>50 / page</option>
                    </select>
                  </div>

                  <button
                    onClick={fetchUrls}
                    disabled={urlsLoading}
                    className="flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm text-slate-500 hover:text-warp-600 hover:border-warp-300 transition-colors"
                    style={{ background: "rgba(255,255,255,0.88)", borderColor: "rgba(203,213,225,0.7)" }}
                  >
                    <RotateCcw size={12} className={urlsLoading ? "animate-spin" : ""} />
                    Refresh
                  </button>
                </div>
              </div>

              {/* Content */}
              {urlsLoading ? (
                <div className="flex flex-col gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="skeleton-shimmer h-20 rounded-2xl border border-slate-200/60" />
                  ))}
                </div>
              ) : urls.length === 0 ? (
                <div className="glass-card flex flex-col items-center justify-center gap-4 py-14 px-6 text-center">
                  <img
                    src="/images/3d/empty-state-rocket-3d.svg"
                    alt="Launch your first short link"
                    className="w-36 h-36 object-contain drop-shadow-md animate-float"
                  />
                  {debouncedSearch ? (
                    <>
                      <div>
                        <h3 className="font-display font-bold text-lg text-slate-800">
                          No matching links
                        </h3>
                        <p className="text-sm text-slate-500 mt-1">
                          Nothing matched "<strong className="text-slate-700">{debouncedSearch}</strong>".
                        </p>
                      </div>
                      <Button variant="secondary" size="sm" onClick={() => setSearch("")}>
                        Clear Search
                      </Button>
                    </>
                  ) : (
                    <>
                      <div>
                        <h3 className="font-display font-bold text-lg text-slate-800">
                          Your launchpad is ready
                        </h3>
                        <p className="text-sm text-slate-500 mt-1 max-w-md">
                          Paste any destination URL above to mint a trackable short link and unlock QR downloads & click telemetry.
                        </p>
                      </div>
                      <Button variant="secondary" size="sm" onClick={applySampleUrl}>
                        <Sparkles size={13} /> Try Sample URL
                      </Button>
                    </>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-2.5">
                    {urls.map((url, i) => (
                      <UrlCard
                        key={url.id ?? url.shortUrl}
                        url={url}
                        index={i}
                        onAnalytics={setAnalyticsUrl}
                        onQr={setQrUrl}
                        onEdit={setEditUrl}
                        onToggleActive={handleToggleActive}
                        onDelete={handleDelete}
                      />
                    ))}
                  </div>

                  {/* Pagination Bar */}
                  {pageMeta.totalElements > 0 && (
                    <div
                      className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-4 py-3"
                      style={{ background: "rgba(255,255,255,0.85)", borderColor: "rgba(203,213,225,0.6)" }}
                    >
                      <span className="text-xs text-slate-500 font-medium">
                        Showing <strong className="text-slate-700">{startIdx}–{endIdx}</strong> of{" "}
                        <strong className="text-slate-700">{pageMeta.totalElements}</strong> links
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPage((p) => Math.max(0, p - 1))}
                          disabled={pageMeta.first || urlsLoading}
                          className="flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-warp-300 hover:text-warp-600 disabled:opacity-40 disabled:pointer-events-none transition-colors bg-white"
                        >
                          <ChevronLeft size={14} /> Prev
                        </button>

                        {getPageNumbers().map((pNum, idx, arr) => {
                          const prevNum = arr[idx - 1];
                          const showEllipsis = prevNum !== undefined && pNum - prevNum > 1;
                          return (
                            <span key={pNum} className="flex items-center gap-1.5">
                              {showEllipsis && <span className="text-xs text-slate-400 px-1">…</span>}
                              <button
                                type="button"
                                onClick={() => setPage(pNum)}
                                disabled={urlsLoading}
                                className={`min-w-[32px] h-8 rounded-xl text-xs font-semibold transition-all ${
                                  pNum === page
                                    ? "text-white shadow-sm"
                                    : "border bg-white text-slate-600 hover:border-warp-300 hover:text-warp-600"
                                }`}
                                style={
                                  pNum === page
                                    ? { background: "linear-gradient(135deg,#2563eb,#0ea5e9)" }
                                    : undefined
                                }
                              >
                                {pNum + 1}
                              </button>
                            </span>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => setPage((p) => p + 1)}
                          disabled={pageMeta.last || urlsLoading}
                          className="flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-warp-300 hover:text-warp-600 disabled:opacity-40 disabled:pointer-events-none transition-colors bg-white"
                        >
                          Next <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </main>

      <Footer
        onOpenOverview={() => {
          setActiveView("overview");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      {analyticsUrl && (
        <AnalyticsModal url={analyticsUrl} onClose={() => setAnalyticsUrl(null)} />
      )}
      {qrUrl && (
        <QrCodeModal url={qrUrl} onClose={() => setQrUrl(null)} />
      )}
      {editUrl && (
        <EditLinkModal
          url={editUrl}
          onClose={() => setEditUrl(null)}
          onUpdated={handleUpdated}
        />
      )}
    </div>
  );
}

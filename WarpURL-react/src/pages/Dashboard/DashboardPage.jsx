import { useState, useEffect, useCallback, useRef } from "react";
import {
  Link2, Search, ArrowUpDown, RotateCcw, ChevronLeft, ChevronRight,
  SlidersHorizontal, Type, CalendarClock, BarChart2, ArrowRight, QrCode, ShieldCheck,
  LayoutGrid, List,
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
  const [linkViewMode, setLinkViewMode] = useState("cards"); // "cards" | "list"

  // Input refs for keyboard shortcuts ('c' to create, '/' to search)
  const urlInputRef = useRef(null);
  const searchInputRef = useRef(null);

  // Composer form states
  const [longUrl, setLongUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [title, setTitle] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [shortenLoading, setShortenLoading] = useState(false);

  // Links & modal states
  const [urls, setUrls] = useState([]);
  const [urlsLoading, setUrlsLoading] = useState(true);
  const [analyticsUrl, setAnalyticsUrl] = useState(null);
  const [qrUrl, setQrUrl] = useState(null);
  const [editUrl, setEditUrl] = useState(null);

  // Search / Sort / Pagination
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

  /* Keyboard shortcuts: '/' -> Search, 'c' -> Composer URL input */
  useEffect(() => {
    const onKeyDown = (e) => {
      if (activeView !== "links") return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "c") {
        e.preventDefault();
        urlInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeView]);

  /* Debounce search input (350ms) */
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
      toast.error("Paste a destination URL first.");
      return;
    }
    if (!/^https?:\/\/.+/.test(trimmed)) {
      toast.error("URL must start with http:// or https://");
      return;
    }

    const trimmedAlias = customAlias.trim();
    if (trimmedAlias && !/^[a-zA-Z0-9_-]{3,30}$/.test(trimmedAlias)) {
      toast.error("Custom slug must be 3-30 letters, numbers, hyphens, or underscores");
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

      const fullUrl = resolveFullShortUrl(data.shortUrl);
      let copiedInline = false;
      if (navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(fullUrl);
          copiedInline = true;
        } catch {
          // Clipboard permission may be unavailable in restricted contexts
        }
      }
      toast.success(copiedInline ? "Short link created and copied." : "Short link created.");
    } catch (err) {
      if (!err?.isRateLimited) {
        toast.error(err.response?.data?.message || "Could not shorten link");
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
      toast.success(nextActive ? "Link is live again." : "Link paused.");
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
      toast.success("Link deleted.");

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

  /* Update from EditLinkModal */
  const handleUpdated = (updatedUrl) => {
    setUrls((prev) =>
      prev.map((item) =>
        item.id === updatedUrl.id || item.shortUrl === updatedUrl.shortUrl ? updatedUrl : item
      )
    );
  };

  const applySampleUrl = () => {
    setLongUrl("https://spring.io/projects/spring-boot");
    setTitle("Spring Boot Reference");
    setShowAdvanced(true);
    urlInputRef.current?.focus();
  };

  const getPageNumbers = () => {
    const total = pageMeta.totalPages;
    if (total <= 5) return Array.from({ length: total }, (_, i) => i);
    const pages = new Set([0, total - 1, page - 1, page, page + 1]);
    return [...pages].filter((p) => p >= 0 && p < total).sort((a, b) => a - b);
  };

  const startIdx = pageMeta.totalElements === 0 ? 0 : page * size + 1;
  const endIdx = Math.min((page + 1) * size, pageMeta.totalElements);
  const avgVisits = pageMeta.totalUserLinks
    ? Math.round(pageMeta.totalUserClicks / pageMeta.totalUserLinks)
    : 0;

  const liveSlugPreview = resolveFullShortUrl(customAlias.trim() || "your-slug");

  return (
    <div className="min-h-screen flex flex-col bg-paper-50 relative">
      {/* Full-Viewport Subtle Sunlit Paper Background (eliminates bare edge gutters on widescreens) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center opacity-35"
        style={{ backgroundImage: "url('/images/studio/hero-warm-backdrop.jpg')" }}
      />

      <div className="relative z-10 flex flex-col min-h-screen">
        <Header activeView={activeView} onViewChange={setActiveView} />

        <main className="flex-1 max-w-7xl mx-auto w-full px-5 sm:px-8 pb-12">
          {activeView === "overview" ? (
            <div className="pt-8">
              <OverviewAnalyticsPanel
                onSelectLink={(link) => setAnalyticsUrl(link)}
                onNavigateToLinks={() => setActiveView("links")}
              />
            </div>
          ) : (
            <>
              {/* ── Balanced Widescreen 2-Column Hero ─────────────────────────── */}
              <section className="pt-8 pb-8 lg:pt-10 lg:pb-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  {/* Left Column (7/12): Composer + Stats */}
                  <div className="lg:col-span-7">
                    <p className="text-xs font-medium text-ink-500 mb-2 animate-fade-up">
                      Signed in as <span className="text-ink-900 font-semibold">{user?.username}</span>
                    </p>

                    <h1
                      className="font-editorial text-[38px] sm:text-[50px] leading-[1.06] text-ink-900 font-normal mb-2.5 animate-fade-up"
                      style={{ animationDelay: "0.05s" }}
                    >
                      Short links, <em className="italic text-terracotta-600">made simple.</em>
                    </h1>

                    <p
                      className="text-sm sm:text-[15px] text-ink-600 max-w-2xl mb-6 animate-fade-up"
                      style={{ animationDelay: "0.1s" }}
                    >
                      Paste a destination URL, give it a custom slug, and share it with instant QR cards and clean click insights.
                    </p>

                    {/* Focused Composer Card */}
                    <form
                      onSubmit={handleShorten}
                      className="glass-card p-3.5 sm:p-4 shadow-studio animate-fade-up"
                      style={{ animationDelay: "0.14s" }}
                    >
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <div className="input-wrap flex-1 bg-paper-50/70 focus-within:bg-white">
                          <Link2 size={16} className="text-ink-400 shrink-0" />
                          <input
                            ref={urlInputRef}
                            type="url"
                            value={longUrl}
                            onChange={(e) => setLongUrl(e.target.value)}
                            placeholder="https://example.com/your-long-article..."
                            disabled={shortenLoading}
                            className="input-field"
                          />
                          {longUrl && (
                            <button
                              type="button"
                              onClick={() => setLongUrl("")}
                              className="text-ink-400 hover:text-ink-700 text-xs px-1"
                            >
                              Clear
                            </button>
                          )}
                        </div>

                        {/* Custom Slug */}
                        <div className="input-wrap sm:w-48 bg-paper-50/70 focus-within:bg-white">
                          <span className="font-mono-custom text-sm text-terracotta-500 select-none">/</span>
                          <input
                            type="text"
                            value={customAlias}
                            onChange={(e) =>
                              setCustomAlias(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))
                            }
                            placeholder="custom-slug"
                            disabled={shortenLoading}
                            className="input-field font-mono-custom text-[13px]"
                          />
                        </div>

                        <Button
                          type="submit"
                          loading={shortenLoading}
                          size="lg"
                          style={{ whiteSpace: "nowrap" }}
                        >
                          Shorten link <ArrowRight size={15} />
                        </Button>
                      </div>

                      {/* Live Preview + Disclosure Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-paper-200/80 text-xs">
                        <button
                          type="button"
                          onClick={() => setShowAdvanced((s) => !s)}
                          className="inline-flex items-center gap-1.5 font-medium text-ink-600 hover:text-terracotta-600 transition-colors"
                        >
                          <SlidersHorizontal size={13} className="text-terracotta-500" />
                          {showAdvanced ? "Hide title & expiration" : "Add title or expiry"}
                        </button>

                        {longUrl || customAlias ? (
                          <span className="font-mono-custom text-[11px] text-ink-500 bg-paper-50 border border-paper-200 px-2.5 py-1 rounded-lg truncate max-w-full">
                            Preview:{" "}
                            <span className="text-terracotta-600 font-medium">{liveSlugPreview}</span>
                          </span>
                        ) : (
                          <span className="hidden sm:inline text-[11px] text-ink-400">
                            Slug allows 3–30 letters, numbers, dashes, or underscores.
                          </span>
                        )}
                      </div>

                      {showAdvanced && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-paper-200/80 animate-slide-down">
                          <div>
                            <label className="label-xs flex items-center gap-1.5">
                              <Type size={12} className="text-ink-400" /> Link title
                            </label>
                            <div className="input-wrap">
                              <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                maxLength={120}
                                placeholder="e.g. Autumn product release"
                                disabled={shortenLoading}
                                className="input-field py-2.5 text-[13px]"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="label-xs flex items-center gap-1.5">
                              <CalendarClock size={12} className="text-ink-400" /> Expire automatically
                            </label>
                            <div className="input-wrap">
                              <input
                                type="datetime-local"
                                value={expiresAt}
                                onChange={(e) => setExpiresAt(e.target.value)}
                                disabled={shortenLoading}
                                className="input-field py-2.5 text-[13px]"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </form>

                    {/* 3 Interactive Summary Tiles */}
                    <div className="grid grid-cols-3 gap-3 mt-4 animate-fade-up" style={{ animationDelay: "0.18s" }}>
                      <div className="glass-card glass-interactive px-4 py-3.5">
                        <p className="text-[11px] text-ink-500 font-medium">Links created</p>
                        <p className="font-mono-custom text-xl sm:text-2xl font-semibold text-ink-900 mt-1">
                          {pageMeta.totalUserLinks.toLocaleString()}
                        </p>
                      </div>
                      <div className="glass-card glass-interactive px-4 py-3.5">
                        <p className="text-[11px] text-ink-500 font-medium">Total visits</p>
                        <p className="font-mono-custom text-xl sm:text-2xl font-semibold text-terracotta-600 mt-1">
                          {pageMeta.totalUserClicks.toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveView("overview")}
                        className="glass-card glass-interactive px-4 py-3.5 text-left group"
                      >
                        <p className="text-[11px] text-ink-500 font-medium flex items-center justify-between">
                          Avg per link
                          <BarChart2 size={13} className="text-terracotta-500 opacity-75 group-hover:opacity-100 transition-opacity" />
                        </p>
                        <p className="font-mono-custom text-xl sm:text-2xl font-semibold text-ink-900 mt-1">
                          {avgVisits}
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Right Column (5/12): Tactile 3D Studio Photography Showcase Card */}
                  <div className="lg:col-span-5 hidden lg:block animate-fade-up" style={{ animationDelay: "0.16s" }}>
                    <TiltCard3D
                      intensity={6}
                      glowColor="rgba(217, 93, 57, 0.14)"
                      className="rounded-[24px] bg-white border border-paper-200 p-3 shadow-studio-modal"
                    >
                      <div className="relative rounded-[18px] overflow-hidden h-[290px] bg-paper-100">
                        <img
                          src="/images/studio/workspace-craft-3d.jpg"
                          alt="Warm 3D ceramic arch and faceted brass studio composition"
                          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between"
                          style={{
                            background:
                              "linear-gradient(to top, rgba(28,25,23,0.75) 0%, rgba(28,25,23,0.18) 65%, transparent 100%)",
                          }}
                        >
                          <div>
                            <p className="font-editorial text-xl text-white leading-tight">
                              Built for clarity &amp; speed
                            </p>
                            <p className="text-xs text-stone-200/90 mt-0.5">
                              Custom slugs, QR cards &amp; device breakdown
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveView("overview")}
                            className="shrink-0 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-ink-900 text-xs font-semibold shadow-sm transition-transform hover:-translate-y-0.5"
                          >
                            Insights →
                          </button>
                        </div>
                      </div>

                      {/* 3 Quick Interactive Capability Chips */}
                      <div className="grid grid-cols-3 gap-2 pt-3 px-1 pb-1">
                        <button
                          type="button"
                          onClick={() => urlInputRef.current?.focus()}
                          className="rounded-xl bg-paper-50 hover:bg-terracotta-50 border border-paper-200 hover:border-terracotta-200 px-3 py-2 text-left transition-colors group"
                        >
                          <ShieldCheck size={14} className="text-sage-600 mb-1" />
                          <p className="text-xs font-semibold text-ink-900">Custom links</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (urls[0]) setQrUrl(urls[0]);
                            else applySampleUrl();
                          }}
                          className="rounded-xl bg-paper-50 hover:bg-terracotta-50 border border-paper-200 hover:border-terracotta-200 px-3 py-2 text-left transition-colors group"
                        >
                          <QrCode size={14} className="text-terracotta-600 mb-1" />
                          <p className="text-xs font-semibold text-ink-900">QR cards</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveView("overview")}
                          className="rounded-xl bg-paper-50 hover:bg-terracotta-50 border border-paper-200 hover:border-terracotta-200 px-3 py-2 text-left transition-colors group"
                        >
                          <BarChart2 size={14} className="text-denim-600 mb-1" />
                          <p className="text-xs font-semibold text-ink-900">Insights</p>
                        </button>
                      </div>
                    </TiltCard3D>
                  </div>
                </div>
              </section>

              {/* ── Links List Section ─────────────────────────────────────────── */}
              <section>
                {/* Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pt-2 border-t border-paper-200/80">
                  <div className="flex items-center gap-2.5 pt-2">
                    <h2 className="text-base font-bold text-ink-900">Your links</h2>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono-custom font-medium bg-white text-ink-700 border border-paper-200">
                      {pageMeta.totalElements}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap pt-2">
                    {/* Search */}
                    <div className="flex items-center gap-2 rounded-xl border border-paper-300 bg-white px-3 py-2 focus-within:border-terracotta-500 focus-within:ring-2 focus-within:ring-terracotta-500/15 transition-all">
                      <Search size={13} className="text-ink-400" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search links… (/)"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="text-[13px] w-44 sm:w-56 bg-transparent border-none outline-none text-ink-900 placeholder-ink-400"
                      />
                    </div>

                    {/* Sort */}
                    <div className="flex items-center gap-1.5 rounded-xl border border-paper-300 bg-white px-3 py-2 hover:border-ink-400/60 transition-colors">
                      <ArrowUpDown size={12} className="text-ink-400" />
                      <select
                        value={sort}
                        onChange={(e) => {
                          setSort(e.target.value);
                          setPage(0);
                        }}
                        className="text-[13px] bg-transparent border-none outline-none text-ink-700 cursor-pointer"
                      >
                        <option value="newest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                        <option value="clicks">Most visited</option>
                      </select>
                    </div>

                    {/* Page Size */}
                    <div className="flex items-center rounded-xl border border-paper-300 bg-white px-2.5 py-2 hover:border-ink-400/60 transition-colors">
                      <select
                        value={size}
                        onChange={(e) => {
                          setSize(Number(e.target.value));
                          setPage(0);
                        }}
                        className="text-[13px] bg-transparent border-none outline-none text-ink-700 cursor-pointer"
                        aria-label="Links per page"
                      >
                        <option value={10}>10 / page</option>
                        <option value={20}>20 / page</option>
                        <option value={50}>50 / page</option>
                      </select>
                    </div>

                    {/* Grid / Row View Switcher */}
                    <div className="inline-flex items-center p-1 rounded-xl border border-paper-300 bg-white">
                      <button
                        type="button"
                        onClick={() => setLinkViewMode("cards")}
                        title="Card grid view"
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                          linkViewMode === "cards"
                            ? "bg-paper-100 text-ink-900 border border-paper-300/60"
                            : "text-ink-500 hover:text-ink-900"
                        }`}
                      >
                        <LayoutGrid size={13} /> Cards
                      </button>
                      <button
                        type="button"
                        onClick={() => setLinkViewMode("list")}
                        title="Compact row view"
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                          linkViewMode === "list"
                            ? "bg-paper-100 text-ink-900 border border-paper-300/60"
                            : "text-ink-500 hover:text-ink-900"
                        }`}
                      >
                        <List size={13} /> Rows
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={fetchUrls}
                      disabled={urlsLoading}
                      title="Refresh links"
                      className="flex items-center gap-1.5 rounded-xl border border-paper-300 bg-white px-3 py-2 text-[13px] font-medium text-ink-600 hover:bg-paper-100 hover:text-ink-900 transition-colors disabled:opacity-50"
                    >
                      <RotateCcw size={13} className={urlsLoading ? "animate-spin" : ""} />
                      Refresh
                    </button>
                  </div>
                </div>

                {/* List State */}
                {urlsLoading ? (
                  <div className={linkViewMode === "cards" ? "grid grid-cols-1 md:grid-cols-2 gap-4" : "flex flex-col gap-2.5"}>
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`skeleton-shimmer rounded-2xl border border-paper-200 ${
                          linkViewMode === "cards" ? "h-48" : "h-[76px]"
                        }`}
                      />
                    ))}
                  </div>
                ) : urls.length === 0 ? (
                  <div className="glass-card flex flex-col items-center justify-center gap-3.5 py-14 px-6 text-center">
                    <img
                      src="/images/studio/empty-notebook-mark.svg"
                      alt="Empty workspace"
                      className="w-28 h-24 object-contain"
                    />
                    {debouncedSearch ? (
                      <>
                        <div>
                          <h3 className="text-base font-semibold text-ink-900">
                            No matching links
                          </h3>
                          <p className="text-sm text-ink-500 mt-1">
                            Nothing matched "<strong className="text-ink-900">{debouncedSearch}</strong>".
                          </p>
                        </div>
                        <Button variant="secondary" size="sm" onClick={() => setSearch("")}>
                          Clear search
                        </Button>
                      </>
                    ) : (
                      <>
                        <div>
                          <h3 className="text-base font-semibold text-ink-900">
                            Your workspace is clear
                          </h3>
                          <p className="text-sm text-ink-500 mt-1 max-w-md">
                            Paste any URL above to create a clean short link, customize its slug, and download a printable QR card.
                          </p>
                        </div>
                        <Button variant="secondary" size="sm" onClick={applySampleUrl}>
                          Try a sample URL
                        </Button>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <div className={linkViewMode === "cards" ? "grid grid-cols-1 md:grid-cols-2 gap-4" : "flex flex-col gap-2.5"}>
                      {urls.map((url, i) => (
                        <UrlCard
                          key={url.id ?? url.shortUrl}
                          url={url}
                          index={i}
                          viewMode={linkViewMode}
                          onAnalytics={setAnalyticsUrl}
                          onQr={setQrUrl}
                          onEdit={setEditUrl}
                          onToggleActive={handleToggleActive}
                          onDelete={handleDelete}
                        />
                      ))}
                    </div>

                    {/* Pagination */}
                    {pageMeta.totalElements > 0 && (
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-paper-200 bg-white px-4 py-3">
                        <span className="text-xs text-ink-500">
                          Showing{" "}
                          <strong className="font-mono-custom text-ink-900">
                            {startIdx}–{endIdx}
                          </strong>{" "}
                          of{" "}
                          <strong className="font-mono-custom text-ink-900">
                            {pageMeta.totalElements}
                          </strong>
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPage((p) => Math.max(0, p - 1))}
                            disabled={pageMeta.first || urlsLoading}
                            className="flex items-center gap-1 rounded-lg border border-paper-300 bg-white px-2.5 py-1.5 text-xs font-medium text-ink-700 hover:bg-paper-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                          >
                            <ChevronLeft size={13} /> Prev
                          </button>

                          {getPageNumbers().map((pNum, idx, arr) => {
                            const prevNum = arr[idx - 1];
                            const showEllipsis = prevNum !== undefined && pNum - prevNum > 1;
                            return (
                              <span key={pNum} className="flex items-center gap-1.5">
                                {showEllipsis && <span className="text-xs text-ink-400 px-1">…</span>}
                                <button
                                  type="button"
                                  onClick={() => setPage(pNum)}
                                  disabled={urlsLoading}
                                  className={`min-w-[30px] h-7 rounded-lg text-xs font-mono-custom font-medium transition-colors ${
                                    pNum === page
                                      ? "bg-terracotta-500 text-white"
                                      : "border border-paper-300 bg-white text-ink-600 hover:bg-paper-100"
                                  }`}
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
                            className="flex items-center gap-1 rounded-lg border border-paper-300 bg-white px-2.5 py-1.5 text-xs font-medium text-ink-700 hover:bg-paper-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                          >
                            Next <ChevronRight size={13} />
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
          onOpenLinks={() => {
            setActiveView("links");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onOpenOverview={() => {
            setActiveView("overview");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </div>

      {analyticsUrl && (
        <AnalyticsModal url={analyticsUrl} onClose={() => setAnalyticsUrl(null)} />
      )}
      {qrUrl && <QrCodeModal url={qrUrl} onClose={() => setQrUrl(null)} />}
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

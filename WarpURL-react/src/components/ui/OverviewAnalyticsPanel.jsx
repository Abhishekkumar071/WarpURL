import { useState, useEffect, useCallback, useMemo } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";
import { format, subDays } from "date-fns";
import {
  Link2, Activity, MousePointer, TrendingUp, RefreshCw,
  ExternalLink, ArrowLeft, Smartphone, Monitor, Globe,
  Compass, BarChart2, Calendar,
} from "lucide-react";
import toast from "react-hot-toast";
import { urlAPI, resolveFullShortUrl } from "../../api/client";
import TiltCard3D from "./TiltCard3D";
import TelemetryBadgeIcon from "./TelemetryBadgeIcon";
import Button from "./Button";

const RANGE_OPTIONS = [
  { label: "7 days", value: 7 },
  { label: "14 days", value: 14 },
  { label: "30 days", value: 30 },
];

const BAR_COLORS = [
  "#D95D39",
  "#1E3A5F",
  "#2D6A4F",
  "#B45309",
  "#78716C",
];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl px-3 py-2 text-xs bg-white border border-paper-300 shadow-studio">
      <p className="text-ink-500 text-[11px] mb-0.5">{label}</p>
      <p className="font-mono-custom font-semibold text-sm text-ink-900">
        {payload[0].value.toLocaleString()} {payload[0].value === 1 ? "visit" : "visits"}
      </p>
    </div>
  );
}

function buildOverviewTakeaway(summary, days) {
  if (!summary || Number(summary.totalLinks || 0) === 0) {
    return "Create a short link to begin collecting visit patterns and referrer insights.";
  }
  const periodClicks = Number(summary.periodClicks || 0);
  if (periodClicks === 0) {
    return `No visits recorded in the last ${days} days across your ${summary.totalLinks} links.`;
  }
  const topRef = summary.topReferrers?.[0];
  const topDev = summary.devices?.[0];
  const topLink = summary.topPerformingLinks?.[0];

  const pieces = [`You received ${periodClicks.toLocaleString()} visits over the last ${days} days`];
  if (topDev?.name) pieces.push(`${Math.round(topDev.percentage || 0)}% on ${topDev.name}`);
  if (topRef?.name) pieces.push(`most frequently from ${topRef.name}`);
  if (topLink?.shortUrl) pieces.push(`with /${topLink.shortUrl} leading traffic`);
  return `${pieces.join(", ")}.`;
}

function BreakdownCard({ title, icon: Icon, items = [], emptyText }) {
  const safeItems = items.slice(0, 6);
  return (
    <div className="glass-card glass-interactive p-5 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-paper-100 border border-paper-200 flex items-center justify-center">
            <Icon size={15} className="text-ink-700" />
          </div>
          <h3 className="text-sm font-semibold text-ink-900">{title}</h3>
        </div>
        <span className="text-xs font-mono-custom text-ink-400">
          {safeItems.length}
        </span>
      </div>

      {safeItems.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-6 text-xs text-ink-500">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-2.5">
          {safeItems.map((item, idx) => {
            const pct = Math.min(100, Math.max(0, Number(item.percentage ?? 0)));
            const color = BAR_COLORS[idx % BAR_COLORS.length];
            return (
              <div
                key={`${item.name}-${idx}`}
                className="group rounded-xl px-2 py-1.5 -mx-2 hover:bg-paper-50 transition-colors"
              >
                <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TelemetryBadgeIcon name={item.name} />
                    <span className="text-ink-900 font-medium truncate group-hover:text-terracotta-600 transition-colors">
                      {item.name || "Unknown"}
                    </span>
                  </div>
                  <span className="font-mono-custom text-ink-500 shrink-0 text-[11px]">
                    {Number(item.count || 0).toLocaleString()}{" "}
                    <span className="text-ink-400">({pct.toFixed(1)}%)</span>
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-paper-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(pct, item.count > 0 ? 4 : 0)}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function OverviewAnalyticsPanel({ onSelectLink, onNavigateToLinks }) {
  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await urlAPI.getOverviewAnalytics(days);
      setSummary(data);
    } catch (err) {
      if (!err?.isRateLimited) {
        const msg = err.response?.data?.message || "Could not load workspace insights";
        setError(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const chartData = useMemo(() => {
    const map = {};
    (summary?.dailyClicks || []).forEach((entry) => {
      if (entry?.clickDate) {
        map[entry.clickDate] = Number(entry.count || 0);
      }
    });

    const filled = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = subDays(new Date(), i);
      const key = format(d, "yyyy-MM-dd");
      filled.push({
        date: format(d, "MMM d"),
        fullDate: key,
        clicks: map[key] || 0,
      });
    }
    return filled;
  }, [summary, days]);

  const peakDay = useMemo(() => {
    return chartData.reduce(
      (best, cur) => (cur.clicks > best.clicks ? cur : best),
      { date: "—", clicks: 0 }
    );
  }, [chartData]);

  const takeaway = useMemo(() => buildOverviewTakeaway(summary, days), [summary, days]);

  if (loading && !summary) {
    return (
      <div className="space-y-5 animate-fade-up">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 skeleton-shimmer h-36 rounded-2xl border border-paper-200" />
          <div className="lg:col-span-4 skeleton-shimmer h-36 rounded-2xl border border-paper-200" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-shimmer h-24 rounded-2xl border border-paper-200" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 skeleton-shimmer h-72 rounded-2xl border border-paper-200" />
          <div className="lg:col-span-5 skeleton-shimmer h-72 rounded-2xl border border-paper-200" />
        </div>
      </div>
    );
  }

  const totalLinks = Number(summary?.totalLinks || 0);
  const activeLinks = Number(summary?.activeLinks || 0);
  const allTimeClicks = Number(summary?.totalAllTimeClicks || 0);
  const periodClicks = Number(summary?.periodClicks || 0);
  const topLinks = summary?.topPerformingLinks || [];

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Top Widescreen 2-Column Insights Header + 3D Studio Visual */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 glass-card p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-editorial text-3xl sm:text-[42px] leading-tight text-ink-900 font-normal">
                Workspace <em className="italic text-terracotta-600">insights</em>
              </h1>
              <p className="text-sm text-ink-600 mt-2 max-w-2xl leading-relaxed">
                {takeaway}
              </p>
            </div>
            {onNavigateToLinks && (
              <Button variant="ghost" size="sm" onClick={onNavigateToLinks}>
                <ArrowLeft size={14} /> Back to links
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-paper-200/80">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-paper-100 border border-paper-200">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDays(opt.value)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    days === opt.value
                      ? "bg-white text-ink-900 shadow-sm border border-paper-200"
                      : "text-ink-500 hover:text-ink-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={loadOverview}
              disabled={loading}
              title="Refresh insights"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-paper-300 text-xs font-medium text-ink-700 hover:bg-paper-100 hover:text-ink-900 transition-colors disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh data
            </button>
          </div>
        </div>

        {/* Right 3D Interactive Studio Visual Card */}
        <TiltCard3D
          intensity={6}
          glowColor="rgba(217, 93, 57, 0.14)"
          className="lg:col-span-4 glass-card p-5 flex items-center justify-between gap-4 bg-gradient-to-br from-white via-paper-50 to-paper-100"
        >
          <div className="min-w-0">
            <span className="inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-terracotta-50 text-terracotta-700 border border-terracotta-200 mb-2">
              {days}-day pulse
            </span>
            <p className="text-xs text-ink-500">Peak day traffic</p>
            <p className="font-mono-custom text-2xl font-semibold text-ink-900 mt-0.5">
              {peakDay.clicks.toLocaleString()} visits
            </p>
            <p className="text-xs text-ink-500 mt-1">
              Recorded on <strong className="text-ink-900">{peakDay.date}</strong>
            </p>
          </div>

          <div className="w-28 h-24 rounded-xl bg-white border border-paper-200 p-2 shrink-0 flex items-center justify-center shadow-sm">
            <img
              src="/images/studio/studio-insights-3d.svg"
              alt="3D Ceramic and Glass Analytics Blocks"
              className="w-full h-full object-contain"
            />
          </div>
        </TiltCard3D>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-center justify-between text-sm text-[#B91C1C]">
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={loadOverview}>
            Retry
          </Button>
        </div>
      )}

      {totalLinks === 0 && !loading ? (
        <div className="glass-card p-12 text-center flex flex-col items-center">
          <img
            src="/images/studio/empty-notebook-mark.svg"
            alt="No links yet"
            className="w-28 h-24 object-contain mb-3"
          />
          <h3 className="text-base font-semibold text-ink-900">Nothing to measure yet</h3>
          <p className="text-sm text-ink-500 max-w-md mt-1 mb-5">
            Create your first short link from the Links workspace to begin tracking visits, devices, and referral sources.
          </p>
          {onNavigateToLinks && <Button onClick={onNavigateToLinks}>Go to links</Button>}
        </div>
      ) : (
        <>
          {/* 4-Column KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card glass-interactive p-5">
              <div className="flex items-center justify-between text-xs text-ink-500 mb-2">
                <span>Shortened links</span>
                <span className="w-7 h-7 rounded-lg bg-paper-100 border border-paper-200 flex items-center justify-center">
                  <Link2 size={14} className="text-ink-700" />
                </span>
              </div>
              <p className="text-2xl font-mono-custom font-semibold text-ink-900 leading-none">
                {totalLinks.toLocaleString()}
              </p>
              <p className="text-xs text-ink-400 mt-2">Saved in your workspace</p>
            </div>

            <div className="glass-card glass-interactive p-5">
              <div className="flex items-center justify-between text-xs text-ink-500 mb-2">
                <span>Live links</span>
                <span className="w-7 h-7 rounded-lg bg-sage-50 border border-[#C6DFD1] flex items-center justify-center">
                  <Activity size={14} className="text-sage-600" />
                </span>
              </div>
              <p className="text-2xl font-mono-custom font-semibold text-sage-600 leading-none">
                {activeLinks.toLocaleString()}
              </p>
              <p className="text-xs text-ink-400 mt-2">
                {totalLinks > 0 ? `${Math.round((activeLinks / totalLinks) * 100)}% currently active` : "0% active"}
              </p>
            </div>

            <div className="glass-card glass-interactive p-5">
              <div className="flex items-center justify-between text-xs text-ink-500 mb-2">
                <span>All-time visits</span>
                <span className="w-7 h-7 rounded-lg bg-denim-50 border border-[#CBD9E6] flex items-center justify-center">
                  <MousePointer size={14} className="text-denim-600" />
                </span>
              </div>
              <p className="text-2xl font-mono-custom font-semibold text-ink-900 leading-none">
                {allTimeClicks.toLocaleString()}
              </p>
              <p className="text-xs text-ink-400 mt-2">Across every link</p>
            </div>

            <div className="glass-card glass-interactive p-5">
              <div className="flex items-center justify-between text-xs text-ink-500 mb-2">
                <span>Visits ({days}d)</span>
                <span className="w-7 h-7 rounded-lg bg-terracotta-50 border border-terracotta-200 flex items-center justify-center">
                  <TrendingUp size={14} className="text-terracotta-600" />
                </span>
              </div>
              <p className="text-2xl font-mono-custom font-semibold text-terracotta-600 leading-none">
                {periodClicks.toLocaleString()}
              </p>
              <p className="text-xs text-ink-400 mt-2">
                Avg{" "}
                <span className="text-ink-700 font-medium">
                  {(periodClicks / days).toFixed(1)}
                </span>{" "}
                visits/day
              </p>
            </div>
          </div>

          {/* Side-by-Side Chart & Top Links Bento */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Trend AreaChart (7/12) */}
            <div className="lg:col-span-7 glass-card p-6 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-base font-bold text-ink-900 flex items-center gap-2">
                    <Calendar size={15} className="text-terracotta-500" />
                    Daily visit trend
                  </h2>
                  <p className="text-xs text-ink-500 mt-0.5">
                    Combined activity across your links over the last {days} days
                  </p>
                </div>
                <span className="text-xs font-mono-custom px-2.5 py-1 rounded-lg bg-paper-100 text-ink-700 border border-paper-200">
                  {periodClicks.toLocaleString()} visits
                </span>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="overviewWarmGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D95D39" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#D95D39" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="4 4" stroke="#EAE5DC" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: "#78716C", fontSize: 10, fontFamily: "JetBrains Mono" }}
                      axisLine={false}
                      tickLine={false}
                      interval={days > 14 ? 4 : 1}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "#78716C", fontSize: 10, fontFamily: "JetBrains Mono" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="clicks"
                      stroke="#D95D39"
                      strokeWidth={2.2}
                      fill="url(#overviewWarmGrad)"
                      dot={{ r: 2.5, fill: "#D95D39", strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: "#1C1917", stroke: "#FFFFFF", strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Most Visited Links (5/12) */}
            <div className="lg:col-span-5 glass-card p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-ink-900">Most visited links</h2>
                  <p className="text-xs text-ink-500 mt-0.5">Hover or select for deep breakdown</p>
                </div>
                <span className="text-xs font-mono-custom text-ink-400">
                  Top {Math.min(topLinks.length, 5)}
                </span>
              </div>

              {topLinks.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-sm text-ink-500 py-8">
                  No link activity yet.
                </div>
              ) : (
                <div className="divide-y divide-paper-200 flex-1">
                  {topLinks.slice(0, 5).map((link, idx) => {
                    const fullShort = resolveFullShortUrl(link.shortUrl);
                    return (
                      <div
                        key={link.id || link.shortUrl}
                        onClick={() => onSelectLink?.(link)}
                        className="py-3 -mx-2 px-2 rounded-xl hover:bg-paper-50 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-6 h-6 rounded-md bg-paper-100 border border-paper-200 group-hover:bg-terracotta-50 group-hover:border-terracotta-200 group-hover:text-terracotta-600 flex items-center justify-center text-xs font-mono-custom font-medium text-ink-700 shrink-0 transition-colors">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink-900 truncate">
                              {link.title || link.shortUrl}
                            </p>
                            <a
                              href={fullShort}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 text-xs font-mono-custom text-terracotta-600 hover:underline truncate"
                            >
                              /{link.shortUrl}
                              <ExternalLink size={10} />
                            </a>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-custom text-xs font-semibold px-2.5 py-1 rounded-lg bg-paper-50 border border-paper-200 text-ink-900">
                            {Number(link.clickCount || 0).toLocaleString()}
                          </span>
                          <BarChart2
                            size={14}
                            className="text-ink-400 group-hover:text-terracotta-600 transition-colors"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 4-Column Horizontal Breakdown Grid on Wide Screens */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <BreakdownCard
              title="Devices"
              icon={Smartphone}
              items={summary?.devices}
              emptyText="No device data recorded in this period."
            />
            <BreakdownCard
              title="Operating systems"
              icon={Monitor}
              items={summary?.operatingSystems}
              emptyText="No OS data recorded yet."
            />
            <BreakdownCard
              title="Browsers"
              icon={Compass}
              items={summary?.browsers}
              emptyText="No browser data recorded yet."
            />
            <BreakdownCard
              title="Top referrers"
              icon={Globe}
              items={summary?.topReferrers}
              emptyText="No referrer sources recorded yet."
            />
          </div>
        </>
      )}
    </div>
  );
}

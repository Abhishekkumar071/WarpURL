import { useState, useEffect, useCallback, useMemo } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";
import { format, subDays } from "date-fns";
import {
  Link2, Activity, MousePointer, TrendingUp, RefreshCw,
  ExternalLink, ArrowLeft, Smartphone, Monitor, Globe,
  Compass, Trophy, BarChart2, Calendar,
} from "lucide-react";
import toast from "react-hot-toast";
import { urlAPI, resolveFullShortUrl } from "../../api/client";
import TiltCard3D from "./TiltCard3D";
import Button from "./Button";

const RANGE_OPTIONS = [
  { label: "7 Days", value: 7 },
  { label: "14 Days", value: 14 },
  { label: "30 Days", value: 30 },
];

const DIMENSION_COLORS = [
  "from-warp-600 to-warp-neon",
  "from-sky-500 to-cyan-400",
  "from-indigo-500 to-blue-400",
  "from-emerald-500 to-teal-400",
  "from-amber-500 to-orange-400",
];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-xl px-3.5 py-2.5 text-xs shadow-lg border"
      style={{
        background: "rgba(255,255,255,0.97)",
        backdropFilter: "blur(12px)",
        borderColor: "rgba(37,99,235,0.22)",
        boxShadow: "0 8px 24px rgba(37,99,235,0.12)",
      }}
    >
      <p className="text-slate-400 text-[10px] mb-0.5 font-display uppercase tracking-wider">{label}</p>
      <p className="font-display font-bold text-lg text-warp-600 leading-none">
        {payload[0].value.toLocaleString()} {payload[0].value === 1 ? "click" : "clicks"}
      </p>
    </div>
  );
}

function BreakdownCard({ title, icon: Icon, items = [], emptyText }) {
  const safeItems = items.slice(0, 6);
  return (
    <div className="glass-card glass-interactive p-5 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-warp-50 border border-warp-200 flex items-center justify-center">
            <Icon className="w-4 h-4 text-warp-600" />
          </div>
          <h3 className="font-display font-bold text-base text-slate-900 tracking-wide">
            {title}
          </h3>
        </div>
        <span className="text-[11px] font-mono-custom text-slate-400">
          {safeItems.length} {safeItems.length === 1 ? "segment" : "segments"}
        </span>
      </div>

      {safeItems.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-6 text-xs text-slate-400">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-3">
          {safeItems.map((item, idx) => {
            const pct = Math.min(100, Math.max(0, Number(item.percentage ?? 0)));
            const grad = DIMENSION_COLORS[idx % DIMENSION_COLORS.length];
            return (
              <div key={`${item.name}-${idx}`} className="group">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-700 font-medium truncate pr-2 group-hover:text-warp-700 transition-colors">
                    {item.name || "Unknown"}
                  </span>
                  <span className="font-mono-custom text-slate-500 shrink-0 text-[11px]">
                    {Number(item.count || 0).toLocaleString()}{" "}
                    <span className="text-slate-400">({pct.toFixed(1)}%)</span>
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden border border-slate-200/70">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${grad} transition-all duration-500`}
                    style={{ width: `${Math.max(pct, item.count > 0 ? 4 : 0)}%` }}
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
        const msg = err.response?.data?.message || "Failed to load account telemetry";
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

  if (loading && !summary) {
    return (
      <div className="space-y-6 animate-fade-up">
        <div className="skeleton-shimmer h-36 rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-shimmer h-28 rounded-2xl" />
          ))}
        </div>
        <div className="skeleton-shimmer h-72 rounded-2xl" />
      </div>
    );
  }

  const totalLinks = Number(summary?.totalLinks || 0);
  const activeLinks = Number(summary?.activeLinks || 0);
  const allTimeClicks = Number(summary?.totalAllTimeClicks || 0);
  const periodClicks = Number(summary?.periodClicks || 0);
  const topLinks = summary?.topPerformingLinks || [];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* 3D Telemetry Hero Banner */}
      <TiltCard3D
        intensity={5}
        glowColor="rgba(14,165,233,0.16)"
        className="glass-card p-6 relative overflow-hidden"
      >
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-warp-50 border border-warp-200 flex items-center justify-center shrink-0 p-2 shadow-sm">
              <img
                src="/images/3d/analytics-telemetry-3d.svg"
                alt="3D Telemetry Overview"
                className="w-full h-full object-contain drop-shadow-md"
              />
            </div>
            <div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-warp-50 border border-warp-200 text-[10px] font-display font-bold uppercase tracking-wider text-warp-600 mb-2">
                <BarChart2 size={12} />
                Live Workspace Telemetry
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 leading-tight">
                Account Overview Analytics
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Cross-link click velocity, client devices, browsers, referrers, and top performers.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-end md:self-center">
            {onNavigateToLinks && (
              <Button variant="ghost" size="sm" onClick={onNavigateToLinks}>
                <ArrowLeft size={14} />
                Back to Links
              </Button>
            )}
            <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100/80 border border-slate-200/80">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDays(opt.value)}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-display font-semibold uppercase tracking-wider transition-all ${
                    days === opt.value
                      ? "text-white shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                  style={
                    days === opt.value
                      ? { background: "linear-gradient(135deg,#2563eb,#0ea5e9)" }
                      : undefined
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={loadOverview}
              disabled={loading}
              title="Refresh telemetry"
              className="p-2.5 rounded-xl bg-white/90 border border-slate-200 text-slate-500 hover:text-warp-600 hover:border-warp-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>
      </TiltCard3D>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-center justify-between text-sm text-red-700">
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={loadOverview}>
            Retry
          </Button>
        </div>
      )}

      {totalLinks === 0 && !loading ? (
        <div className="glass-card p-10 text-center flex flex-col items-center">
          <img
            src="/images/3d/empty-state-rocket-3d.svg"
            alt="No telemetry yet"
            className="w-36 h-36 object-contain mb-4 drop-shadow-md"
          />
          <h3 className="font-display font-bold text-xl text-slate-900">No links to analyze yet</h3>
          <p className="text-sm text-slate-500 max-w-md mt-1 mb-5">
            Create your first short link from the Links workspace to start collecting real-time device, OS, browser, and referrer telemetry.
          </p>
          {onNavigateToLinks && (
            <Button onClick={onNavigateToLinks}>
              Go to Links Workspace
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card glass-interactive p-5">
              <div className="flex items-center justify-between text-[11px] font-display uppercase tracking-wider text-slate-400 mb-2">
                <span>Total Links</span>
                <Link2 size={16} className="text-warp-500" />
              </div>
              <p className="text-3xl font-display font-bold text-slate-900 leading-none">
                {totalLinks.toLocaleString()}
              </p>
              <p className="text-xs text-slate-400 mt-2">Short links in workspace</p>
            </div>

            <div className="glass-card glass-interactive p-5">
              <div className="flex items-center justify-between text-[11px] font-display uppercase tracking-wider text-slate-400 mb-2">
                <span>Active Links</span>
                <Activity size={16} className="text-emerald-500" />
              </div>
              <p className="text-3xl font-display font-bold text-emerald-600 leading-none">
                {activeLinks.toLocaleString()}
              </p>
              <p className="text-xs text-slate-400 mt-2">
                {totalLinks > 0 ? `${Math.round((activeLinks / totalLinks) * 100)}% live & routing` : "0% active"}
              </p>
            </div>

            <div className="glass-card glass-interactive p-5">
              <div className="flex items-center justify-between text-[11px] font-display uppercase tracking-wider text-slate-400 mb-2">
                <span>All-Time Clicks</span>
                <MousePointer size={16} className="text-sky-500" />
              </div>
              <p className="text-3xl font-display font-bold text-slate-900 leading-none">
                {allTimeClicks.toLocaleString()}
              </p>
              <p className="text-xs text-slate-400 mt-2">Cumulative redirects</p>
            </div>

            <div className="glass-card glass-interactive p-5">
              <div className="flex items-center justify-between text-[11px] font-display uppercase tracking-wider text-slate-400 mb-2">
                <span>Period Clicks ({days}d)</span>
                <TrendingUp size={16} className="text-warp-600" />
              </div>
              <p className="text-3xl font-display font-bold text-warp-600 leading-none">
                {periodClicks.toLocaleString()}
              </p>
              <p className="text-xs text-slate-400 mt-2">
                Peak: <span className="text-slate-700 font-semibold">{peakDay.date}</span> ({peakDay.clicks})
              </p>
            </div>
          </div>

          {/* Click Velocity Chart */}
          <div className="glass-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
                  <Calendar size={16} className="text-warp-600" />
                  Daily Click Velocity
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Aggregated daily redirect traffic over the last {days} days
                </p>
              </div>
              <span className="text-xs font-mono-custom px-3 py-1 rounded-full bg-warp-50 text-warp-600 border border-warp-200">
                {periodClicks.toLocaleString()} total in window
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="overviewGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(148,163,184,0.16)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "Space Mono" }}
                    axisLine={false}
                    tickLine={false}
                    interval={days > 14 ? 4 : 1}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "Space Mono" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="clicks"
                    stroke="#0ea5e9"
                    strokeWidth={2.5}
                    fill="url(#overviewGrad)"
                    dot={{ r: 2.5, fill: "#0ea5e9", strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: "#2563eb", stroke: "#fff", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4-Dimension Telemetry Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <BreakdownCard
              title="Devices"
              icon={Smartphone}
              items={summary?.devices}
              emptyText="No device data recorded in this period."
            />
            <BreakdownCard
              title="Operating Systems"
              icon={Monitor}
              items={summary?.operatingSystems}
              emptyText="No OS telemetry recorded in this period."
            />
            <BreakdownCard
              title="Browsers"
              icon={Compass}
              items={summary?.browsers}
              emptyText="No browser telemetry recorded in this period."
            />
            <BreakdownCard
              title="Top Referrers"
              icon={Globe}
              items={summary?.topReferrers}
              emptyText="No referrer sources recorded yet."
            />
          </div>

          {/* Top Performing Links Leaderboard */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center">
                  <Trophy size={16} className="text-amber-500" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-900">
                    Top Performing Links
                  </h3>
                  <p className="text-xs text-slate-500">
                    Inspect individual link breakdown or test live redirects
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono-custom text-slate-400">
                Top {Math.min(topLinks.length, 5)}
              </span>
            </div>

            {topLinks.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No link performance data yet.</p>
            ) : (
              <div className="divide-y divide-slate-200/70">
                {topLinks.slice(0, 5).map((link, idx) => {
                  const fullShort = resolveFullShortUrl(link.shortUrl);
                  return (
                    <div
                      key={link.id || link.shortUrl}
                      className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                    >
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-warp-50 border border-warp-200 flex items-center justify-center text-xs font-mono-custom font-bold text-warp-600 shrink-0">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-slate-800 truncate">
                              {link.title || link.shortUrl}
                            </span>
                            <a
                              href={fullShort}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-mono-custom text-warp-500 hover:text-warp-700 hover:underline transition-colors"
                            >
                              /{link.shortUrl}
                              <ExternalLink size={11} />
                            </a>
                          </div>
                          <p className="text-xs text-slate-400 truncate mt-0.5 max-w-xl">
                            {link.originalUrl}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                        <div className="text-right">
                          <p className="text-sm font-mono-custom font-bold text-slate-800">
                            {Number(link.clickCount || 0).toLocaleString()}
                          </p>
                          <p className="text-[10px] font-display uppercase tracking-wider text-slate-400">
                            clicks
                          </p>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onSelectLink?.(link)}
                        >
                          <BarChart2 size={13} />
                          Inspect
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

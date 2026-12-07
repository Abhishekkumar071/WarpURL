import { useState, useEffect, useCallback, useMemo } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import { format, subDays, startOfDay, endOfDay } from "date-fns";
import {
  X, RefreshCw, ExternalLink, TrendingUp, MousePointer,
  Calendar, BarChart2, Smartphone, Monitor, Compass, Globe,
} from "lucide-react";
import toast from "react-hot-toast";
import { urlAPI, extractShortSlug, resolveFullShortUrl } from "../../api/client";
import WarpSpinner from "./WarpSpinner";
import Button from "./Button";

const PRESETS = [
  { label: "7 Days", days: 7 },
  { label: "14 Days", days: 14 },
  { label: "30 Days", days: 30 },
];

const DIMENSION_TABS = [
  { key: "devices", label: "Devices", icon: Smartphone },
  { key: "operatingSystems", label: "OS", icon: Monitor },
  { key: "browsers", label: "Browsers", icon: Compass },
  { key: "topReferrers", label: "Referrers", icon: Globe },
];

const PIE_COLORS = ["#2563eb", "#0ea5e9", "#06b6d4", "#6366f1", "#10b981", "#f59e0b"];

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
        {payload[0].value} <span className="text-xs font-normal text-slate-400">clicks</span>
      </p>
    </div>
  );
}

export default function AnalyticsModal({ url, onClose }) {
  const [summary, setSummary] = useState(null);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState(7);
  const [activeDim, setActiveDim] = useState("devices");

  const shortCode = extractShortSlug(url?.shortUrl);
  const fullShortUrl = resolveFullShortUrl(url?.shortUrl);

  const load = useCallback(async () => {
    if (!shortCode) return;
    setLoading(true);
    try {
      const end = endOfDay(new Date());
      const start = startOfDay(subDays(new Date(), days - 1));
      const fmt = (d) => format(d, "yyyy-MM-dd'T'HH:mm:ss");

      const { data: res } = await urlAPI.getAnalyticsSummary(shortCode, {
        startDate: fmt(start),
        endDate: fmt(end),
        days,
      });

      setSummary(res);

      // Fill missing days with 0 across selected window
      const map = {};
      (res?.dailyClicks || []).forEach((r) => {
        if (r?.clickDate) map[r.clickDate] = Number(r.count || 0);
      });
      const filled = [];
      for (let i = days - 1; i >= 0; i--) {
        const d = subDays(new Date(), i);
        const key = format(d, "yyyy-MM-dd");
        filled.push({ date: format(d, "MMM d"), clicks: map[key] || 0 });
      }
      setData(filled);
    } catch (err) {
      if (!err?.isRateLimited) {
        toast.error("Failed to fetch link analytics");
      }
    } finally {
      setLoading(false);
    }
  }, [shortCode, days]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const periodClicks = data.reduce((s, d) => s + d.clicks, 0);
  const peak = data.reduce((m, d) => Math.max(m, d.clicks), 0);
  const avg = data.length ? (periodClicks / data.length).toFixed(1) : "0";
  const allTimeClicks = summary?.totalAllTimeClicks ?? url?.clickCount ?? 0;

  const statCards = [
    { icon: MousePointer, label: "Period Clicks", value: periodClicks.toLocaleString(), accent: true },
    { icon: TrendingUp, label: "All-Time Clicks", value: Number(allTimeClicks).toLocaleString() },
    { icon: Calendar, label: "Daily Avg", value: avg },
    { icon: BarChart2, label: "Peak Day", value: peak.toLocaleString() },
  ];

  const activeItems = useMemo(() => {
    const list = summary?.[activeDim] || [];
    return list.slice(0, 6).map((item, idx) => ({
      name: item.name || "Unknown",
      count: Number(item.count || 0),
      percentage: Number(item.percentage || 0),
      color: PIE_COLORS[idx % PIE_COLORS.length],
    }));
  }, [summary, activeDim]);

  const isExpired = Boolean(url?.expired);
  const isActive = (summary?.active ?? url?.active) !== false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(15,23,42,0.5)", backdropFilter: "blur(10px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl overflow-hidden border animate-scale-in"
        style={{
          background: "rgba(255,255,255,0.97)",
          backdropFilter: "blur(28px)",
          borderColor: "rgba(37,99,235,0.18)",
          boxShadow: "0 32px 80px rgba(37,99,235,0.16), 0 4px 16px rgba(15,23,42,0.08)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-7 pt-6 pb-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center p-1.5 shrink-0"
              style={{ background: "linear-gradient(135deg,#eff6ff,#dbeafe)", border: "1px solid #bfdbfe" }}
            >
              <img
                src="/images/3d/analytics-telemetry-3d.svg"
                alt="Analytics Telemetry"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-bold text-xl text-slate-900 truncate">
                  {summary?.title || url?.title || "Link Telemetry"}
                </h2>
                {isExpired ? (
                  <span className="text-[10px] font-display font-bold uppercase px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">
                    Expired
                  </span>
                ) : !isActive ? (
                  <span className="text-[10px] font-display font-bold uppercase px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 border border-amber-200">
                    Paused
                  </span>
                ) : (
                  <span className="text-[10px] font-display font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
                    Live
                  </span>
                )}
              </div>
              <a
                href={fullShortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-warp-500 font-mono-custom hover:text-warp-700 inline-flex items-center gap-1 hover:underline truncate max-w-md"
              >
                {fullShortUrl} <ExternalLink size={10} />
              </a>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors shrink-0"
          >
            <X size={14} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto flex-1">
          {/* Stat cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-7 pt-5">
            {statCards.map(({ icon: Icon, label, value, accent }) => (
              <div
                key={label}
                className="flex flex-col gap-1 p-3.5 rounded-2xl border transition-all hover:border-warp-300"
                style={{ background: "rgba(248,250,255,0.85)", borderColor: "rgba(203,213,225,0.55)" }}
              >
                <div className="flex items-center justify-between text-[10px] font-display uppercase tracking-wider text-slate-400">
                  <span>{label}</span>
                  <Icon size={12} className={accent ? "text-warp-500" : "text-slate-400"} />
                </div>
                <span className={`font-display font-bold text-2xl leading-none ${accent ? "text-warp-600" : "text-slate-800"}`}>
                  {value}
                </span>
              </div>
            ))}
          </div>

          {/* Original URL */}
          <div
            className="mx-7 mt-4 px-3.5 py-2.5 rounded-xl border flex items-center gap-2 overflow-hidden"
            style={{ background: "rgba(248,250,255,0.8)", borderColor: "rgba(203,213,225,0.5)" }}
          >
            <span className="text-[10px] text-warp-400 font-mono-custom shrink-0">↪ ORIGINAL</span>
            <span className="text-xs text-slate-500 truncate" title={url?.originalUrl}>
              {url?.originalUrl}
            </span>
          </div>

          {/* Day presets */}
          <div className="flex items-center gap-2 px-7 mt-4">
            {PRESETS.map((p) => (
              <button
                key={p.days}
                type="button"
                onClick={() => setDays(p.days)}
                className="font-display font-semibold text-[11px] uppercase tracking-wider px-3.5 py-1.5 rounded-full border transition-all duration-200"
                style={
                  days === p.days
                    ? { background: "linear-gradient(135deg,#2563eb,#0ea5e9)", color: "white", border: "none", boxShadow: "0 4px 12px rgba(37,99,235,0.3)" }
                    : { background: "rgba(248,250,255,0.8)", borderColor: "rgba(203,213,225,0.5)", color: "#64748b" }
                }
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={load}
              className={`ml-auto flex items-center gap-1.5 text-[11px] font-display font-semibold uppercase tracking-wider px-3 py-1.5 rounded-full border text-slate-500 hover:text-warp-600 hover:border-warp-300 transition-colors ${loading ? "opacity-50" : ""}`}
              disabled={loading}
            >
              <RefreshCw size={11} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>

          {/* Area Chart */}
          <div className="px-5 mt-4 h-56 flex items-center justify-center">
            {loading ? (
              <div className="flex flex-col items-center gap-3 text-slate-400 text-sm">
                <WarpSpinner size={44} /> Fetching analytics…
              </div>
            ) : data.length === 0 ? (
              <div className="flex flex-col items-center gap-2 text-slate-400">
                <span className="text-4xl">📭</span>
                <p className="text-sm">No clicks in this period</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 12, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.24} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(148,163,184,0.14)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "#94a3b8", fontFamily: "Space Mono" }}
                    interval={days > 14 ? 4 : 1}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#94a3b8", fontFamily: "Space Mono" }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="clicks"
                    stroke="#0ea5e9"
                    strokeWidth={2.5}
                    fill="url(#cg)"
                    dot={{ fill: "#0ea5e9", r: 3, strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: "#2563eb", stroke: "white", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* 4-Dimension Telemetry Tabs + Donut & Bars */}
          <div className="mx-7 mt-5 mb-6 rounded-2xl border border-slate-200/75 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <span className="text-[11px] font-display font-bold uppercase tracking-wider text-slate-500">
                Audience & Client Breakdown
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {DIMENSION_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeDim === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveDim(tab.key)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-display font-semibold uppercase tracking-wider transition-all ${
                        active
                          ? "bg-warp-600 text-white shadow-sm"
                          : "bg-white border border-slate-200 text-slate-500 hover:text-warp-600 hover:border-warp-300"
                      }`}
                    >
                      <Icon size={12} /> {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeItems.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No {DIMENSION_TABS.find((t) => t.key === activeDim)?.label.toLowerCase()} telemetry captured for this window yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-center">
                <div className="sm:col-span-2 h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={activeItems}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={36}
                        outerRadius={60}
                        paddingAngle={3}
                      >
                        {activeItems.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val, name) => [`${val} clicks`, name]}
                        contentStyle={{
                          borderRadius: "10px",
                          borderColor: "rgba(37,99,235,0.2)",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="sm:col-span-3 space-y-2.5">
                  {activeItems.map((item) => (
                    <div key={item.name}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-slate-700 font-medium truncate">{item.name}</span>
                        </div>
                        <span className="font-mono-custom text-[11px] text-slate-500 shrink-0">
                          {item.count.toLocaleString()} ({item.percentage.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200/70 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.max(item.percentage, item.count > 0 ? 4 : 0)}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2.5 px-7 py-4 border-t border-slate-100 shrink-0 bg-white/80">
          <Button variant="ghost" onClick={onClose} size="sm">Close</Button>
          <Button variant="secondary" onClick={load} loading={loading} size="sm">
            <RefreshCw size={12} /> Refresh
          </Button>
        </div>
      </div>
    </div>
  );
}

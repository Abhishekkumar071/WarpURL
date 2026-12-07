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
import TelemetryBadgeIcon from "./TelemetryBadgeIcon";
import Button from "./Button";

const PRESETS = [
  { label: "7 days", days: 7 },
  { label: "14 days", days: 14 },
  { label: "30 days", days: 30 },
];

const DIMENSION_TABS = [
  { key: "devices", label: "Devices", icon: Smartphone },
  { key: "operatingSystems", label: "OS", icon: Monitor },
  { key: "browsers", label: "Browsers", icon: Compass },
  { key: "topReferrers", label: "Referrers", icon: Globe },
];

const PIE_COLORS = ["#D95D39", "#1E3A5F", "#2D6A4F", "#B45309", "#78716C", "#9E3B1E"];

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

function buildLinkTakeaway(summary, periodClicks) {
  if (!summary || periodClicks === 0) {
    return "No visits recorded in this window yet. Share this link or its QR card to start measuring traffic.";
  }
  const topDevice = summary.devices?.[0];
  const topBrowser = summary.browsers?.[0];
  const topReferrer = summary.topReferrers?.[0];

  const parts = [];
  if (topDevice?.name) {
    parts.push(`${Math.round(topDevice.percentage || 0)}% of visits came from ${topDevice.name}`);
  }
  if (topBrowser?.name) {
    parts.push(`primarily on ${topBrowser.name}`);
  }
  if (topReferrer?.name) {
    parts.push(`with ${topReferrer.name} leading referrals`);
  }
  return parts.length ? `${parts.join(", ")}.` : `${periodClicks.toLocaleString()} visits recorded in this window.`;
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

      // Fill missing days with 0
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
    const h = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const periodClicks = data.reduce((s, d) => s + d.clicks, 0);
  const peak = data.reduce((m, d) => Math.max(m, d.clicks), 0);
  const avg = data.length ? (periodClicks / data.length).toFixed(1) : "0";
  const allTimeClicks = summary?.totalAllTimeClicks ?? url?.clickCount ?? 0;

  const statCards = [
    { icon: MousePointer, label: "Period visits", value: periodClicks.toLocaleString(), accent: true },
    { icon: TrendingUp, label: "All-time visits", value: Number(allTimeClicks).toLocaleString() },
    { icon: Calendar, label: "Daily average", value: avg },
    { icon: BarChart2, label: "Best day", value: peak.toLocaleString() },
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
  const takeaway = useMemo(() => buildLinkTakeaway(summary, periodClicks), [summary, periodClicks]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(28, 25, 23, 0.45)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-[22px] bg-white border border-paper-200 shadow-studio-modal overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-paper-200 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0 pr-3">
            <div className="w-11 h-11 rounded-xl bg-paper-50 border border-paper-200 p-1.5 flex items-center justify-center shrink-0">
              <img
                src="/images/studio/studio-insights-3d.svg"
                alt="Link insights"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-ink-900 truncate">
                {summary?.title || url?.title || `/${shortCode}`}
              </h2>
              {isExpired ? (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-red-50 text-[#B91C1C] border border-red-200">
                  Expired
                </span>
              ) : !isActive ? (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-[#B45309] border border-amber-200">
                  Paused
                </span>
              ) : (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-sage-50 text-sage-600 border border-[#C6DFD1]">
                  Live
                </span>
              )}
            </div>
              <a
                href={fullShortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono-custom text-terracotta-600 hover:text-terracotta-700 inline-flex items-center gap-1 hover:underline truncate max-w-md mt-0.5"
              >
                {fullShortUrl} <ExternalLink size={10} />
              </a>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-ink-400 hover:bg-paper-100 hover:text-ink-900 transition-colors shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">
          {/* Natural-Language Insight Summary */}
          <div className="rounded-xl bg-paper-50 border border-paper-200 px-4 py-3 text-[13px] text-ink-700 leading-relaxed">
            {takeaway}
          </div>

          {/* KPI Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {statCards.map(({ icon: Icon, label, value, accent }) => (
              <div
                key={label}
                className="flex flex-col gap-1.5 p-3.5 rounded-xl border border-paper-200 bg-paper-50/50"
              >
                <div className="flex items-center justify-between text-xs text-ink-500">
                  <span>{label}</span>
                  <Icon size={13} className={accent ? "text-terracotta-500" : "text-ink-400"} />
                </div>
                <span
                  className={`font-mono-custom font-semibold text-2xl leading-none ${
                    accent ? "text-terracotta-600" : "text-ink-900"
                  }`}
                >
                  {value}
                </span>
              </div>
            ))}
          </div>

          {/* Original URL */}
          <div className="px-3.5 py-2.5 rounded-xl border border-paper-200 bg-paper-50 flex items-center gap-2 overflow-hidden text-xs">
            <span className="font-medium text-ink-500 shrink-0">Destination</span>
            <span className="text-ink-400 shrink-0">→</span>
            <span className="text-ink-700 truncate" title={url?.originalUrl}>
              {url?.originalUrl}
            </span>
          </div>

          {/* Range Presets + Refresh */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-paper-100 border border-paper-200">
              {PRESETS.map((p) => (
                <button
                  key={p.days}
                  type="button"
                  onClick={() => setDays(p.days)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    days === p.days
                      ? "bg-white text-ink-900 shadow-sm border border-paper-200/80"
                      : "text-ink-500 hover:text-ink-900"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-paper-300 bg-white text-ink-600 hover:bg-paper-100 hover:text-ink-900 transition-colors disabled:opacity-50"
            >
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>

          {/* Area Chart */}
          <div className="h-52 flex items-center justify-center rounded-xl border border-paper-200 bg-white p-3">
            {loading ? (
              <div className="flex flex-col items-center gap-2.5 text-ink-500 text-xs">
                <WarpSpinner size={28} /> Loading visits…
              </div>
            ) : data.length === 0 ? (
              <p className="text-sm text-ink-500">No visits in this period</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="terracottaArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D95D39" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#D95D39" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="#EAE5DC" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "#78716C", fontFamily: "JetBrains Mono" }}
                    interval={days > 14 ? 4 : 1}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#78716C", fontFamily: "JetBrains Mono" }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="clicks"
                    stroke="#D95D39"
                    strokeWidth={2.2}
                    fill="url(#terracottaArea)"
                    dot={{ fill: "#D95D39", r: 2.5, strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: "#1C1917", stroke: "#FFFFFF", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* 4-Dimension Breakdown */}
          <div className="rounded-xl border border-paper-200 bg-paper-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <span className="text-xs font-semibold text-ink-900">Visitor breakdown</span>
              <div className="flex flex-wrap items-center gap-1">
                {DIMENSION_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeDim === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveDim(tab.key)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                        active
                          ? "bg-ink-900 text-white"
                          : "bg-white border border-paper-200 text-ink-600 hover:text-ink-900"
                      }`}
                    >
                      <Icon size={12} /> {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeItems.length === 0 ? (
              <div className="py-6 text-center text-xs text-ink-500">
                No {DIMENSION_TABS.find((t) => t.key === activeDim)?.label.toLowerCase()} data recorded in this period yet.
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
                        outerRadius={58}
                        paddingAngle={2}
                      >
                        {activeItems.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val, name) => [`${val} visits`, name]}
                        contentStyle={{
                          borderRadius: "10px",
                          borderColor: "#DDD6CA",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="sm:col-span-3 space-y-2">
                  {activeItems.map((item) => (
                    <div key={item.name} className="rounded-xl px-2 py-1 -mx-2 hover:bg-white transition-colors">
                      <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <TelemetryBadgeIcon name={item.name} />
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-ink-900 font-medium truncate">{item.name}</span>
                        </div>
                        <span className="font-mono-custom text-[11px] text-ink-500 shrink-0">
                          {item.count.toLocaleString()} ({item.percentage.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-paper-200 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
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
        <div className="flex justify-end gap-2.5 px-6 py-4 border-t border-paper-200 shrink-0 bg-paper-50/70">
          <Button variant="ghost" onClick={onClose} size="sm">
            Close
          </Button>
          <Button variant="secondary" onClick={load} loading={loading} size="sm">
            <RefreshCw size={12} /> Refresh
          </Button>
        </div>
      </div>
    </div>
  );
}

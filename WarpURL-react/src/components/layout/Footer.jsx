import { useEffect, useState } from "react";
import { ArrowUp, Activity, ShieldCheck, QrCode, Zap } from "lucide-react";
import { urlAPI } from "../../api/client";
import TiltCard3D from "../ui/TiltCard3D";

const FEATURES = [
  {
    img: "/images/3d/security-speed-3d.svg",
    icon: ShieldCheck,
    title: "Sub-5ms Cache & Rate Guard",
    desc: "Caffeine cache-aside redirects paired with lock-free Token Bucket rate limiting.",
  },
  {
    img: "/images/3d/qr-custom-slug-3d.svg",
    icon: QrCode,
    title: "Branded Slugs & QR Studio",
    desc: "Create custom aliases, set expiry dates, pause links, and export crisp SVG/PNG QRs.",
  },
  {
    img: "/images/3d/analytics-telemetry-3d.svg",
    icon: Zap,
    title: "Non-Blocking Telemetry",
    desc: "Async click pipeline capturing Device, OS, Browser & Referrer without slowing redirects.",
  },
];

export default function Footer({ onOpenOverview }) {
  const [apiUp, setApiUp] = useState(true);

  useEffect(() => {
    let mounted = true;
    urlAPI
      .checkHealth()
      .then((res) => {
        if (mounted) setApiUp(res.data?.status === "UP");
      })
      .catch(() => {
        if (mounted) setApiUp(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative mt-20 overflow-hidden border-t border-slate-800/80 bg-[#0f172a] text-slate-300">
      {/* Panoramic 3D Wave Backdrop */}
      <img
        src="/images/3d/footer-wave-3d.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85"
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6 pt-12 pb-8">
        {/* Interactive 3D Feature Showcase */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <TiltCard3D
                key={item.title}
                intensity={7}
                glowColor="rgba(56,189,248,0.22)"
                className="rounded-2xl border border-white/10 bg-slate-900/65 backdrop-blur-xl p-5 flex items-center gap-4 hover:border-sky-400/50 transition-colors cursor-default"
              >
                <div className="w-20 h-20 rounded-xl bg-white/95 p-1.5 shrink-0 shadow-md flex items-center justify-center">
                  <img src={item.img} alt={item.title} className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sky-400 font-display font-bold text-sm uppercase tracking-wider">
                    <Icon size={14} /> {item.title}
                  </div>
                  <p className="text-xs text-slate-300/80 mt-1 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </TiltCard3D>
            );
          })}
        </div>

        {/* Bottom Brand & Controls Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-white/10">
          <div className="flex items-center gap-3">
            <img
              src="/images/3d/warpurl-logo-3d.svg"
              alt="WarpURL Logo"
              className="w-9 h-9 object-contain transition-transform duration-300 hover:rotate-12 hover:scale-110"
            />
            <div>
              <div className="flex items-baseline gap-1">
                <span className="font-display font-bold text-lg text-white tracking-wide">WARP</span>
                <span className="font-display font-medium text-xs text-sky-400 tracking-[0.2em]">URL</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Built for speed, clarity, and reliable link analytics.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-center">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/5 text-xs">
              <Activity size={12} className={apiUp ? "text-emerald-400" : "text-amber-400"} />
              <span className={apiUp ? "text-emerald-300 font-medium" : "text-amber-300 font-medium"}>
                {apiUp ? "System Healthy" : "Backend Standby"}
              </span>
            </div>

            {onOpenOverview && (
              <button
                type="button"
                onClick={() => {
                  onOpenOverview();
                  scrollToTop();
                }}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium border border-sky-400/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 hover:border-sky-400/60 transition-all"
              >
                Analytics Overview
              </button>
            )}

            <button
              type="button"
              onClick={scrollToTop}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border border-white/15 bg-white/5 text-slate-200 hover:bg-white/15 hover:-translate-y-0.5 transition-all"
            >
              <ArrowUp size={12} /> Top
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

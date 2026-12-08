import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { urlAPI } from "../../api/client";
import TiltCard3D from "../ui/TiltCard3D";

const HIGHLIGHTS = [
  {
    img: "/images/studio/studio-speed-3d.svg",
    title: "Fast, dependable redirects",
    desc: "Custom slugs, link pausing, and scheduled expiration dates that work cleanly.",
  },
  {
    img: "/images/studio/studio-qr-3d.svg",
    title: "Share-ready QR cards",
    desc: "Switch surfaces and download crisp vector SVG or print-ready PNG QR codes.",
  },
  {
    img: "/images/studio/studio-insights-3d.svg",
    title: "Clear visitor insights",
    desc: "Follow daily traffic alongside device, browser, and referrer breakdowns.",
  },
];

export default function Footer({ onOpenOverview, onOpenLinks }) {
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
    <footer className="relative mt-16 border-t border-paper-300/80 bg-paper-100/85 overflow-hidden">
      {/* Subtle sunlit paper texture backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-35"
        style={{ backgroundImage: "url('/images/studio/hero-warm-backdrop.jpg')" }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-7">
        {/* Interactive 3D Studio Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {HIGHLIGHTS.map((item, idx) => (
            <TiltCard3D
              key={item.title}
              intensity={6}
              glowColor="rgba(217, 93, 57, 0.10)"
              className="rounded-2xl border border-paper-200 bg-white/95 p-4 flex items-center gap-4 shadow-studio hover:border-paper-300 transition-colors cursor-default"
            >
              <div className="w-20 h-16 rounded-xl bg-paper-50 border border-paper-200 p-1.5 shrink-0 flex items-center justify-center">
                <img src={item.img} alt={item.title} className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[13px] font-bold text-ink-900">{item.title}</h3>
                <p className="text-xs text-ink-500 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            </TiltCard3D>
          ))}
        </div>

        {/* Bottom Quiet Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 border-t border-paper-300/70 text-xs text-ink-500">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <img
                src="/images/studio/warpurl-mark.svg"
                alt="WarpURL"
                className="w-5 h-5 object-contain"
              />
              <span className="font-semibold text-ink-900">WarpURL</span>
            </div>
            <span className="text-paper-300">|</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  apiUp ? "bg-sage-600" : "bg-terracotta-500"
                }`}
              />
              {apiUp ? "All systems operational" : "Service unreachable"}
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-3 text-ink-500">
            <span className="inline-flex items-center gap-1">
              Press{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-paper-300 font-mono text-[11px] text-ink-700">
                /
              </kbd>{" "}
              to search
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              Press{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-paper-300 font-mono text-[11px] text-ink-700">
                c
              </kbd>{" "}
              for new link
            </span>
          </div>

          <div className="flex items-center gap-4">
            {onOpenLinks && (
              <button
                type="button"
                onClick={onOpenLinks}
                className="text-ink-600 hover:text-terracotta-600 font-medium transition-colors"
              >
                My links
              </button>
            )}
            {onOpenOverview && (
              <button
                type="button"
                onClick={onOpenOverview}
                className="text-ink-600 hover:text-terracotta-600 font-medium transition-colors"
              >
                Insights
              </button>
            )}
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-paper-300 text-ink-700 hover:border-terracotta-300 hover:text-terracotta-600 font-medium transition-colors"
            >
              Top <ArrowUp size={12} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

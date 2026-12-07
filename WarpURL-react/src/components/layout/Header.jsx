import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, ChevronDown, Link2, BarChart2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

export default function Header({ activeView = "links", onViewChange }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const dropRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const h = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const handleLogout = () => {
    logout();
    toast.success("Signed out.");
    navigate("/auth");
  };

  const initials = user?.username?.slice(0, 2).toUpperCase() || "WU";
  const isDemo = Boolean(user?.isDemo || user?.username === "demo_user");

  return (
    <header
      className="sticky top-0 z-40 border-b border-paper-200/90 transition-colors duration-200"
      style={{ background: "rgba(251, 249, 245, 0.88)", backdropFilter: "blur(16px)" }}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Interactive Logo Mark */}
        <button
          type="button"
          onClick={() => {
            if (onViewChange) onViewChange("links");
            else navigate("/dashboard");
          }}
          className="flex items-center gap-2.5 group"
        >
          <img
            src="/images/studio/warpurl-mark.svg"
            alt="WarpURL"
            className="w-8 h-8 object-contain transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3"
          />
          <span className="font-sans font-bold text-[18px] tracking-tight text-ink-900">
            Warp<span className="text-terracotta-500">URL</span>
          </span>
        </button>

        {/* Center Navigation Pills */}
        {onViewChange && (
          <nav
            className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-paper-100/90 border border-paper-200"
            aria-label="Workspace sections"
          >
            <button
              type="button"
              onClick={() => onViewChange("links")}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[13px] font-medium transition-all duration-150 ${
                activeView === "links"
                  ? "bg-white text-ink-900 shadow-sm border border-paper-200"
                  : "text-ink-600 hover:text-ink-900 hover:bg-white/50"
              }`}
            >
              <Link2 size={14} className={activeView === "links" ? "text-terracotta-500" : ""} />
              My links
            </button>
            <button
              type="button"
              onClick={() => onViewChange("overview")}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[13px] font-medium transition-all duration-150 ${
                activeView === "overview"
                  ? "bg-white text-ink-900 shadow-sm border border-paper-200"
                  : "text-ink-600 hover:text-ink-900 hover:bg-white/50"
              }`}
            >
              <BarChart2 size={14} className={activeView === "overview" ? "text-terracotta-500" : ""} />
              Insights
            </button>
          </nav>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          {isDemo && (
            <span
              title="You are exploring the shared demo sandbox"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-terracotta-200 bg-terracotta-50 text-terracotta-700 text-xs font-medium hover:bg-terracotta-100/70 transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-terracotta-500" />
              Demo Mode
            </span>
          )}

          {/* Profile Menu */}
          <div className="relative" ref={dropRef}>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-paper-300 bg-white hover:border-ink-400 hover:-translate-y-0.5 hover:shadow-studio transition-all duration-150"
            >
              <div className="w-7 h-7 rounded-full flex items-center justify-center bg-ink-900 text-white text-[11px] font-semibold">
                {initials}
              </div>
              <span className="hidden sm:block text-[13px] font-medium text-ink-700 max-w-[130px] truncate">
                {user?.username}
              </span>
              <ChevronDown
                size={13}
                className={`text-ink-400 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
              />
            </button>

            {open && (
              <div
                className="absolute right-0 top-[calc(100%+8px)] w-56 rounded-2xl overflow-hidden bg-white border border-paper-200 animate-slide-down"
                style={{ boxShadow: "0 18px 44px rgba(28,25,23,0.12)" }}
              >
                <div className="flex items-center gap-3 p-3.5 border-b border-paper-200">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center bg-ink-900 text-white text-xs font-semibold shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink-900 truncate">{user?.username}</div>
                    <div className="text-xs text-ink-500 truncate">{user?.email || "Signed in"}</div>
                  </div>
                </div>

                {onViewChange && (
                  <div className="p-1.5 border-b border-paper-200 md:hidden flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => { onViewChange("links"); setOpen(false); }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-left ${
                        activeView === "links" ? "bg-paper-100 text-ink-900" : "text-ink-600 hover:bg-paper-50"
                      }`}
                    >
                      <Link2 size={14} /> My links
                    </button>
                    <button
                      type="button"
                      onClick={() => { onViewChange("overview"); setOpen(false); }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-left ${
                        activeView === "overview" ? "bg-paper-100 text-ink-900" : "text-ink-600 hover:bg-paper-50"
                      }`}
                    >
                      <BarChart2 size={14} /> Insights
                    </button>
                  </div>
                )}

                <div className="p-1.5">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#B91C1C] hover:bg-red-50 transition-colors text-left"
                  >
                    <LogOut size={14} /> Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

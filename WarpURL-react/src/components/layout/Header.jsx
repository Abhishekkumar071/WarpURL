import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, ChevronDown, Link2, BarChart3, Sparkles } from "lucide-react";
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
    toast.success("Warped out — see you next time!", { icon: "👋" });
    navigate("/auth");
  };

  const initials = user?.username?.slice(0, 2).toUpperCase() || "WU";
  const isDemo = Boolean(user?.isDemo || user?.username === "demo_user");

  return (
    <header
      className="sticky top-0 z-50 border-b border-slate-200/70 transition-shadow duration-300"
      style={{ background: "rgba(248,250,255,0.88)", backdropFilter: "blur(20px)" }}
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
        {/* Interactive 3D Logo */}
        <button
          onClick={() => {
            if (onViewChange) onViewChange("links");
            else navigate("/dashboard");
          }}
          className="flex items-center gap-3 group"
        >
          <div className="relative w-10 h-10 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
            <img
              src="/images/3d/warpurl-logo-3d.svg"
              alt="WarpURL 3D Logo"
              className="w-10 h-10 object-contain drop-shadow-sm"
            />
          </div>
          <div className="flex items-baseline gap-0.5">
            <span className="font-display font-bold text-xl text-slate-900 tracking-wide group-hover:text-warp-600 transition-colors">
              WARP
            </span>
            <span className="font-display font-medium text-sm text-warp-500 tracking-[0.2em]">
              URL
            </span>
          </div>
        </button>

        {/* Center Navigation Switcher */}
        {onViewChange && (
          <nav
            className="hidden md:flex items-center gap-1 p-1 rounded-full border border-slate-200/80 bg-white/80 shadow-sm"
            aria-label="Workspace views"
          >
            <button
              type="button"
              onClick={() => onViewChange("links")}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                activeView === "links"
                  ? "text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-100/70"
              }`}
              style={
                activeView === "links"
                  ? { background: "linear-gradient(135deg,#2563eb,#0ea5e9)" }
                  : undefined
              }
            >
              <Link2 size={13} /> My Links
            </button>
            <button
              type="button"
              onClick={() => onViewChange("overview")}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                activeView === "overview"
                  ? "text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-100/70"
              }`}
              style={
                activeView === "overview"
                  ? { background: "linear-gradient(135deg,#2563eb,#0ea5e9)" }
                  : undefined
              }
            >
              <BarChart3 size={13} /> Analytics Overview
            </button>
          </nav>
        )}

        {/* Right */}
        <div className="flex items-center gap-2.5">
          {isDemo && (
            <div
              title="You are exploring the interactive demo sandbox"
              className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-300/80 bg-amber-50 text-amber-700 hover:bg-amber-100/80 transition-colors"
            >
              <Sparkles size={11} className="text-amber-500 animate-pulse" />
              <span className="font-display font-semibold text-[10px] uppercase tracking-wider">
                Demo Mode
              </span>
            </div>
          )}

          <div
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-transform hover:scale-105"
            style={{ background: "rgba(34,197,94,0.07)", borderColor: "rgba(34,197,94,0.25)" }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="font-display font-semibold text-[10px] uppercase tracking-wider text-green-600">
              Live
            </span>
          </div>

          {/* Profile dropdown */}
          <div className="relative" ref={dropRef}>
            <button
              onClick={() => setOpen(!open)}
              className="flex items-center gap-2 px-2 py-1.5 rounded-full border transition-all duration-200 hover:shadow-glow hover:-translate-y-0.5"
              style={{
                background: "rgba(255,255,255,0.9)",
                borderColor: "rgba(37,99,235,0.25)",
                backdropFilter: "blur(8px)",
              }}
            >
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-display font-bold"
                style={{ background: "linear-gradient(135deg,#2563eb,#0ea5e9)" }}
              >
                {initials}
              </div>
              <span className="hidden sm:block text-sm font-medium text-slate-700 pr-1">
                {user?.username}
              </span>
              <ChevronDown
                size={13}
                className={`text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
              />
            </button>

            {open && (
              <div
                className="absolute right-0 top-[calc(100%+8px)] w-56 rounded-2xl overflow-hidden border animate-slide-down"
                style={{
                  background: "rgba(255,255,255,0.97)",
                  backdropFilter: "blur(24px)",
                  borderColor: "rgba(37,99,235,0.2)",
                  boxShadow: "0 16px 48px rgba(15,23,42,0.12), 0 0 32px rgba(14,165,233,0.08)",
                }}
              >
                <div className="flex items-center gap-3 p-4 border-b border-slate-100">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-display font-bold shrink-0"
                    style={{ background: "linear-gradient(135deg,#2563eb,#0ea5e9)" }}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-800 truncate">{user?.username}</div>
                    <div className="text-xs text-slate-400 truncate">{user?.email || "Signed in"}</div>
                  </div>
                </div>

                {onViewChange && (
                  <div className="p-2 border-b border-slate-100 md:hidden flex flex-col gap-1">
                    <button
                      onClick={() => { onViewChange("links"); setOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 text-left"
                    >
                      <Link2 size={14} /> My Links
                    </button>
                    <button
                      onClick={() => { onViewChange("overview"); setOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 text-left"
                    >
                      <BarChart3 size={14} /> Analytics Overview
                    </button>
                  </div>
                )}

                <div className="p-2">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors text-left"
                  >
                    <LogOut size={14} /> Sign Out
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

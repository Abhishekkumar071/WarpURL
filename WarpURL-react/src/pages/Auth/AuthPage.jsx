import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Lock, Mail, Sparkles, AlertCircle, ShieldCheck, Zap, BarChart3 } from "lucide-react";
import toast from "react-hot-toast";
import { authAPI } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import TiltCard3D from "../../components/ui/TiltCard3D";

/* ── Validation ─────────────────────────────────────────────── */
function validateLogin({ username, password }) {
  const e = {};
  if (!username.trim()) e.username = "Username or email is required";
  if (!password)        e.password = "Password is required";
  else if (password.length < 6) e.password = "Min 6 characters";
  return e;
}

function validateRegister({ username, email, password }) {
  const e = {};
  if (!username.trim())    e.username = "Username is required";
  else if (username.trim().length < 3) e.username = "Min 3 characters";
  if (!email.trim())       e.email = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Invalid email address";
  if (!password)           e.password = "Password is required";
  else if (password.length < 6) e.password = "Min 6 characters";
  return e;
}

/* ── Floating orb ───────────────────────────────────────────── */
function Orb({ className, style }) {
  return (
    <div
      className={`absolute rounded-full pointer-events-none ${className}`}
      style={{ filter: "blur(70px)", ...style }}
    />
  );
}

/* ── Page ───────────────────────────────────────────────────── */
export default function AuthPage() {
  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");
  const [loginF, setLoginF] = useState({ username: "", password: "" });
  const [regF,   setRegF]   = useState({ username: "", email: "", password: "" });
  const { login } = useAuth();
  const navigate = useNavigate();

  const toggle = (m) => {
    setMode(m);
    setErrors({});
    setAuthError("");
  };

  /* Demo Login */
  const handleDemoLogin = async () => {
    setDemoLoading(true);
    setAuthError("");
    try {
      const { data } = await authAPI.demoLogin();
      login(data.token, {
        username: data.username || "demo_user",
        email: data.email || "demo@warpurl.com",
        isDemo: true,
      });
      toast.success("Welcome! Your demo workspace is ready ⚡", { duration: 3000 });
      navigate("/dashboard");
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to start demo session";
      setAuthError(msg);
      if (!err?.isRateLimited) {
        toast.error(msg);
      }
    } finally {
      setDemoLoading(false);
    }
  };

  /* Login */
  const handleLogin = async (e) => {
    e.preventDefault();
    const errs = validateLogin(loginF);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setAuthError("");
    setLoading(true);
    try {
      const { data } = await authAPI.login({
        username: loginF.username.trim(),
        password: loginF.password,
      });
      login(data.token, {
        username: data.username || loginF.username.trim(),
        email: data.email,
      });
      toast.success("Welcome back ⚡");
      navigate("/dashboard");
    } catch (err) {
      const msg = err.response?.data?.message || "Invalid username or password";
      setAuthError(msg);
      if (!err?.isRateLimited) {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  /* Register */
  const handleRegister = async (e) => {
    e.preventDefault();
    const errs = validateRegister(regF);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setAuthError("");
    setLoading(true);
    try {
      await authAPI.register({
        username: regF.username.trim(),
        email: regF.email.trim(),
        password: regF.password,
      });
      const { data } = await authAPI.login({
        username: regF.username.trim(),
        password: regF.password,
      });
      login(data.token, {
        username: data.username || regF.username.trim(),
        email: data.email || regF.email.trim(),
      });
      toast.success("Account created! Welcome aboard 🚀");
      navigate("/dashboard");
    } catch (err) {
      const msg = err.response?.data?.message || "Registration failed";
      setAuthError(msg);
      if (!err?.isRateLimited) {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Orbs */}
      <Orb className="w-[600px] h-[500px] -top-48 -left-24 animate-float"
        style={{ background: "radial-gradient(circle,rgba(37,99,235,0.14) 0%,transparent 70%)" }} />
      <Orb className="w-[500px] h-[400px] -bottom-32 -right-16 animate-float"
        style={{ background: "radial-gradient(circle,rgba(14,165,233,0.12) 0%,transparent 70%)", animationDelay: "3s" }} />

      {/* Main Card */}
      <div
        className="relative z-10 w-full max-w-[940px] min-h-[620px] rounded-3xl overflow-hidden flex animate-scale-in"
        style={{ boxShadow: "0 32px 80px rgba(15,23,42,0.14), 0 0 60px rgba(37,99,235,0.09)", border: "1px solid rgba(37,99,235,0.18)" }}
      >
        {/* ── Left interactive 3D brand panel ─────────────────────── */}
        <div
          className="hidden md:flex flex-col justify-between p-10 relative overflow-hidden"
          style={{
            flex: "0 0 44%",
            background: "linear-gradient(155deg,#090e1a 0%,#0f172a 45%,#1e3a8a 100%)",
          }}
        >
          <div className="absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "32px 32px" }} />
          <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full opacity-30"
            style={{ background: "radial-gradient(circle,#0ea5e9,transparent 70%)" }} />

          <div className="relative z-10 flex items-center gap-3 group">
            <img
              src="/images/3d/warpurl-logo-3d.svg"
              alt="WarpURL 3D Logo"
              className="w-12 h-12 object-contain transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6"
            />
            <div>
              <div className="font-display font-bold text-2xl text-white tracking-wider leading-none">WARP</div>
              <div className="font-display font-medium text-[11px] text-sky-400 tracking-[0.26em] mt-0.5">URL</div>
            </div>
          </div>

          {/* Interactive 3D Showcase Image */}
          <div className="relative z-10 my-4">
            <TiltCard3D
              intensity={10}
              glowColor="rgba(56,189,248,0.28)"
              className="rounded-3xl overflow-hidden border border-sky-400/20 shadow-2xl"
            >
              <img
                src="/images/3d/auth-showcase-3d.svg"
                alt="WarpURL 3D Security Showcase"
                className="w-full h-56 object-cover"
              />
            </TiltCard3D>
          </div>

          <div className="relative z-10 flex flex-col gap-4">
            <div>
              <h2 className="font-display font-bold text-2xl text-white leading-tight">
                Shorten links in a flash.{" "}
                <span className="text-sky-400">Track every click clearly.</span>
              </h2>
              <p className="text-xs text-blue-100/70 leading-relaxed mt-2">
                Custom vanity slugs, instant QR codes, and real-time device &amp; referrer analytics.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { icon: Zap, label: "<5ms Cache" },
                { icon: BarChart3, label: "Live Metrics" },
                { icon: ShieldCheck, label: "JWT + Rate Guard" },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-sky-400/40 transition-all text-center"
                >
                  <Icon size={14} className="text-sky-400" />
                  <span className="font-display text-[10px] uppercase tracking-wider text-white/80">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right form panel ──────────────────────────────── */}
        <div
          className="flex-1 flex items-center justify-center p-7 sm:p-10"
          style={{ background: "rgba(255,255,255,0.95)", backdropFilter: "blur(24px)" }}
        >
          <div className="w-full max-w-sm">
            {/* Mobile Logo */}
            <div className="flex md:hidden items-center justify-center gap-2.5 mb-6">
              <img src="/images/3d/warpurl-logo-3d.svg" alt="WarpURL" className="w-9 h-9" />
              <span className="font-display font-bold text-xl text-slate-900">WARP<span className="text-warp-500">URL</span></span>
            </div>

            {/* Mode Toggle */}
            <div className="relative flex bg-slate-100 rounded-2xl p-1 mb-6 border border-slate-200/60">
              <div
                className="absolute top-1 bottom-1 rounded-xl border border-warp-300/40"
                style={{
                  width: "calc(50% - 4px)",
                  left: mode === "login" ? 4 : "calc(50%)",
                  background: "white",
                  boxShadow: "0 2px 8px rgba(37,99,235,0.1)",
                  transition: "left 0.4s cubic-bezier(0.34,1.56,0.64,1)",
                }}
              />
              {["login", "register"].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggle(m)}
                  className={`relative z-10 flex-1 py-2.5 font-display font-semibold text-[12px] uppercase tracking-[0.08em] rounded-xl transition-colors duration-200 ${
                    mode === m ? "text-warp-700" : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  {m === "login" ? "Login" : "Register"}
                </button>
              ))}
            </div>

            {/* Inline error banner */}
            {authError && (
              <div className="mb-4 flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs animate-slide-down">
                <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-500" />
                <span>{authError}</span>
              </div>
            )}

            {/* Sliding forms */}
            <div className="overflow-hidden">
              <div
                className="flex transition-transform duration-500"
                style={{
                  width: "200%",
                  transform: mode === "register" ? "translateX(-50%)" : "translateX(0)",
                  transition: "transform 0.45s cubic-bezier(0.4,0,0.2,1)",
                }}
              >
                {/* LOGIN */}
                <form onSubmit={handleLogin} noValidate className="flex flex-col gap-3.5" style={{ width: "50%" }}>
                  <div className="mb-1">
                    <h3 className="font-display font-bold text-xl text-slate-900">Welcome back</h3>
                    <p className="text-sm text-slate-400 mt-0.5">Sign in with your username or email</p>
                  </div>
                  <Input label="Username or Email" placeholder="your_username or email" value={loginF.username}
                    onChange={(e) => setLoginF((p) => ({ ...p, username: e.target.value }))}
                    error={errors.username} icon={User} autoComplete="username" />
                  <Input label="Password" type="password" placeholder="••••••••" value={loginF.password}
                    onChange={(e) => setLoginF((p) => ({ ...p, password: e.target.value }))}
                    error={errors.password} icon={Lock} autoComplete="current-password" />
                  <Button type="submit" loading={loading} fullWidth size="lg" className="mt-1">
                    ⚡ Warp In
                  </Button>
                  <p className="text-center text-sm text-slate-400">
                    New here?{" "}
                    <button type="button" onClick={() => toggle("register")}
                      className="text-warp-600 font-medium hover:text-warp-700 underline underline-offset-2">
                      Create a free account
                    </button>
                  </p>
                </form>

                {/* REGISTER */}
                <form onSubmit={handleRegister} noValidate className="flex flex-col gap-3.5" style={{ width: "50%" }}>
                  <div className="mb-1">
                    <h3 className="font-display font-bold text-xl text-slate-900">Create account</h3>
                    <p className="text-sm text-slate-400 mt-0.5">Start shortening and tracking links in seconds</p>
                  </div>
                  <Input label="Username" placeholder="cool_username" value={regF.username}
                    onChange={(e) => setRegF((p) => ({ ...p, username: e.target.value }))}
                    error={errors.username} icon={User} autoComplete="username" />
                  <Input label="Email" type="email" placeholder="you@example.com" value={regF.email}
                    onChange={(e) => setRegF((p) => ({ ...p, email: e.target.value }))}
                    error={errors.email} icon={Mail} autoComplete="email" />
                  <Input label="Password" type="password" placeholder="min 6 characters" value={regF.password}
                    onChange={(e) => setRegF((p) => ({ ...p, password: e.target.value }))}
                    error={errors.password} icon={Lock} autoComplete="new-password" />
                  <Button type="submit" loading={loading} fullWidth size="lg" className="mt-1">
                    🚀 Launch Account
                  </Button>
                  <p className="text-center text-sm text-slate-400">
                    Already have an account?{" "}
                    <button type="button" onClick={() => toggle("login")}
                      className="text-warp-600 font-medium hover:text-warp-700 underline underline-offset-2">
                      Sign in
                    </button>
                  </p>
                </form>
              </div>
            </div>

            {/* Instant Demo User Access */}
            <div className="mt-5 pt-4 border-t border-slate-200/80">
              <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2.5">
                <span className="bg-white/90 px-2 rounded">
                  Just Exploring?
                </span>
              </div>
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={demoLoading || loading}
                className="w-full group relative flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-sm font-semibold text-emerald-700 bg-gradient-to-r from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 border border-emerald-300/80 hover:border-emerald-400 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] disabled:opacity-60"
              >
                <Sparkles className={`w-4 h-4 text-emerald-600 transition-transform ${demoLoading ? "animate-spin" : "group-hover:scale-125 group-hover:rotate-12"}`} />
                <span>{demoLoading ? "Preparing Demo Environment..." : "Explore as Demo User (1-Click)"}</span>
              </button>
              <p className="text-center text-[11px] text-slate-400 mt-2">
                Instant access • Pre-loaded with live links, QR codes &amp; analytics
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

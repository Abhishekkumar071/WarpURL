import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Lock, Mail, AlertCircle, Compass, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { authAPI } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";

function validateLogin({ username, password }) {
  const e = {};
  if (!username.trim()) e.username = "Username or email is required";
  if (!password) e.password = "Password is required";
  else if (password.length < 6) e.password = "Must be at least 6 characters";
  return e;
}

function validateRegister({ username, email, password }) {
  const e = {};
  if (!username.trim()) e.username = "Username is required";
  else if (username.trim().length < 3) e.username = "Must be at least 3 characters";
  if (!email.trim()) e.email = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Enter a valid email address";
  if (!password) e.password = "Password is required";
  else if (password.length < 6) e.password = "Must be at least 6 characters";
  return e;
}

export default function AuthPage() {
  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");
  const [loginF, setLoginF] = useState({ username: "", password: "" });
  const [regF, setRegF] = useState({ username: "", email: "", password: "" });
  const { login } = useAuth();
  const navigate = useNavigate();

  const toggle = (m) => {
    setMode(m);
    setErrors({});
    setAuthError("");
  };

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
      toast.success("Sandbox workspace ready.");
      navigate("/dashboard");
    } catch (err) {
      const msg = err.response?.data?.message || "Could not open demo workspace";
      setAuthError(msg);
      if (!err?.isRateLimited) {
        toast.error(msg);
      }
    } finally {
      setDemoLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const errs = validateLogin(loginF);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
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
      toast.success("Welcome back.");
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

  const handleRegister = async (e) => {
    e.preventDefault();
    const errs = validateRegister(regF);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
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
      toast.success("Account created.");
      navigate("/dashboard");
    } catch (err) {
      const msg = err.response?.data?.message || "Could not create account";
      setAuthError(msg);
      if (!err?.isRateLimited) {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper-50 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[960px] min-h-[600px] rounded-[24px] bg-white border border-paper-200 shadow-studio-modal overflow-hidden flex flex-col md:flex-row animate-scale-in">
        {/* Left: Editorial Studio Photograph */}
        <div className="hidden md:flex md:w-[46%] relative overflow-hidden flex-col justify-between p-8 bg-ink-900">
          <img
            src="/images/studio/auth-studio-hero.jpg"
            alt="Sunlit studio desk still life"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, rgba(28,25,23,0.82) 0%, rgba(28,25,23,0.18) 48%, rgba(28,25,23,0.28) 100%)",
            }}
          />

          {/* Top Wordmark */}
          <div className="relative z-10 flex items-center gap-2.5">
            <img
              src="/images/studio/warpurl-mark.svg"
              alt="WarpURL"
              className="w-8 h-8 object-contain"
            />
            <span className="font-sans font-bold text-lg tracking-tight text-white">
              WarpURL
            </span>
          </div>

          {/* Bottom Quiet Editorial Caption */}
          <div className="relative z-10 max-w-xs">
            <h2 className="font-editorial text-[34px] leading-[1.08] text-white font-normal">
              Short links, <em className="italic text-[#F5C6B7]">thoughtfully measured.</em>
            </h2>
            <p className="text-[13px] text-stone-200/90 leading-relaxed mt-3">
              Custom aliases, printable QR studio cards, and clear visitor insights in one calm workspace.
            </p>
          </div>
        </div>

        {/* Right: Calm Paper Form */}
        <div className="flex-1 flex items-center justify-center p-7 sm:p-11 bg-white">
          <div className="w-full max-w-[340px]">
            {/* Mobile Wordmark */}
            <div className="flex md:hidden items-center gap-2.5 mb-7">
              <img src="/images/studio/warpurl-mark.svg" alt="WarpURL" className="w-7 h-7" />
              <span className="font-sans font-bold text-lg text-ink-900">
                Warp<span className="text-terracotta-500">URL</span>
              </span>
            </div>

            {/* Segmented Mode Toggle */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-paper-100 border border-paper-200 mb-6">
              {[
                { key: "login", label: "Sign in" },
                { key: "register", label: "Create account" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => toggle(tab.key)}
                  className={`py-2 text-[13px] font-semibold rounded-lg transition-all duration-150 ${
                    mode === tab.key
                      ? "bg-white text-ink-900 shadow-sm border border-paper-200/80"
                      : "text-ink-500 hover:text-ink-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {authError && (
              <div className="mb-4 flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-red-50/90 border border-red-200 text-[#B91C1C] text-xs animate-slide-down">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {mode === "login" ? (
              <form onSubmit={handleLogin} noValidate className="flex flex-col gap-3.5">
                <div className="mb-0.5">
                  <h1 className="font-editorial text-[28px] leading-tight text-ink-900">
                    Welcome back
                  </h1>
                  <p className="text-[13px] text-ink-500 mt-0.5">
                    Sign in with your username or email address.
                  </p>
                </div>

                <Input
                  label="Username or email"
                  placeholder="name@company.com"
                  value={loginF.username}
                  onChange={(e) => setLoginF((p) => ({ ...p, username: e.target.value }))}
                  error={errors.username}
                  icon={User}
                  autoComplete="username"
                />
                <Input
                  label="Password"
                  type="password"
                  placeholder="Enter your password"
                  value={loginF.password}
                  onChange={(e) => setLoginF((p) => ({ ...p, password: e.target.value }))}
                  error={errors.password}
                  icon={Lock}
                  autoComplete="current-password"
                />

                <Button type="submit" loading={loading} fullWidth size="lg" className="mt-1">
                  Sign in <ArrowRight size={15} />
                </Button>

                <p className="text-center text-xs text-ink-500 pt-1">
                  New to WarpURL?{" "}
                  <button
                    type="button"
                    onClick={() => toggle("register")}
                    className="text-terracotta-600 font-semibold hover:text-terracotta-700 underline underline-offset-2"
                  >
                    Create an account
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleRegister} noValidate className="flex flex-col gap-3.5">
                <div className="mb-0.5">
                  <h1 className="font-editorial text-[28px] leading-tight text-ink-900">
                    Create your workspace
                  </h1>
                  <p className="text-[13px] text-ink-500 mt-0.5">
                    Start sharing branded links in seconds.
                  </p>
                </div>

                <Input
                  label="Username"
                  placeholder="alex_studio"
                  value={regF.username}
                  onChange={(e) => setRegF((p) => ({ ...p, username: e.target.value }))}
                  error={errors.username}
                  icon={User}
                  autoComplete="username"
                />
                <Input
                  label="Email"
                  type="email"
                  placeholder="alex@company.com"
                  value={regF.email}
                  onChange={(e) => setRegF((p) => ({ ...p, email: e.target.value }))}
                  error={errors.email}
                  icon={Mail}
                  autoComplete="email"
                />
                <Input
                  label="Password"
                  type="password"
                  placeholder="At least 6 characters"
                  value={regF.password}
                  onChange={(e) => setRegF((p) => ({ ...p, password: e.target.value }))}
                  error={errors.password}
                  icon={Lock}
                  autoComplete="new-password"
                />

                <Button type="submit" loading={loading} fullWidth size="lg" className="mt-1">
                  Create account <ArrowRight size={15} />
                </Button>

                <p className="text-center text-xs text-ink-500 pt-1">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => toggle("login")}
                    className="text-terracotta-600 font-semibold hover:text-terracotta-700 underline underline-offset-2"
                  >
                    Sign in
                  </button>
                </p>
              </form>
            )}

            {/* Instant Sandbox Access */}
            <div className="mt-6 pt-5 border-t border-paper-200">
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={demoLoading || loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-[13px] font-semibold text-ink-900 bg-paper-50 hover:bg-paper-100 border border-paper-300 transition-colors disabled:opacity-60"
              >
                <Compass size={15} className="text-terracotta-500" />
                <span>{demoLoading ? "Opening sandbox…" : "Try live sandbox"}</span>
              </button>
              <p className="text-center text-[11px] text-ink-400 mt-2">
                Explore pre-loaded links, QR cards, and analytics without signing up.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

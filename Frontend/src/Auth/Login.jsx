import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Headset,
  LockKeyhole,
  LogIn,
  Rocket,
  ShieldCheck,
  TrendingUp,
  UserRound,
} from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { useAuth } from "../PrivateRouter/authContext";

const benefits = [
  { icon: Rocket, label: "Innovative\nSolutions" },
  { icon: ShieldCheck, label: "Secure &\nReliable" },
  { icon: Headset, label: "24/7\nSupport" },
  { icon: TrendingUp, label: "Grow\nTogether" },
];

function Login() {
  const navigate = useNavigate();
  const { authError, loading: authLoading, login, user } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      navigate(user.role?.toLowerCase() === "admin" ? "/admin" : "/", {
        replace: true,
      });
    }
  }, [authLoading, navigate, user]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoginError("");
    setSubmitting(true);

    try {
      const loggedInUser = await login(
        { identifier: identifier.trim(), password },
        rememberMe,
      );
      navigate(loggedInUser.role?.toLowerCase() === "admin" ? "/admin" : "/", {
        replace: true,
      });
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative isolate min-h-[100svh] overflow-hidden bg-[#06143d] text-white">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{ backgroundImage: "url('/Hero/3.png')" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-[#03143b]/85 via-[#03143b]/45 to-[#06143b]/10"
      />

      <div className="mx-auto grid min-h-[100svh] max-w-[1600px] grid-cols-1 items-center gap-8 px-5 pb-12 pt-8 sm:px-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(390px,0.9fr)] lg:gap-12 lg:px-12 lg:py-12">
        <section className="order-2 mx-auto w-full max-w-2xl py-2 lg:order-1 lg:mx-0">
          <p className="mb-2 text-xl font-semibold text-white/95 sm:text-2xl">
            Welcome to
          </p>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            OZONE <span className="text-emerald-400">ENTERPRISES</span>
          </h1>
          <p className="mt-3 max-w-xl text-lg font-medium leading-snug text-blue-50/90 sm:text-2xl">
            Your Trusted Partner in
            <br className="hidden sm:block" /> Technology &amp; Business Growth
          </p>
          <div className="mt-5 h-1 w-24 rounded-full bg-emerald-400" />

          <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-3">
            {benefits.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex flex-col items-center text-center text-sm font-medium leading-tight text-white sm:text-base"
              >
                <span className="mb-2 flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/80 bg-slate-950/20 text-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.12)]">
                  <Icon aria-hidden="true" size={27} strokeWidth={2.2} />
                </span>
                <span className="whitespace-pre-line">{label}</span>
              </div>
            ))}
          </div>

          <div className="mt-7 flex items-center gap-2 text-sm font-medium text-white/95">
            <ShieldCheck aria-hidden="true" className="text-emerald-400" size={22} />
            <span>Secure</span>
            <span className="text-white/50">|</span>
            <span>Reliable</span>
            <span className="text-white/50">|</span>
            <span>Scalable</span>
          </div>
        </section>

        <section
          aria-labelledby="login-heading"
          className="order-1 mx-auto w-full max-w-[490px] rounded-[28px] border border-white/80 border-l-2 border-t-2 border-l-emerald-300 border-t-emerald-300 bg-white/[0.96] px-6 py-7 text-slate-700 shadow-[0_24px_70px_rgba(5,20,55,0.28)] backdrop-blur-xl sm:px-9 sm:py-8 lg:order-2"
        >
          <div className="mx-auto mb-2 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
            <LockKeyhole
              aria-hidden="true"
              className="text-emerald-700"
              size={42}
              strokeWidth={2.5}
            />
          </div>
          <h2
            id="login-heading"
            className="text-center text-2xl font-bold tracking-tight text-[#0b1b50] sm:text-[27px]"
          >
            Login to Your Account
          </h2>
          <p className="mt-1 text-center text-sm text-slate-600 sm:text-base">
            Access your dashboard and manage your business
          </p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="login-username"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Email Address or Username
              </label>
              <div className="relative">
                <UserRound
                  aria-hidden="true"
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600"
                  size={21}
                />
                <input
                  id="login-username"
                  type="text"
                  name="username"
                  autoComplete="username"
                  placeholder="Email Address or Username"
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  required
                  className="h-[54px] w-full rounded-xl border border-slate-300 bg-white px-4 pl-[52px] text-sm text-slate-800 outline-none transition placeholder:text-slate-500 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 sm:text-base"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <LockKeyhole
                  aria-hidden="true"
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600"
                  size={21}
                />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  className="h-[54px] w-full rounded-xl border border-slate-300 bg-white px-4 pl-[52px] pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-500 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 sm:text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" size={20} />
                  ) : (
                    <Eye aria-hidden="true" size={20} />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 text-sm">
              <label className="flex cursor-pointer items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-5 w-5 rounded border-slate-300 accent-blue-600 focus:ring-2 focus:ring-blue-500"
                />
                Remember Me
              </label>
              <button
                type="button"
                className="font-medium text-emerald-600 hover:text-emerald-700"
              >
                Forgot Password?
              </button>
            </div>

            {(loginError || authError) && (
              <p
                className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                role="alert"
              >
                {loginError || authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || authLoading}
              className="flex h-[54px] w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-base font-bold text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5 hover:from-emerald-800 hover:to-emerald-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <LogIn aria-hidden="true" size={22} strokeWidth={2.6} />
              {submitting ? "Signing in..." : "Login"}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-sm text-slate-500">
            <span className="h-px flex-1 bg-slate-200" />
            or
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            className="flex h-[50px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:text-base"
          >
            <FcGoogle aria-hidden="true" size={22} />
            Continue with Google
          </button>

          <p className="mt-4 text-center text-sm text-slate-600">
            Don&apos;t have an account?{" "}
            <a
              href="/contact"
              className="ml-1 font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Contact Us
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}

export default Login;
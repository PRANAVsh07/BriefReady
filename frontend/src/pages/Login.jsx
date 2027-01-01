
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Layers3,
  LockKeyhole,
  Mail,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.email.trim() || !form.password) {
      toast.error("Please enter your email and password.");
      return;
    }

    try {
      setSubmitting(true);

      await login({
        email: form.email.trim(),
        password: form.password,
      });

      toast.success("Welcome back!");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Login failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F3] lg:grid lg:grid-cols-2">

      {/* Left Side */}
      <div className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#292D27] p-12 text-white lg:flex xl:p-16">
        <div className="absolute -right-40 top-20 h-96 w-96 rounded-full bg-[#9BAA91]/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-[#B8A77D]/10 blur-3xl" />

        <Link to="/" className="relative flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#899783]">
            <Layers3 size={21} />
          </div>
          <span className="font-display text-xl font-extrabold">
            BriefReady<span className="text-[#B8C5AE]">.</span>
          </span>
        </Link>

        <div className="relative max-w-lg">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-[#C3D0BA]">
            <Sparkles size={24} />
          </div>

          <style>{`
            @keyframes login-card-arrive {
              from { opacity: 0; transform: translateY(22px) scale(.985); }
              to { opacity: 1; transform: translateY(0) scale(1); }
            }
            @keyframes login-glow-breathe {
              0%, 100% { opacity: .45; transform: scale(.96); }
              50% { opacity: .8; transform: scale(1.04); }
            }
            .login-panel {
              position: relative;
              isolation: isolate;
              animation: login-card-arrive .75s cubic-bezier(.2,.75,.25,1) both;
              transition: box-shadow .35s ease, transform .35s ease;
            }
            .login-panel::before {
              content: "";
              position: absolute;
              z-index: -1;
              inset: -14px;
              border-radius: 38px;
              background: radial-gradient(ellipse at 50% 45%, rgba(137,151,131,.2), rgba(213,196,154,.1) 45%, transparent 72%);
              filter: blur(18px);
              animation: login-glow-breathe 6s ease-in-out infinite;
              pointer-events: none;
            }
            .login-panel:hover {
              box-shadow: 0 30px 90px rgba(44,48,39,.10);
              transform: translateY(-3px);
            }
            .login-field {
              transition: border-color .25s ease, background .25s ease, box-shadow .25s ease, transform .25s ease;
            }
            .login-field:hover {
              border-color: #C7D0C1;
              background: #FFFFFF;
              box-shadow: 0 5px 16px rgba(80,94,72,.055);
            }
            .login-field:focus-within {
              transform: translateY(-1px);
              background: #FFFFFF;
              box-shadow: 0 0 0 4px rgba(137,151,131,.13), 0 8px 22px rgba(80,94,72,.08);
            }
            @keyframes briefready-dust {
              0%, 10% { opacity: 1; filter: blur(0); transform: translate3d(0, 0, 0) rotate(0) scale(1); color: #B8C5AE; text-shadow: 0 0 0 transparent; }
              30%, 48% { opacity: 0; filter: blur(7px); transform: translate3d(var(--dust-x), var(--dust-y), 0) rotate(var(--dust-r)) scale(.35); color: #E5D5AE; text-shadow: 0 0 18px #D5C49A; }
              72% { opacity: 0; filter: blur(4px); transform: translate3d(0, 0, 0) rotate(0) scale(.7); color: #D5C49A; }
              90%, 100% { opacity: 1; filter: blur(0); transform: translate3d(0, 0, 0) rotate(0) scale(1); color: #B8C5AE; text-shadow: 0 0 18px rgba(184,197,174,.22); }
            }
            @keyframes briefready-shimmer {
              0%, 100% { background-position: 0% 50%; }
              50% { background-position: 100% 50%; }
            }
            @keyframes briefready-orbit {
              0%, 100% { transform: translate(0, 0) scale(.75); opacity: .35; }
              50% { transform: translate(7px, -12px) scale(1.2); opacity: 1; }
            }
            .briefready-highlight {
              background: linear-gradient(100deg, #AEBDA4 10%, #F0D9A8 45%, #D5E0CC 70%, #AEBDA4 90%);
              background-size: 220% auto;
              background-clip: text;
              -webkit-background-clip: text;
              -webkit-text-fill-color: transparent;
              animation: briefready-shimmer 5s ease-in-out infinite;
            }
            .briefready-orbit {
              position: absolute;
              color: #E5D5AE;
              pointer-events: none;
              animation: briefready-orbit 3s ease-in-out infinite;
            }
            @media (prefers-reduced-motion: reduce) {
              .briefready-dust-letter, .briefready-highlight, .briefready-orbit, .login-panel { animation: none !important; }
              .login-panel::before { animation: none !important; }
              .login-panel, .login-field { transition: none !important; }
            }
          `}</style>
          <h1 className="font-display text-5xl leading-tight font-bold">
            Great projects start with{" "}
            <span className="relative inline-block whitespace-nowrap">
              <span className="briefready-orbit -right-5 -top-5 z-0" aria-hidden="true">✦</span>
              <span className="briefready-orbit -bottom-3 left-1/3 z-0 text-xs" style={{ animationDelay: "1s" }} aria-hidden="true">✧</span>
              <span
                className="relative z-10 inline-block"
                role="img"
                aria-label="clear thinking"
              >
              {Array.from("clear thinking.").map((character, index) => {
                const x = ((index * 17) % 34) - 17;
                const y = -12 - ((index * 11) % 25);
                const rotation = ((index * 13) % 70) - 35;
                return (
                  <span
                    key={index}
                    aria-hidden="true"
                    className="briefready-dust-letter inline-block text-[#B8C5AE]"
                    style={{
                      animation: "briefready-dust 6.5s ease-in-out infinite",
                      animationDelay: `${index * 38}ms`,
                      "--dust-x": `${x}px`,
                      "--dust-y": `${y}px`,
                      "--dust-r": `${rotation}deg`,
                    }}
                  >
                    {character === " " ? "\u00A0" : character}
                  </span>
                );
              })}
              </span>
            </span>
          </h1>

          <p className="mt-6 text-base leading-8 text-[#D5D8D0]">
            Transform unclear ideas into structured requirements and
            professional project briefs.
          </p>
        </div>

        <p className="relative text-xs text-[#B0B5AA]">
          © 2026 BriefReady. All rights reserved.
        </p>
      </div>

      {/* Right Side */}
      <div className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10 lg:bg-[#F8F7F3] xl:px-16">
        <div className="login-panel w-full max-w-[420px] rounded-[24px] border border-[#EAE8E1] bg-white px-5 py-7 shadow-[0_24px_80px_rgba(44,48,39,0.055)] sm:rounded-[28px] sm:px-10 sm:py-11">

          <Link
            to="/"
            className="mb-8 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[#85857D] transition hover:text-[#788873]"
          >
            <ArrowLeft size={16} />
            Back to home
          </Link>

          <div className="mb-9">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#788873]">
              Welcome back
            </p>

            <h2 className="font-display mt-3 text-2xl font-semibold sm:text-3xl tracking-[-0.035em] text-[#292B26]">
              Log in to BriefReady
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#85857D]">
              Enter your account details to continue working on your projects.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#55594F]">
                Email address
              </label>

              <div className="login-field flex items-center gap-3 rounded-xl border border-[#E5E3DB] bg-[#FCFCFA] px-4 focus-within:border-[#899783]">
                <Mail size={18} className="text-[#B0B5AA]" />

                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  className="h-12 min-w-0 w-full bg-transparent text-sm outline-none placeholder:text-[#B0B5AA]"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#55594F]">
                Password
              </label>

              <div className="login-field flex items-center gap-3 rounded-xl border border-[#E5E3DB] bg-[#FCFCFA] px-4 focus-within:border-[#899783]">
                <LockKeyhole size={18} className="text-[#B0B5AA]" />

                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-[#B0B5AA]"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="shrink-0 rounded-lg p-2 text-[#B0B5AA] transition hover:bg-[#f1f3ed] hover:text-[#55594F]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="primary-button min-h-12 w-full justify-center rounded-xl bg-[#899783] py-3.5 text-white shadow-[0_8px_18px_rgba(120,136,115,0.18)] transition hover:bg-[#74836F] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Logging in..." : "Log in to your account"}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-[#85857D]">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="font-semibold text-[#788873] underline-offset-4 hover:underline"
            >
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

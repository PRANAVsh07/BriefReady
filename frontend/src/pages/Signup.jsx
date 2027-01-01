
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
  UserRound,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

export default function Signup() {
  const navigate = useNavigate();
  const { signup } = useAuth();

  const [form, setForm] = useState({
    name: "",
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

    if (form.name.trim().length < 2) {
      toast.error("Name must contain at least 2 characters.");
      return;
    }

    if (form.password.length < 8 || form.password.length > 72) {
      toast.error("Password must be between 8 and 72 characters.");
      return;
    }

    try {
      setSubmitting(true);

      await signup({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      toast.success("Your account has been created!");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F3] lg:grid lg:grid-cols-2">

      {/* Left Side */}
      <div className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#292D27] p-12 text-white lg:flex">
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
          <style>{`
            @keyframes signup-dust {
              0%, 12% { opacity: 1; filter: blur(0); transform: translate3d(0, 0, 0) rotate(0) scale(1); color: #B8C5AE; }
              34%, 52% { opacity: 0; filter: blur(6px); transform: translate3d(var(--dust-x), var(--dust-y), 0) rotate(var(--dust-r)) scale(.35); color: #E5D5AE; }
              76% { opacity: 0; filter: blur(3px); transform: translate3d(0, 0, 0) rotate(0) scale(.7); color: #D5C49A; }
              92%, 100% { opacity: 1; filter: blur(0); transform: translate3d(0, 0, 0) rotate(0) scale(1); color: #B8C5AE; }
            }
            @media (prefers-reduced-motion: reduce) { .signup-dust-letter { animation: none !important; } }
          `}</style>
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-[#C3D0BA]">
            <Sparkles size={24} />
          </div>

          <h1 className="font-display text-5xl leading-tight font-bold">
            Turn your ideas into{" "}
            <span className="inline-block whitespace-nowrap" role="img" aria-label="actionable briefs">
              {Array.from("actionable briefs.").map((character, index) => {
                const x = ((index * 17) % 34) - 17;
                const y = -12 - ((index * 11) % 25);
                const rotation = ((index * 13) % 70) - 35;
                return (
                  <span
                    key={index}
                    aria-hidden="true"
                    className="signup-dust-letter inline-block text-[#B8C5AE]"
                    style={{
                      animation: "signup-dust 6.5s ease-in-out infinite",
                      animationDelay: index * 38 + "ms",
                      "--dust-x": x + "px",
                      "--dust-y": y + "px",
                      "--dust-r": rotation + "deg",
                    }}
                  >
                    {character === " " ? "\u00A0" : character}
                  </span>
                );
              })}
            </span>
          </h1>

          <p className="mt-6 text-base leading-8 text-[#D5D8D0]">
            Create your account and bring more clarity to every project you
            work on.
          </p>
        </div>

        <p className="relative text-xs text-[#B0B5AA]">
          © 2026 BriefReady. All rights reserved.
        </p>
      </div>

      {/* Right Side */}
      <div className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10 lg:bg-[#F8F7F3] xl:px-16">
        <div className="w-full max-w-[440px] rounded-[24px] border border-[#EAE8E1] bg-white px-5 py-7 shadow-[0_24px_80px_rgba(44,48,39,0.055)] transition duration-500 hover:-translate-y-1 hover:shadow-[0_30px_90px_rgba(44,48,39,0.10)] sm:rounded-[28px] sm:px-10 sm:py-11">

          <Link
            to="/"
            className="mb-8 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[#85857D] transition hover:text-[#788873]"
          >
            <ArrowLeft size={16} />
            Back to home
          </Link>

          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#788873]">
              Get started for free
            </p>

            <h2 className="font-display mt-3 text-2xl font-semibold sm:text-3xl tracking-[-0.035em] text-[#292B26]">
              Create your account
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#85857D]">
              Join BriefReady and start turning unclear requests into clear
              project briefs.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Name */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#55594F]">
                Full name
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-[#E5E3DB] bg-[#FCFCFA] px-4 transition duration-300 hover:border-[#C7D0C1] hover:bg-white hover:shadow-[0_5px_16px_rgba(80,94,72,0.055)] focus-within:border-[#899783] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#899783]/15">
                <UserRound size={18} className="text-[#B0B5AA]" />

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  minLength={2}
                  maxLength={80}
                  required
                  className="h-12 min-w-0 w-full bg-transparent text-sm outline-none placeholder:text-[#B0B5AA]"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-neutral-700">
                Email address
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-[#E5E3DB] bg-[#FCFCFA] px-4 transition duration-300 hover:border-[#C7D0C1] hover:bg-white hover:shadow-[0_5px_16px_rgba(80,94,72,0.055)] focus-within:border-[#899783] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#899783]/15">
                <Mail size={18} className="text-neutral-400" />

                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-[#B0B5AA]"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-neutral-700">
                Password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-[#E5E3DB] bg-[#FCFCFA] px-4 transition duration-300 hover:border-[#C7D0C1] hover:bg-white hover:shadow-[0_5px_16px_rgba(80,94,72,0.055)] focus-within:border-[#899783] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#899783]/15">
                <LockKeyhole size={18} className="shrink-0 text-[#B0B5AA]" />

                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                  className="h-12 min-w-0 w-full bg-transparent text-sm outline-none placeholder:text-[#B0B5AA]"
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

              <p className="mt-2 text-xs text-[#96968D]">
                Use between 8 and 72 characters.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="primary-button min-h-12 w-full justify-center rounded-xl bg-[#899783] py-3.5 text-white shadow-[0_8px_18px_rgba(120,136,115,0.18)] transition hover:bg-[#74836F] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Creating account..." : "Create account"}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-[#85857D]">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-[#788873] underline-offset-4 hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

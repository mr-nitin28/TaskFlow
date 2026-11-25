"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Mail, Lock, User, ArrowRight, CheckSquare, Loader2, Sparkles, LayoutDashboard, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const inputCls = "w-full rounded-xl border border-gray-200 bg-gray-50/50 py-3.5 pl-11 pr-4 text-sm font-medium text-gray-900 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 shadow-sm";
const labelCls = "block text-[13px] font-bold text-gray-700 mb-2";

interface AuthFormProps {
  mode: "login" | "signup";
}

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const { signIn, signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const isLogin = mode === "login";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (!isLogin && !trimmedName) {
      setError("Please enter your full name.");
      return;
    }
    if (!trimmedEmail) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!isLogin && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      if (isLogin) {
        await signIn(trimmedEmail, password);
        router.push("/dashboard");
      } else {
        const result = await signUp(trimmedEmail, password, trimmedName);
        if (result.needsEmailConfirmation) {
          setSuccessMessage(
            `Account created! We sent a confirmation link to ${trimmedEmail}. Please verify your email before signing in.`
          );
          setPassword("");
          return;
        }
        router.push("/dashboard");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes("Email not confirmed")) {
        setError("Please check your email and confirm your account before logging in.");
      } else if (message.includes("Invalid login credentials")) {
        setError("The email or password you entered is incorrect.");
      } else {
        setError(message || (isLogin ? "Login failed" : "Signup failed"));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white w-full overflow-hidden">
      
      {/* Left side: Form */}
      <div className="flex-1 flex flex-col relative z-10 w-full lg:max-w-[55%] xl:max-w-[50%]">
        
        {/* Floating Top Nav */}
        <div className="absolute top-0 left-0 right-0 p-6 md:p-8 flex items-center justify-between">
          <Link href="/dashboard" className="inline-flex items-center gap-2.5 no-underline group">
            <div className="flex size-10 items-center justify-center rounded-xl shadow-md shadow-emerald-600/20 bg-linear-to-br from-emerald-500 to-teal-600 text-white transition-transform group-hover:scale-105">
              <CheckSquare size={20} className="text-white" strokeWidth={2.2} />
            </div>
            <span className="text-xl font-extrabold text-gray-900 tracking-tight">TaskFlow</span>
          </Link>

          <Link 
            href="/dashboard"
            className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-gray-200 bg-white text-sm font-bold text-gray-600 hover:text-gray-900 hover:border-gray-300 hover:shadow-sm transition-all shadow-black/2"
          >
            Continue as Guest <ArrowRight size={16} />
          </Link>
        </div>

        {/* Center Form Area */}
        <div className="flex-1 flex flex-col justify-center px-6 md:px-16 lg:px-24 py-24 sm:py-32 max-w-160 w-full mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3 tracking-tight">
              {isLogin ? "Welcome back" : "Create your account"}
            </h1>
            <p className="text-[15px] text-gray-500 mb-8 font-medium">
              {isLogin ? "Enter your credentials to access your workspace." : "Sign up to start organizing your life and work seamlessly."}
            </p>

            <AnimatePresence mode="popLayout">
              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }} 
                  animate={{ opacity: 1, height: "auto" }} 
                  exit={{ opacity: 0, height: 0 }}
                  className="px-4 py-3.5 rounded-xl mb-6 text-sm font-semibold bg-red-50 text-red-700 border border-red-100 flex items-center gap-3 overflow-hidden"
                >
                  <div className="size-2 rounded-full bg-red-500 shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}
              {successMessage && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }} 
                  animate={{ opacity: 1, height: "auto" }} 
                  exit={{ opacity: 0, height: 0 }}
                  className="px-4 py-3.5 rounded-xl mb-6 text-sm font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-start gap-3 overflow-hidden"
                >
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>{successMessage}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {/* Name (signup only) */}
              <AnimatePresence>
                {!isLogin && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <label htmlFor="auth-name" className={labelCls}>Full Name</label>
                    <div className="relative">
                      <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        className={inputCls}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="John Doe"
                        required
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Email */}
              <div>
                <label htmlFor="auth-email" className={labelCls}>Email Address</label>
                <div className="relative">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    id="auth-email"
                    className={inputCls}
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="auth-password" className={labelCls}>Password</label>
                <div className="relative">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    id="auth-password"
                    className={`${inputCls} pr-11`}
                    type={showPassword ? "text" : "password"}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isLogin ? "••••••••" : "Min. 6 characters"}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded-md transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex items-center justify-center gap-2 w-full py-4 rounded-xl border-none font-bold text-[15px] text-white bg-linear-135 from-emerald-500 to-emerald-600 transition-all shadow-lg shadow-emerald-600/25 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-600/30 disabled:opacity-70 disabled:pointer-events-none relative overflow-hidden group cursor-pointer"
              >
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
                {loading ? <Loader2 size={18} className="animate-spin relative z-10" /> : null}
                <span className="relative z-10">{isLogin ? "Sign In to TaskFlow" : "Create Free Account"}</span>
              </button>
            </form>

            {/* Mobile Guest Entry */}
            <div className="mt-6 sm:hidden">
              <Link href="/dashboard" className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl border border-gray-200 bg-white font-bold text-[14px] text-gray-700 hover:bg-gray-50 transition-colors">
                <LayoutDashboard size={16} /> Explore as Guest
              </Link>
            </div>

            {/* Switch link */}
            <p className="text-center text-[14.5px] text-gray-500 mt-10 font-medium">
              {isLogin ? "Don't have an account yet? " : "Already have an account? "}
              <Link href={isLogin ? "/signup" : "/login"} className="font-bold text-emerald-600 no-underline hover:text-emerald-700 transition-colors">
                {isLogin ? "Sign up for free" : "Sign in here"}
              </Link>
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right side: Visual Hero */}
      <div className="hidden lg:flex flex-1 relative items-center justify-center p-12 overflow-hidden bg-[#0A0F1C]">
        {/* Background Gradients */}
        <div className="absolute top-0 right-0 w-200 h-200 bg-linear-to-br from-emerald-500/20 via-teal-500/10 to-transparent rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2 opacity-60 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-150 h-150 bg-linear-to-tr from-teal-600/20 to-transparent rounded-full blur-[80px] translate-y-1/2 -translate-x-1/4 opacity-50 pointer-events-none" />
        
        {/* Glassmorphic Feature Card */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="relative z-10 max-w-120 w-full rounded-[28px] border border-white/10 bg-white/6 backdrop-blur-2xl p-10 md:p-12 shadow-2xl shadow-black/60"
        >
          <div className="flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-500 to-teal-600 mb-8 shadow-lg shadow-emerald-500/30 text-white">
            <Sparkles size={26} className="text-white animate-pulse" />
          </div>
          <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6 leading-[1.2] tracking-tight">
            Supercharge your workflow and get things done.
          </h2>
          <p className="text-[16px] text-gray-300 leading-relaxed font-normal mb-10">
            TaskFlow combines your tasks, notes, and datasets into one cohesive, lightning-fast workspace designed for high performers.
          </p>
          
          <div className="flex items-center gap-4">
            <div className="flex -space-x-3">
              {[1,2,3].map((i) => (
                <div key={i} className={`size-10 rounded-full border-2 border-[#0A0F1C] ${
                  i === 1 ? 'bg-emerald-400' : i === 2 ? 'bg-amber-400' : 'bg-slate-400'
                } flex items-center justify-center shadow-sm`}>
                  <User size={16} color="#111827" strokeWidth={2.5}/>
                </div>
              ))}
            </div>
            <div className="text-sm font-semibold text-gray-200">
              Join 10,000+ professionals
            </div>
          </div>
        </motion.div>
      </div>
      
    </div>
  );
}

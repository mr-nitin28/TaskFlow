"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useAuth } from "@/context/AuthContext";
import { CloudSun, Clock, Sparkles } from "lucide-react";
import Link from "next/link";

export default function DashboardGreeting() {
  const { user } = useAuth();
  const [time, setTime] = useState(new Date());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const timer = setInterval(() => setTime(new Date()), 60000); // update every minute
    return () => clearInterval(timer);
  }, []);

  if (!mounted) {
    return (
      <div className="flex justify-between items-end mb-10 animate-pulse">
        <div className="h-20 w-80 bg-slate-200/50 rounded-2xl" />
        <div className="h-14 w-60 bg-slate-200/50 rounded-2xl hidden md:block" />
      </div>
    );
  }

  const hour = time.getHours();
  let greetingObj = { text: "Good Evening", icon: <Sparkles size={20} className="text-secondary-500" /> };
  if (hour < 12) greetingObj = { text: "Good Morning", icon: <CloudSun size={20} className="text-orange-500" /> };
  else if (hour < 18) greetingObj = { text: "Good Afternoon", icon: <CloudSun size={20} className="text-amber-500" /> };

  const displayName = user?.user_metadata?.display_name || "Guest";
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop()?.replace(/_/g, ' ') || "Local Time";
  const formattedDate = format(time, "EEEE, MMMM do");
  const formattedTime = format(time, "h:mm a");

  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 animate-[fadeInUp_0.5s_ease_0.1s_both]">
      {/* Left: Greeting */}
      <div>
        <div className="flex items-center gap-2.5 mb-1.5 text-[14px] font-bold text-slate-500 tracking-wide">
          {greetingObj.icon}
          {formattedDate}
        </div>
        <h1 className="text-[32px] md:text-[36px] font-extrabold text-[#0F172A] tracking-tight leading-tight">
          {greetingObj.text}, <span className="text-transparent bg-clip-text bg-gradient-to-r from-secondary-500 to-secondary-700">{displayName}</span>!
        </h1>
        
        {!user && (
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-4">
            <p className="text-slate-500 font-medium text-[14.5px] max-w-lg">
              Your workspace is in temporary mode. Sync your tasks across devices.
            </p>
            <Link
              href="/signup"
              className="inline-flex items-center justify-center rounded-xl bg-[#0F172A] hover:bg-slate-800 px-5 py-2.5 text-[13px] font-bold text-white no-underline shadow-md transition-colors whitespace-nowrap w-fit"
            >
              Sign Up Free
            </Link>
          </div>
        )}
      </div>

      {/* Right: Modern Compact Widgets */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Date / Time Zone Pill */}
        <div className="flex items-center gap-3.5 bg-white px-5 py-3 rounded-[18px] border border-slate-200/60 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
          <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
            <Clock size={18} className="text-slate-500" />
          </div>
          <div className="flex flex-col pr-2">
             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">{timeZone}</span>
             <span className="text-[14.5px] font-extrabold text-[#0F172A] leading-none">{formattedTime}</span>
          </div>
        </div>

        {/* Weather Mock Pill */}
        <div className="flex items-center gap-3.5 bg-gradient-to-br from-slate-50 to-white px-5 py-3 rounded-[18px] border border-slate-200 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
          <div className="bg-white p-2 rounded-xl border border-slate-100 shadow-sm relative">
             <CloudSun size={18} className="text-slate-500 relative z-10" fill="#F1F5F9" />
          </div>
          <div className="flex flex-col pr-2">
             <span className="text-[10px] font-bold text-slate-500/70 uppercase tracking-widest leading-none mb-1">Weather</span>
             <span className="text-[14.5px] font-extrabold text-slate-800 leading-none">24°C, Fair</span>
          </div>
        </div>
      </div>
    </div>
  );
}

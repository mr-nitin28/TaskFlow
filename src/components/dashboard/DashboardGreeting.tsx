"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { format } from "date-fns";
import { useAuth } from "@/context/AuthContext";
import { CloudSun, Sparkles } from "lucide-react";
import Link from "next/link";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export default function DashboardGreeting() {
  const { user } = useAuth();
  const [time, setTime] = useState(() => new Date());
  const mounted = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  if (!mounted) {
    return (
      <div className="flex justify-between items-end mb-8 animate-pulse">
        <div className="h-20 w-80 bg-[#FFF1D3]/40 rounded-3xl" />
        <div className="h-14 w-60 bg-[#FFF1D3]/40 rounded-3xl hidden md:block" />
      </div>
    );
  }

  const hour = time.getHours();
  let greetingObj = { text: "Good Evening", icon: <Sparkles size={20} className="text-[#CA5995]" /> };
  if (hour < 12) greetingObj = { text: "Good Morning", icon: <CloudSun size={20} className="text-[#FFB090]" /> };
  else if (hour < 18) greetingObj = { text: "Good Afternoon", icon: <CloudSun size={20} className="text-[#CA5995]" /> };

  const displayName = user?.user_metadata?.display_name || "Guest";
  const formattedDate = format(time, "EEEE, MMMM do");
  const formattedTime = format(time, "h:mm a");

  return (
    <div className="relative overflow-hidden bg-white rounded-3xl border border-border-default shadow-sm p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-8">
      {/* Decorative gradient background glows */}
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#5D1C6A]/10 rounded-full blur-3xl opacity-60 pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-[#CA5995]/10 rounded-full blur-3xl opacity-60 pointer-events-none" />

      {/* Left: Greeting */}
      <div className="relative z-10">
        <div className="flex items-center gap-2.5 mb-2 text-xs font-bold text-text-secondary tracking-wide uppercase">
          {greetingObj.icon}
          {formattedDate}
        </div>
        <h1 className="text-3xl md:text-4xl font-black text-[#2D0A35] tracking-tight leading-tight">
          {greetingObj.text},{" "}
          <span className="text-transparent bg-clip-text bg-linear-to-r from-[#5D1C6A] via-[#CA5995] to-[#FFB090]">
            {displayName}
          </span>
          !
        </h1>

        {!user && (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-4 bg-[#FFF1D3]/50 border border-cream-300 rounded-2xl p-4 md:w-max">
            <p className="text-[#5D1C6A] font-bold text-xs">
              Your workspace is running in local Guest Mode. Sign in to sync across devices.
            </p>
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl bg-[#5D1C6A] text-white text-xs font-bold shadow-xs hover:bg-plum-800 transition-colors text-center"
            >
              Sign In Now
            </Link>
          </div>
        )}
      </div>

      {/* Right: Digital Clock Card */}
      <div className="relative z-10 hidden sm:flex items-center gap-4 bg-surface-sunken border border-border-default rounded-2xl p-4 shadow-2xs">
        <div className="text-right">
          <div className="text-2xl font-black text-[#5D1C6A] tracking-tight">{formattedTime}</div>
          <div className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">Current Time</div>
        </div>
      </div>
    </div>
  );
}

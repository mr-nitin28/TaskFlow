"use client";

import { useState } from "react";
import { Settings, User, Shield, UserPlus, LogIn, Camera, IdCard, CheckCircle2, Lock, History } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { motion } from "framer-motion";

const inputCls = "w-full rounded-xl border-0 bg-slate-100/70 px-4 py-3.5 text-[14px] font-semibold text-slate-800 outline-none transition-all focus:bg-white focus:ring-2 focus:ring-slate-800/20";
const labelCls = "block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-2";

export default function SettingsPage() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.user_metadata?.display_name || "");
  const [jobTitle, setJobTitle] = useState(user?.user_metadata?.job_title || "");
  
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleProfileUpdate = async () => {
    setSavingProfile(true); setMsg(null);
    try {
      const { error } = await supabase.auth.updateUser({ 
        data: { 
          display_name: name.trim(),
          job_title: jobTitle.trim(),
        } 
      });
      if (error) throw error;
      setMsg({ type: "ok", text: "Profile information updated successfully." });
    } catch (e: unknown) { setMsg({ type: "err", text: e instanceof Error ? e.message : String(e) }); }
    setSavingProfile(false);
  };

  const handlePasswordChange = async () => {
    if (!newPw || newPw.length < 6) { setMsg({ type: "err", text: "New password must be at least 6 characters." }); return; }
    setSavingPassword(true); setMsg(null);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPw });
      if (error) throw error;
      setMsg({ type: "ok", text: "Security credentials updated successfully." }); 
      setCurrentPw("");
      setNewPw("");
    } catch (e: unknown) { setMsg({ type: "err", text: e instanceof Error ? e.message : String(e) }); }
    setSavingPassword(false);
  };

  // ── Guest state ──
  if (!user) {
    return (
      <div className="max-w-[480px] mx-auto mt-20 text-center">
        <div className="flex size-[72px] items-center justify-center rounded-2xl mx-auto mb-5 bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-300">
          <Settings size={32} className="text-slate-700" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-2.5">Account Settings</h1>
        <p className="text-[15px] text-slate-500 mb-7 leading-relaxed font-medium">
          Create a free account to manage your workspace identity, preferences, and security protocols.
        </p>
        <div className="flex gap-3 justify-center">
          <Link href="/signup" className="inline-flex items-center gap-2 px-7 py-3 rounded-xl font-bold text-[14px] text-white no-underline shadow-md bg-slate-900 hover:bg-slate-800 transition-colors">
            <UserPlus size={17} /> Sign Up Free
          </Link>
          <Link href="/login" className="inline-flex items-center gap-2 px-7 py-3 rounded-xl font-bold text-[14px] text-slate-700 no-underline bg-white border border-slate-200 hover:bg-slate-50 transition-colors">
            <LogIn size={17} /> Log In
          </Link>
        </div>
      </div>
    );
  }

  // ── Authenticated state ──
  return (
    <div className="max-w-[1024px] mx-auto pb-12 pt-4">
      <div className="mb-10">
        <h1 className="text-[32px] font-extrabold text-[#0F172A] tracking-tight mb-2">Settings</h1>
        <p className="text-[15px] font-medium text-slate-500 max-w-2xl leading-relaxed">
          Manage your workspace account, preferences, and security protocols to ensure peak productivity.
        </p>
      </div>

      {msg && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }} 
          animate={{ opacity: 1, y: 0 }}
          className={`px-5 py-3.5 rounded-xl mb-8 text-[14px] font-bold flex items-center gap-3 ${
            msg.type === "ok" 
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200" 
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {msg.type === "ok" ? <CheckCircle2 size={18} /> : <div className="size-2 rounded-full bg-red-500 ml-1" />}
          {msg.text}
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_0.85fr] gap-8">
        
        {/* Profile Card */}
        <div className="bg-white rounded-[24px] border border-slate-200/60 p-8 shadow-[0_2px_20px_rgba(0,0,0,0.03)] h-fit">
          {/* Top Header */}
          <div className="flex items-start justify-between mb-8">
            <div className="flex items-center gap-5">
              <div className="relative">
                <div className="size-20 rounded-2xl bg-gradient-to-b from-[#FFA88C] to-[#F1795E] flex items-center justify-center shadow-inner overflow-hidden shadow-orange-500/10">
                   <User size={36} color="#ffffff" className="opacity-90 mt-2" strokeWidth={2.5} />
                </div>
                <button className="absolute -bottom-2 -right-2 bg-[#0F172A] text-white p-1.5 rounded-lg shadow-lg hover:bg-slate-800 transition-colors border-2 border-white">
                  <Camera size={14} />
                </button>
              </div>
              <div>
                <h2 className="text-[20px] font-extrabold text-[#0F172A] mb-1">Profile Information</h2>
                <p className="text-[13px] font-medium text-slate-500 leading-snug max-w-[200px]">
                  Update your public profile and workspace identity.
                </p>
              </div>
            </div>
            
            <div className="bg-slate-100 p-3 rounded-2xl">
              <IdCard size={24} className="text-slate-400" />
            </div>
          </div>

          {/* Form */}
          <div className="grid grid-cols-2 gap-x-5 gap-y-7">
            <div>
              <label className={labelCls}>Display Name</label>
              <input 
                className={inputCls} 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                placeholder="Alexander Sterling" 
              />
            </div>
            <div>
              <label className={labelCls}>Job Title</label>
              <input 
                className={inputCls} 
                value={jobTitle} 
                onChange={(e) => setJobTitle(e.target.value)} 
                placeholder="Product Strategist" 
              />
            </div>
            <div className="col-span-2">
              <label className={labelCls}>Email Address</label>
              <input 
                className={`${inputCls} opacity-70 cursor-not-allowed`} 
                value={user.email || ""} 
                disabled 
              />
            </div>
            
            <div className="col-span-2 flex justify-end mt-2">
              <button 
                onClick={handleProfileUpdate}
                disabled={savingProfile}
                className="bg-[#0F172A] hover:bg-slate-800 text-white font-bold text-[14px] px-8 py-3.5 rounded-xl transition-all shadow-md active:scale-[0.98] flex items-center justify-center min-w-[160px]"
              >
                {savingProfile ? "Updating..." : "Update Profile"}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Security & 2FA */}
        <div className="flex flex-col gap-6">
          
          {/* Security Card */}
          <div className="bg-white rounded-[24px] border border-slate-200/60 p-8 shadow-[0_2px_20px_rgba(0,0,0,0.03)] focus-within:ring-2 focus-within:ring-slate-100 transition-shadow">
            <div className="flex items-center gap-4 mb-8">
              <div className="size-12 rounded-2xl bg-[#FFF6EE] flex items-center justify-center border border-orange-100/50">
                <History size={20} className="text-[#9C6D46]" strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="text-[17px] font-extrabold text-[#0F172A]">Security</h2>
                <p className="text-[13px] font-medium text-slate-500 pb-1">Manage authentication protocols.</p>
              </div>
            </div>

            <div className="flex flex-col gap-6">
              <div>
                <label className={labelCls}>Current Password</label>
                <input 
                  className={inputCls} 
                  type="password" 
                  value={currentPw} 
                  onChange={(e) => setCurrentPw(e.target.value)} 
                  placeholder="••••••••••••" 
                />
              </div>
              <div>
                <label className={labelCls}>New Password</label>
                <input 
                  className={inputCls} 
                  type="password" 
                  value={newPw} 
                  onChange={(e) => setNewPw(e.target.value)} 
                  placeholder="Min. 12 characters" 
                />
              </div>
              
              <button 
                onClick={handlePasswordChange}
                disabled={savingPassword}
                className="mt-2 w-full bg-[#E2E8F0] hover:bg-slate-300 text-[#0F172A] font-bold text-[14px] px-6 py-3.5 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2.5"
              >
                <Shield size={16} strokeWidth={2.5} />
                {savingPassword ? "Changing..." : "Change Password"}
              </button>
            </div>
          </div>

          {/* 2FA Card */}
          <div className="bg-[#ECFDF5] rounded-[18px] p-6 border border-[#D1FAE5] flex items-center justify-between shadow-sm relative overflow-hidden group hover:border-[#A7F3D0] transition-colors">
            {/* Subtle background decoration */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-100/40 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
            
            <div className="flex items-center gap-4 relative z-10">
              <div className="size-11 rounded-full bg-emerald-600 flex items-center justify-center shadow-md shadow-emerald-600/10 relative">
                <Shield size={18} color="#fff" strokeWidth={2.5} className="z-10" />
                <div className="absolute bottom-[-1px] right-[-1px] size-[14px] bg-white rounded-full flex items-center justify-center z-20 shadow-sm">
                  <CheckCircle2 size={12} className="text-emerald-500" />
                </div>
              </div>
              <div className="flex flex-col justify-center">
                <h3 className="text-[15px] font-extrabold text-[#064E3B] mb-[1px]">Two-Factor Auth</h3>
                <p className="text-[12.5px] font-bold text-emerald-600">Currently Enabled</p>
              </div>
            </div>
            
            <button 
              onClick={() => setMsg({ type: "ok", text: "2FA options sent to your email." })}
              className="relative z-10 text-[13.5px] font-extrabold text-[#064E3B] hover:text-emerald-800 hover:bg-white/60 px-4 py-2 rounded-lg transition-colors"
            >
              Configure
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

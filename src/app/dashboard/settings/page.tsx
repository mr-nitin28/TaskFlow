"use client";

import { useState } from "react";
import { Settings, User, Lock, Loader2, UserPlus, LogIn, Shield } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

const card = {
    background: "#ffffff", border: "1.5px solid #e5e7ee", borderRadius: 16,
    boxShadow: "0 1px 4px rgba(0,0,0,0.04), 0 4px 14px rgba(0,0,0,0.03)",
};

const inputStyle = {
    width: "100%", padding: "11px 14px", fontSize: 14, fontWeight: 450 as const,
    border: "1.5px solid #e5e7ee", borderRadius: 12, background: "#ffffff", color: "#1e2330",
    outline: "none" as const, fontFamily: "'Inter', system-ui, sans-serif",
};

export default function SettingsPage() {
    const { user } = useAuth();
    const [name, setName] = useState(user?.user_metadata?.display_name || "");
    const [newPw, setNewPw] = useState("");
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

    const handleProfileUpdate = async () => {
        setSaving(true); setMsg(null);
        try {
            const { error } = await supabase.auth.updateUser({ data: { display_name: name.trim() } });
            if (error) throw error;
            setMsg({ type: "ok", text: "Profile updated successfully!" });
        } catch (e: any) { setMsg({ type: "err", text: e.message }); }
        setSaving(false);
    };

    const handlePasswordChange = async () => {
        if (!newPw || newPw.length < 6) { setMsg({ type: "err", text: "Password must be at least 6 characters" }); return; }
        setSaving(true); setMsg(null);
        try {
            const { error } = await supabase.auth.updateUser({ password: newPw });
            if (error) throw error;
            setMsg({ type: "ok", text: "Password changed successfully!" }); setNewPw("");
        } catch (e: any) { setMsg({ type: "err", text: e.message }); }
        setSaving(false);
    };

    if (!user) {
        return (
            <div style={{ maxWidth: 480, margin: "80px auto", textAlign: "center" as const }}>
                <div style={{
                    width: 72, height: 72, borderRadius: 20, margin: "0 auto 20px",
                    background: "linear-gradient(135deg, #eef2ff, #f3eeff)", border: "1.5px solid #d8d5f0",
                    display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                    <Settings size={32} color="#4f6ef7" />
                </div>
                <h1 style={{ fontSize: 24, fontWeight: 800, color: "#1e2330", marginBottom: 10 }}>Account Settings</h1>
                <p style={{ fontSize: 15, color: "#6b7280", marginBottom: 28, lineHeight: 1.65 }}>
                    Create a free account to manage your profile, change your password, and save work permanently.
                </p>
                <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
                    <Link href="/signup" style={{
                        display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 28px", borderRadius: 12,
                        fontWeight: 700, fontSize: 15, color: "#fff", textDecoration: "none",
                        background: "linear-gradient(135deg, #4f6ef7, #6366f1)", boxShadow: "0 4px 14px rgba(79,110,247,0.35)",
                    }}><UserPlus size={17} /> Sign Up Free</Link>
                    <Link href="/login" style={{
                        display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 28px", borderRadius: 12,
                        fontWeight: 600, fontSize: 15, color: "#5a6170", textDecoration: "none",
                        background: "#fff", border: "1.5px solid #e5e7ee",
                    }}><LogIn size={17} /> Log In</Link>
                </div>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: 620, margin: "0 auto" }}>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: "#1e2330", letterSpacing: "-0.02em", marginBottom: 6 }}>Settings</h1>
            <p style={{ fontSize: 14, color: "#8b919e", marginBottom: 28 }}>Manage your profile and security</p>

            {msg && (
                <div style={{
                    padding: "12px 18px", borderRadius: 12, marginBottom: 20, fontSize: 14, fontWeight: 600,
                    background: msg.type === "ok" ? "#f0fdf4" : "#fef2f2",
                    color: msg.type === "ok" ? "#16a34a" : "#ef4444",
                    border: `1.5px solid ${msg.type === "ok" ? "#bbf7d0" : "#fecaca"}`,
                }}>{msg.text}</div>
            )}

            {/* Profile */}
            <div style={{ ...card, padding: 26, marginBottom: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 22 }}>
                    <div style={{
                        width: 42, height: 42, borderRadius: 12,
                        background: "linear-gradient(135deg, #4f6ef7 0%, #6366f1 100%)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        boxShadow: "0 3px 10px rgba(79,110,247,0.3)",
                    }}>
                        <User size={20} color="#fff" />
                    </div>
                    <h2 style={{ fontSize: 18, fontWeight: 700, color: "#1e2330" }}>Profile</h2>
                </div>
                <div style={{ display: "grid", gap: 16 }}>
                    <div>
                        <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 6 }}>Display Name</label>
                        <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
                    </div>
                    <div>
                        <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 6 }}>Email</label>
                        <input style={{ ...inputStyle, background: "#f7f8fb", color: "#8b919e" }} value={user.email || ""} disabled />
                    </div>
                    <button onClick={handleProfileUpdate} disabled={saving} style={{
                        display: "inline-flex", alignItems: "center", gap: 7, padding: "10px 20px", borderRadius: 10,
                        border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13,
                        background: "linear-gradient(135deg, #4f6ef7, #6366f1)", color: "#fff",
                        boxShadow: "0 3px 10px rgba(79,110,247,0.25)", alignSelf: "flex-start" as const,
                        fontFamily: "'Inter', sans-serif", opacity: saving ? 0.7 : 1,
                    }}>
                        {saving ? "Saving..." : "Update Profile"}
                    </button>
                </div>
            </div>

            {/* Security */}
            <div style={{ ...card, padding: 26 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 22 }}>
                    <div style={{
                        width: 42, height: 42, borderRadius: 12,
                        background: "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        boxShadow: "0 3px 10px rgba(245,158,11,0.3)",
                    }}>
                        <Shield size={20} color="#fff" />
                    </div>
                    <h2 style={{ fontSize: 18, fontWeight: 700, color: "#1e2330" }}>Security</h2>
                </div>
                <div style={{ display: "grid", gap: 16 }}>
                    <div>
                        <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 6 }}>New Password</label>
                        <input style={inputStyle} type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="Min 6 characters" />
                    </div>
                    <button onClick={handlePasswordChange} disabled={saving} style={{
                        display: "inline-flex", alignItems: "center", gap: 7, padding: "10px 20px", borderRadius: 10,
                        border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13,
                        background: "linear-gradient(135deg, #f59e0b, #f97316)", color: "#fff",
                        boxShadow: "0 3px 10px rgba(245,158,11,0.25)", alignSelf: "flex-start" as const,
                        fontFamily: "'Inter', sans-serif", opacity: saving ? 0.7 : 1,
                    }}>
                        {saving ? "Changing..." : "Change Password"}
                    </button>
                </div>
            </div>
        </div>
    );
}

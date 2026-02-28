"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { UserPlus, Mail, Lock, User, Loader2, ArrowLeft, CheckSquare, Check } from "lucide-react";

const card = {
    background: "#ffffff", border: "1.5px solid #e5e7ee", borderRadius: 20,
    boxShadow: "0 2px 8px rgba(0,0,0,0.04), 0 8px 32px rgba(0,0,0,0.06)",
};
const inputStyle = {
    width: "100%", padding: "12px 14px 12px 42px", fontSize: 14, fontWeight: 450 as const,
    border: "1.5px solid #e5e7ee", borderRadius: 12, background: "#ffffff", color: "#1e2330",
    outline: "none" as const, fontFamily: "'Inter', system-ui, sans-serif",
};

export default function SignupPage() {
    const router = useRouter();
    const { signUp } = useAuth();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password.length < 6) { setError("Password must be at least 6 characters"); return; }
        setLoading(true); setError("");
        try { await signUp(email, password, name.trim()); setSuccess(true); }
        catch (err: any) { setError(err.message || "Signup failed"); }
        setLoading(false);
    };

    if (success) {
        return (
            <div style={{
                minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
                background: "linear-gradient(160deg, #eef2ff 0%, #f0f2f8 40%, #f5f0ff 100%)", padding: 24,
            }}>
                <div style={{ ...card, maxWidth: 420, width: "100%", padding: "40px 32px", textAlign: "center" as const }}>
                    <div style={{
                        width: 64, height: 64, borderRadius: 18, margin: "0 auto 18px",
                        background: "linear-gradient(135deg, #22c55e, #16a34a)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        boxShadow: "0 5px 18px rgba(34,197,94,0.35)",
                    }}>
                        <Check size={28} color="#fff" />
                    </div>
                    <h1 style={{ fontSize: 22, fontWeight: 800, color: "#1e2330", marginBottom: 10 }}>Check your email!</h1>
                    <p style={{ fontSize: 15, color: "#6b7280", lineHeight: 1.65, marginBottom: 24 }}>
                        We sent a confirmation link to <strong style={{ color: "#1e2330" }}>{email}</strong>. Click it to activate your account.
                    </p>
                    <Link href="/login" style={{
                        display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
                        width: "100%", padding: "13px 0", borderRadius: 12, fontWeight: 700, fontSize: 15,
                        background: "linear-gradient(135deg, #4f6ef7, #6366f1)", color: "#fff", textDecoration: "none",
                        boxShadow: "0 5px 18px rgba(79,110,247,0.35)",
                    }}>Go to Login</Link>
                </div>
            </div>
        );
    }

    return (
        <div style={{
            minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
            background: "linear-gradient(160deg, #eef2ff 0%, #f0f2f8 40%, #f5f0ff 100%)", padding: 24,
        }}>
            <div style={{ width: "100%", maxWidth: 420 }}>
                {/* Logo */}
                <div style={{ textAlign: "center" as const, marginBottom: 32 }}>
                    <Link href="/dashboard" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 11 }}>
                        <div style={{
                            width: 46, height: 46, borderRadius: 14,
                            background: "linear-gradient(135deg, #4f6ef7, #a855f7)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            boxShadow: "0 5px 18px rgba(79,110,247,0.35)",
                        }}>
                            <CheckSquare size={22} color="#fff" />
                        </div>
                        <span style={{ fontSize: 24, fontWeight: 800, color: "#1e2330", letterSpacing: "-0.02em" }}>TaskFlow</span>
                    </Link>
                </div>

                {/* Card */}
                <div style={{ ...card, padding: "32px 28px" }}>
                    <h1 style={{ fontSize: 22, fontWeight: 800, color: "#1e2330", marginBottom: 6 }}>Create your account</h1>
                    <p style={{ fontSize: 14, color: "#8b919e", marginBottom: 26 }}>Sign up to save your tasks and notes</p>

                    {error && (
                        <div style={{ padding: "12px 16px", borderRadius: 12, marginBottom: 18, fontSize: 14, fontWeight: 600, background: "#fef2f2", color: "#ef4444", border: "1.5px solid #fecaca" }}>{error}</div>
                    )}

                    <form onSubmit={handleSubmit} style={{ display: "grid", gap: 16 }}>
                        <div>
                            <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 7 }}>Full Name</label>
                            <div style={{ position: "relative" }}>
                                <User size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                                <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="John Doe" required />
                            </div>
                        </div>
                        <div>
                            <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 7 }}>Email</label>
                            <div style={{ position: "relative" }}>
                                <Mail size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                                <input style={inputStyle} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@example.com" required />
                            </div>
                        </div>
                        <div>
                            <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 7 }}>Password</label>
                            <div style={{ position: "relative" }}>
                                <Lock size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                                <input style={inputStyle} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 6 characters" required />
                            </div>
                        </div>
                        <button type="submit" disabled={loading} style={{
                            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                            width: "100%", padding: "13px 0", borderRadius: 12, border: "none", cursor: "pointer",
                            fontWeight: 700, fontSize: 15, fontFamily: "'Inter', sans-serif",
                            background: "linear-gradient(135deg, #4f6ef7, #6366f1)", color: "#fff",
                            boxShadow: "0 5px 18px rgba(79,110,247,0.35)", marginTop: 4,
                            opacity: loading ? 0.7 : 1,
                        }}>
                            {loading ? <Loader2 size={17} style={{ animation: "spin 0.7s linear infinite" }} /> : <UserPlus size={17} />} Create Account
                        </button>
                        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                    </form>

                    <p style={{ textAlign: "center" as const, fontSize: 14, color: "#8b919e", marginTop: 22 }}>
                        Already have an account?{" "}
                        <Link href="/login" style={{ color: "#4f6ef7", fontWeight: 700, textDecoration: "none" }}>Sign in</Link>
                    </p>
                </div>

                <p style={{ textAlign: "center" as const, marginTop: 18 }}>
                    <Link href="/dashboard" style={{ fontSize: 13, color: "#8b919e", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <ArrowLeft size={14} /> Back to Dashboard
                    </Link>
                </p>
            </div>
        </div>
    );
}

import { useState, useEffect } from "react";
import { Credential } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { Save, ExternalLink, Copy, Eye, EyeOff, Hash, User, Link as LinkIcon, ShieldCheck } from "lucide-react";
import { encryptData, decryptData } from "@/lib/encryption";
import { NOTE_COLORS } from "@/lib/constants";

interface CredentialDetailPanelProps {
    credential: Credential | null;
    onUpdate: (id: string, updates: Partial<Credential>) => void;
    onClose: () => void;
}

export default function CredentialDetailPanel({ credential, onUpdate, onClose }: CredentialDetailPanelProps) {
    const { user } = useAuth();
    const secretKey = user?.id || "guest-secret-key";

    const [platform, setPlatform] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [url, setUrl] = useState("");
    const [color, setColor] = useState("#10B981");
    
    const [showPassword, setShowPassword] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    /* eslint-disable react-hooks/set-state-in-effect */
    useEffect(() => {
        if (credential) {
            setPlatform(credential.platform || "");
            setUsername(credential.username || "");
            setUrl(credential.url || "");
            setColor(credential.color || "#10B981");
            
            // Decrypt password
            if (credential.encryptedPassword) {
                const decrypted = decryptData(credential.encryptedPassword, secretKey);
                setPassword(decrypted);
                // Also update the local state memory to allow the card to have `rawPassword` copied easily if needed
                // though the card uses it from the context if we pass it, but context only stores encrypted.
            } else if (credential.rawPassword) {
                setPassword(credential.rawPassword);
            } else {
                setPassword("");
            }
        }
    }, [credential, secretKey]);
    /* eslint-enable react-hooks/set-state-in-effect */

    const handleSave = () => {
        if (!credential) return;
        setIsSaving(true);
        
        const encrypted = password ? encryptData(password, secretKey) : "";

        onUpdate(credential.id, {
            platform,
            username,
            url,
            color,
            encryptedPassword: encrypted,
            rawPassword: password // We store this on the object just for the client session to copy easily
        });
        
        setTimeout(() => setIsSaving(false), 500);
    };

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
    };

    if (!credential) return null;

    return (
        <div className="h-full bg-[#111827] rounded-3xl border border-gray-800/50 shadow-2xl flex flex-col overflow-hidden relative">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 bg-[#161d2d] border-b border-gray-800/50">
                <div className="flex items-center gap-4">
                    <div 
                        className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg"
                        style={{ backgroundColor: color }}
                    >
                        <ShieldCheck className="w-6 h-6 text-white/90 drop-shadow" />
                    </div>
                    <div>
                        <input
                            type="text"
                            value={platform}
                            onChange={(e) => setPlatform(e.target.value)}
                            placeholder="Platform Name (e.g. Google)"
                            className="bg-transparent text-xl font-bold text-white placeholder-gray-500 outline-none w-full"
                        />
                        <p className="text-xs text-secondary-500 font-medium tracking-wide mt-1 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-secondary-500 animate-pulse" />
                            END-TO-END ENCRYPTED
                        </p>
                    </div>
                </div>
                
                <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-4 py-2 bg-secondary-500/10 hover:bg-secondary-500/20 text-secondary-400 rounded-xl font-medium transition-colors border border-secondary-500/20"
                >
                    <Save className="w-4 h-4" />
                    {isSaving ? "Saving..." : "Save"}
                </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                
                {/* Username */}
                <div className="space-y-2">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                        <User className="w-3.5 h-3.5" /> Username / Email
                    </label>
                    <div className="flex items-center gap-3">
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="user@example.com"
                            className="flex-1 bg-[#1a2333] border border-gray-800 rounded-xl px-4 py-3 text-white outline-none focus:border-secondary-500/50 focus:ring-1 focus:ring-secondary-500/50 transition-all"
                        />
                        <button 
                            onClick={() => handleCopy(username)}
                            className="p-3 bg-[#1a2333] hover:bg-gray-800 border border-gray-800 rounded-xl text-gray-400 hover:text-white transition-colors"
                        >
                            <Copy className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Password */}
                <div className="space-y-2">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                        <Hash className="w-3.5 h-3.5" /> Password
                    </label>
                    <div className="flex items-center gap-3">
                        <div className="relative flex-1">
                            <input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••••••"
                                className="w-full bg-[#1a2333] border border-gray-800 rounded-xl pl-4 pr-12 py-3 text-white outline-none focus:border-secondary-500/50 focus:ring-1 focus:ring-secondary-500/50 transition-all font-mono"
                            />
                            <button
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-white transition-colors"
                            >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                        <button 
                            onClick={() => handleCopy(password)}
                            className="p-3 bg-[#1a2333] hover:bg-gray-800 border border-gray-800 rounded-xl text-gray-400 hover:text-white transition-colors"
                        >
                            <Copy className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* URL */}
                <div className="space-y-2">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                        <LinkIcon className="w-3.5 h-3.5" /> Login URL
                    </label>
                    <div className="flex items-center gap-3">
                        <input
                            type="url"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="https://console.aws.amazon.com"
                            className="flex-1 bg-[#1a2333] border border-gray-800 rounded-xl px-4 py-3 text-secondary-400 outline-none focus:border-secondary-500/50 focus:ring-1 focus:ring-secondary-500/50 transition-all font-mono text-sm"
                        />
                        {url && (
                            <a 
                                href={url.startsWith('http') ? url : `https://${url}`}
                                target="_blank"
                                rel="noreferrer"
                                className="p-3 bg-secondary-500/10 hover:bg-secondary-500/20 text-secondary-500 border border-secondary-500/20 rounded-xl transition-colors"
                            >
                                <ExternalLink className="w-4 h-4" />
                            </a>
                        )}
                    </div>
                </div>

                {/* Color Selector */}
                <div className="pt-4 border-t border-gray-800/50">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 block">
                        Identifier Color
                    </label>
                    <div className="flex gap-3 flex-wrap">
                        {NOTE_COLORS.map((c) => (
                            <button
                                key={c.value}
                                onClick={() => setColor(c.value)}
                                className={`w-8 h-8 rounded-full transition-all border-2 ${
                                    color === c.value
                                        ? "border-secondary-500 scale-110 shadow-lg"
                                        : "border-transparent hover:scale-105"
                                }`}
                                style={{ backgroundColor: c.value }}
                                title={c.label}
                            />
                        ))}
                    </div>
                </div>
            </div>
            
        </div>
    );
}

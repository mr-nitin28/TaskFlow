"use client";

import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import { RefreshCw, Copy, Check, Settings2 } from "lucide-react";

interface PasswordGeneratorProps {
    onAccept: (password: string) => void;
}

const CHAR_SETS = {
    uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lowercase: "abcdefghijklmnopqrstuvwxyz",
    numbers: "0123456789",
    symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?",
};

function generatePassword(length: number, options: { uppercase: boolean; lowercase: boolean; numbers: boolean; symbols: boolean }): string {
    let chars = "";
    if (options.uppercase) chars += CHAR_SETS.uppercase;
    if (options.lowercase) chars += CHAR_SETS.lowercase;
    if (options.numbers) chars += CHAR_SETS.numbers;
    if (options.symbols) chars += CHAR_SETS.symbols;

    if (!chars) chars = CHAR_SETS.lowercase + CHAR_SETS.numbers;

    const array = new Uint32Array(length);
    crypto.getRandomValues(array);
    return Array.from(array, (v) => chars[v % chars.length]).join("");
}

export default function PasswordGenerator({ onAccept }: PasswordGeneratorProps) {
    const [length, setLength] = useState(16);
    const [options, setOptions] = useState({ uppercase: true, lowercase: true, numbers: true, symbols: true });
    const [generated, setGenerated] = useState(() => generatePassword(16, { uppercase: true, lowercase: true, numbers: true, symbols: true }));
    const [copied, setCopied] = useState(false);
    const [showSettings, setShowSettings] = useState(false);

    const regenerate = useCallback(() => {
        setGenerated(generatePassword(length, options));
        setCopied(false);
    }, [length, options]);

    const handleCopy = () => {
        navigator.clipboard.writeText(generated);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    const handleUse = () => {
        onAccept(generated);
    };

    return (
        <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
        >
            <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 space-y-3">
                {/* Generated Password Display */}
                <div className="flex items-center gap-2">
                    <div className="flex-1 bg-white border border-gray-200 rounded-lg px-3 py-2.5 font-mono text-sm text-primary-800 tracking-wide select-all overflow-x-auto whitespace-nowrap">
                        {generated}
                    </div>
                    <button
                        type="button"
                        onClick={regenerate}
                        className="p-2.5 rounded-lg bg-white border border-gray-200 text-gray-500 hover:text-primary-800 hover:border-gray-300 transition-colors"
                        title="Regenerate"
                    >
                        <RefreshCw className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="p-2.5 rounded-lg bg-white border border-gray-200 text-gray-500 hover:text-primary-800 hover:border-gray-300 transition-colors"
                        title="Copy"
                    >
                        {copied ? <Check className="w-4 h-4 text-secondary-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                </div>

                {/* Length Slider */}
                <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-gray-500 min-w-[52px]">Length: {length}</span>
                    <input
                        type="range"
                        min={8}
                        max={32}
                        value={length}
                        onChange={(e) => {
                            const val = parseInt(e.target.value);
                            setLength(val);
                            setGenerated(generatePassword(val, options));
                        }}
                        className="flex-1 h-1.5 accent-secondary-600 cursor-pointer"
                    />
                </div>

                {/* Settings Toggle */}
                <div className="flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => setShowSettings(!showSettings)}
                        className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <Settings2 className="w-3.5 h-3.5" />
                        {showSettings ? "Hide" : "Options"}
                    </button>

                    <button
                        type="button"
                        onClick={handleUse}
                        className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-secondary-600 hover:bg-secondary-700 text-white transition-colors shadow-sm"
                    >
                        Use This Password
                    </button>
                </div>

                {/* Options */}
                {showSettings && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="grid grid-cols-2 gap-2 pt-1"
                    >
                        {(Object.keys(options) as Array<keyof typeof options>).map((key) => (
                            <label key={key} className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={options[key]}
                                    onChange={() => {
                                        const next = { ...options, [key]: !options[key] };
                                        setOptions(next);
                                        setGenerated(generatePassword(length, next));
                                    }}
                                    className="w-3.5 h-3.5 rounded accent-secondary-600"
                                />
                                <span className="text-xs text-gray-600 capitalize">{key}</span>
                            </label>
                        ))}
                    </motion.div>
                )}
            </div>
        </motion.div>
    );
}

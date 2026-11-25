"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, MessageSquare, Send, ArrowLeft, LifeBuoy, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

interface SupportTicket {
  id: string;
  created_at: string;
  uid: string;
  email: string;
  issue: string;
  status: "pending" | "in-progress" | "resolved" | string;
}

export default function HelpPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user, loading } = useAuth();
  
  const [email, setEmail] = useState("");
  const [issue, setIssue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  useEffect(() => {
    if (user?.email) {
      setEmail(user.email);
    }
  }, [user]);

  const fetchTickets = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("support_tickets")
      .select("*")
      .eq("uid", user.id)
      .order("created_at", { ascending: false });
    if (data && !error) {
      setTickets(data);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchTickets();
    }
  }, [user, fetchTickets]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !issue.trim() || !user) return;

    setIsLoading(true);

    try {
      const { error } = await supabase
        .from("support_tickets")
        .insert([{ email: email.trim(), issue: issue.trim(), uid: user.id }]);

      if (error) throw error;

      setIsSuccess(true);
      toast("Support ticket submitted successfully!", "success");
      
      await fetchTickets();
      
      // Reset after a delay so they can submit again
      setTimeout(() => {
        setIsSuccess(false);
        setIssue("");
      }, 3000);
      
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      toast(message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#0b1021] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-secondary-500" />
      </div>
    );
  }

  // --- Auth Block ---
  if (!user) {
    return (
      <div className="min-h-dvh bg-[#0b1021] flex flex-col items-center justify-center p-4">
        <motion.div 
           initial={{ opacity: 0, scale: 0.95 }} 
           animate={{ opacity: 1, scale: 1 }}
           className="bg-[#131a2b] border border-[#1a1f32] rounded-3xl p-10 shadow-2xl max-w-md w-full text-center space-y-6"
        >
          <div className="w-16 h-16 bg-primary-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-primary-500" />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Sign In Required</h2>
          <p className="text-gray-400 text-sm">You must be logged in to access the Help & Support center or submit a ticket.</p>
          <div className="pt-4 flex flex-col gap-3">
             <Link href="/login" className="w-full py-3 rounded-xl bg-secondary-500 hover:bg-secondary-600 text-white font-bold text-sm transition-colors shadow-lg shadow-secondary-500/20 block cursor-pointer">
               Sign In Now
             </Link>
             <button onClick={() => router.back()} className="w-full py-3 rounded-xl bg-transparent border border-gray-800 hover:bg-[#1a1f32] text-gray-300 font-bold text-sm transition-colors cursor-pointer">
               Go Back
             </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#0b1021] flex flex-col items-center py-10 px-4 sm:px-6 selection:bg-secondary-500/30 overflow-y-auto">
      <div className="w-full max-w-4xl space-y-6">
        {/* Header / Back */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex items-center w-full"
        >
          <button 
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium text-sm">Return to Dashboard</span>
          </button>
        </motion.div>

        {/* Main Grid: Form card left, History right (if desktop) or stacked */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            
            {/* Form Column */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="md:col-span-3 bg-[#131a2b] border border-[#1a1f32] rounded-3xl p-8 shadow-2xl relative overflow-hidden"
            >
              {/* gradient decor */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-secondary-500/5 rounded-full blur-[80px] -z-10 translate-x-1/3 -translate-y-1/3 pointer-events-none" />
              
              <div className="flex items-center gap-4 mb-8">
                <div className="size-12 rounded-2xl bg-linear-to-br from-secondary-500 to-secondary-600 flex items-center justify-center shadow-lg shadow-secondary-500/20 shrink-0">
                  <LifeBuoy className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white tracking-tight">Submit Issue</h1>
                  <p className="text-gray-400 text-sm mt-0.5">Let us know what&apos;s wrong.</p>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {!isSuccess ? (
                  <motion.form 
                    key="form"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="space-y-6"
                    onSubmit={handleSubmit}
                  >
                    <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-gray-300 ml-1">Email Address</label>
                        <div className="relative rounded-xl focus-within:ring-2 focus-within:ring-secondary-500 focus-within:border-secondary-500 border border-[#252d43] transition-all bg-[#1c2333]">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-500">
                                <Mail className="h-5 w-5" />
                            </div>
                            <input
                                type="email"
                                required
                                disabled={isLoading || !!user?.email}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@email.com"
                                className="w-full pl-12 pr-4 py-3.5 bg-transparent border-none focus:outline-none focus:ring-0 text-white placeholder-gray-500 font-medium text-sm disabled:opacity-60"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-gray-300 ml-1">Issue Description</label>
                        <div className="relative rounded-xl focus-within:ring-2 focus-within:ring-secondary-500 focus-within:border-secondary-500 border border-[#252d43] transition-all bg-[#1c2333]">
                            <div className="absolute top-3.5 left-0 pl-4 pointer-events-none text-gray-500">
                                <MessageSquare className="h-5 w-5" />
                            </div>
                            <textarea
                                required
                                disabled={isLoading}
                                value={issue}
                                onChange={(e) => setIssue(e.target.value)}
                                placeholder="Describe your problem here..."
                                rows={5}
                                className="w-full pl-12 pr-4 py-3.5 min-h-35 bg-transparent border-none focus:outline-none focus:ring-0 text-white placeholder-gray-500 resize-none font-medium text-sm disabled:opacity-60 leading-relaxed"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading || !email || !issue}
                        className="w-full relative group overflow-hidden bg-white hover:bg-gray-50 text-[#0b1021] font-bold py-3.5 rounded-xl transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100 flex items-center justify-center gap-2 mt-6 shadow-xl shadow-white/5 cursor-pointer"
                    >
                        <span className="relative z-10 flex items-center gap-2">
                            {isLoading ? (
                                <svg className="animate-spin h-5 w-5 text-[#0b1021]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : (
                                <Send className="w-5 h-5 group-hover:-translate-y-1 group-hover:translate-x-1 transition-transform" />
                            )}
                            {isLoading ? "Submitting..." : "Submit Ticket"}
                        </span>
                    </button>
                  </motion.form>
                ) : (
                  <motion.div 
                    key="success"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center justify-center py-12 text-center space-y-3"
                  >
                    <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mb-1">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                    </div>
                    <h3 className="text-xl font-bold text-white tracking-tight">Issue Received</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">
                      Your ticket has been logged and appears in your history. We will review it shortly.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* History Column */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="md:col-span-2 bg-[#131a2b] border border-[#1a1f32] rounded-3xl p-6 shadow-2xl flex flex-col h-125 md:h-auto overflow-hidden"
            >
               <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2 shrink-0">
                 <Clock className="w-4.5 h-4.5 text-secondary-500" />
                 Your Tickets
               </h2>
               
               <div className="flex-1 overflow-y-auto pr-2 space-y-3 scrollbar-none w-full">
                  {tickets.length === 0 ? (
                    <div className="text-center py-10">
                       <p className="text-gray-500 text-sm font-medium">No previous tickets.<br/>You&apos;re all set!</p>
                    </div>
                  ) : (
                    tickets.map(ticket => (
                      <div key={ticket.id} className="p-4 rounded-2xl bg-[#1c2333] border border-[#252d43] flex flex-col gap-2.5 transition-all hover:border-gray-700">
                         <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-gray-500">
                              {new Date(ticket.created_at).toLocaleDateString()}
                            </span>
                            <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full border flex items-center gap-1.5 ${
                                ticket.status === 'resolved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                ticket.status === 'in-progress' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                                'bg-secondary-500/10 text-secondary-400 border-secondary-500/20'
                            }`}>
                               <span className={`w-1.5 h-1.5 rounded-full ${
                                  ticket.status === 'resolved' ? 'bg-emerald-500' :
                                  ticket.status === 'in-progress' ? 'bg-blue-500' :
                                  'bg-secondary-500' 
                               }`} />
                               {ticket.status}
                            </span>
                         </div>
                         <p className="text-sm text-gray-300 font-medium line-clamp-3 leading-relaxed">
                            {ticket.issue}
                         </p>
                      </div>
                    ))
                  )}
               </div>
            </motion.div>

        </div>
      </div>
    </div>
  );
}

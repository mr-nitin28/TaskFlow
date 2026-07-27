"use client";

import React, { useState } from "react";
import PageHeader from "@/components/ui/PageHeader";
import GuestBanner from "@/components/ui/GuestBanner";
import { useAuth } from "@/context/AuthContext";
import { Users, BarChart3 } from "lucide-react";
import TeamManager from "@/components/teams/TeamManager";
import TeamReports from "@/components/teams/TeamReports";
import { motion } from "framer-motion";

export default function TeamsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"manage" | "reports">("manage");

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PageHeader
        title="Team Workspace"
        subtitle="Collaborate with team members, assign tasks, and track real-time workload reports."
        icon={<Users size={20} className="text-white" />}
        iconGradient="linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)"
      />

      {!user && (
        <GuestBanner accentColor="#8B5CF6" />
      )}

      {/* Tabs Switcher */}
      <div className="flex border-b border-border-default pb-px gap-4">
        <button
          onClick={() => setActiveTab("manage")}
          className={`relative pb-3 text-sm font-bold transition-colors cursor-pointer ${
            activeTab === "manage" ? "text-text-primary" : "text-text-muted hover:text-text-primary"
          }`}
        >
          <span className="flex items-center gap-2">
            <Users size={16} /> Manage Teams
          </span>
          {activeTab === "manage" && (
            <motion.div
              layoutId="activeTabUnderline"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-secondary-500"
            />
          )}
        </button>
        <button
          onClick={() => setActiveTab("reports")}
          className={`relative pb-3 text-sm font-bold transition-colors cursor-pointer ${
            activeTab === "reports" ? "text-text-primary" : "text-text-muted hover:text-text-primary"
          }`}
        >
          <span className="flex items-center gap-2">
            <BarChart3 size={16} /> Workload & Reports
          </span>
          {activeTab === "reports" && (
            <motion.div
              layoutId="activeTabUnderline"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-secondary-500"
            />
          )}
        </button>
      </div>

      {/* Tab Contents */}
      <div className="pt-2">
        {activeTab === "manage" ? <TeamManager /> : <TeamReports />}
      </div>
    </div>
  );
}

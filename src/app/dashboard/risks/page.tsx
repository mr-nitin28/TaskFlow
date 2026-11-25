"use client";

import React, { Suspense } from "react";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import PageHeader from "@/components/ui/PageHeader";
import GuestBanner from "@/components/ui/GuestBanner";
import Loader from "@/components/ui/Loader";
import RisksWorkspace from "@/components/risks/RisksWorkspace";

function StandaloneRisksContent() {
  const { user } = useAuth();
  const { loading } = useData();

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-8">
      {!user && <GuestBanner />}

      <PageHeader
        icon={<ShieldAlert size={20} className="text-white" />}
        iconGradient="linear-gradient(135deg, #2D0A35, #5D1C6A)"
        title="Risk Desk"
        subtitle="Threat & Governance Console — quantify likelihood × impact scores across projects, monitor overdue reviews, and trace mitigations."
        className="mb-2 md:mb-4"
      />

      {loading ? (
        <div className="flex items-center justify-center min-h-[45vh]">
          <Loader />
        </div>
      ) : (
        <RisksWorkspace />
      )}
    </div>
  );
}

export default function RisksPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader />
        </div>
      }
    >
      <StandaloneRisksContent />
    </Suspense>
  );
}

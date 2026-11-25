"use client";

import React, { Suspense, useState } from "react";
import { Bug, Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import PageHeader from "@/components/ui/PageHeader";
import GuestBanner from "@/components/ui/GuestBanner";
import Button from "@/components/ui/Button";
import Loader from "@/components/ui/Loader";
import BugsWorkspace from "@/components/bugs/BugsWorkspace";

function StandaloneBugsContent() {
  const { user } = useAuth();
  const { loading } = useData();
  const [createTriggerCount, setCreateTriggerCount] = useState(0);

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-8">
      {!user && <GuestBanner />}

      <PageHeader
        icon={<Bug size={20} className="text-white" />}
        iconGradient="linear-gradient(135deg, #CA5995, #E11D48)"
        title="Bug Reports"
        subtitle="Defect Triage Studio — isolate production regressions, attach reality-checker logs or screenshots, and orchestrate fix tasks."
        className="mb-2 md:mb-4"
        action={
          <Button
            onClick={() => setCreateTriggerCount((c) => c + 1)}
            className="bg-rose-600 hover:bg-rose-700 text-white shadow-md w-full md:w-auto"
          >
            <Plus size={16} /> Report Bug
          </Button>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center min-h-[45vh]">
          <Loader />
        </div>
      ) : (
        <BugsWorkspace
          showCreateTrigger={false}
          externalCreateTriggerCount={createTriggerCount}
        />
      )}
    </div>
  );
}

export default function BugsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader />
        </div>
      }
    >
      <StandaloneBugsContent />
    </Suspense>
  );
}

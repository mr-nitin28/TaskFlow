"use client";

import React, { Suspense, useState } from "react";
import { ClipboardCheck, Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import PageHeader from "@/components/ui/PageHeader";
import GuestBanner from "@/components/ui/GuestBanner";
import Button from "@/components/ui/Button";
import Loader from "@/components/ui/Loader";
import TestCasesWorkspace from "@/components/test-cases/TestCasesWorkspace";

function StandaloneTestCasesContent() {
  const { user } = useAuth();
  const { loading } = useData();
  const [createTriggerCount, setCreateTriggerCount] = useState(0);

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-8">
      {!user && <GuestBanner />}

      <PageHeader
        icon={<ClipboardCheck size={20} className="text-white" />}
        iconGradient="linear-gradient(135deg, #5D1C6A, #CA5995)"
        title="Test Cases"
        subtitle="QA Execution Studio — author structured verification scenarios, capture immutable run snapshots, and escalate failures."
        className="mb-2 md:mb-4"
        action={
          <Button
            onClick={() => setCreateTriggerCount((c) => c + 1)}
            className="bg-[#5D1C6A] hover:bg-plum-800 text-white shadow-md w-full md:w-auto"
          >
            <Plus size={16} /> New Test Case
          </Button>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center min-h-[45vh]">
          <Loader />
        </div>
      ) : (
        <TestCasesWorkspace
          showCreateTrigger={false}
          externalCreateTriggerCount={createTriggerCount}
        />
      )}
    </div>
  );
}

export default function TestCasesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader />
        </div>
      }
    >
      <StandaloneTestCasesContent />
    </Suspense>
  );
}

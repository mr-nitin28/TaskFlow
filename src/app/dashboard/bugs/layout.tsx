import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bug Reports · Defect Triage Studio | TaskFlow",
  description:
    "Manage open defects across your workspace, inspect reality-checker logs and screenshots, and triage engineering fix tasks.",
};

export default function BugsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

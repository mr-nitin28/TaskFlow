import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Test Cases · QA Execution Studio | TaskFlow",
  description:
    "Author structured QA verification scenarios, track suite pass coverage, capture immutable test run snapshots, and escalate failures into Bug Reports.",
};

export default function TestCasesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

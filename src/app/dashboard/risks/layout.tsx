import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Risk Desk · Threat & Governance Console | TaskFlow",
  description:
    "Quantify project threats with calibrated 5x5 likelihood-by-impact heatmaps, monitor review accountability, and export risk registers.",
};

export default function RisksLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

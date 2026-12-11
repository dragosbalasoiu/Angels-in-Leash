import { ShieldAlert, ShieldCheck } from "lucide-react";
import type { Integrity } from "@/convex/lib/contracts.ts";
import StatusBadge from "@/components/status-badge.tsx";

/** Signed contracts show whether the stored hash still matches the content. */
export default function IntegrityBadge({ integrity }: { integrity: Integrity }) {
  if (integrity === "valid") {
    return (
      <StatusBadge tone="ok">
        <ShieldCheck className="size-3.5" aria-hidden />
        Integritate verificată
      </StatusBadge>
    );
  }
  if (integrity === "modificat") {
    return (
      <StatusBadge tone="alert">
        <ShieldAlert className="size-3.5" aria-hidden />
        Conținut modificat după semnare
      </StatusBadge>
    );
  }
  if (integrity === "importat") return <StatusBadge tone="neutral">Semnat în sistemul vechi</StatusBadge>;
  return null;
}

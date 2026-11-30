import { brand } from "@/content/brand";
import type { CapabilityBasis, ContentStatus } from "@/content/types";

interface DraftBadgeProps {
  status: ContentStatus;
  basis?: CapabilityBasis;
  className?: string;
}

/**
 * Distinguishes proposed capabilities from demonstrated experience, and marks
 * content that has not yet been approved for publication.
 */
export function DraftBadge({ status, basis, className = "" }: DraftBadgeProps) {
  const showDraft = brand.showDraftLabels && status === "draft";
  if (!showDraft && !basis) return null;
  return (
    <span className={`inline-flex flex-wrap items-center gap-2 ${className}`}>
      {basis && (
        <span className="meta rounded-full border border-line px-2 py-1 text-silver">
          {basis === "proposed" ? "Proposed capability" : "Demonstrated experience"}
        </span>
      )}
      {showDraft && (
        <span className="meta rounded-full border border-gold/30 px-2 py-1 text-gold/80">
          Draft for approval
        </span>
      )}
    </span>
  );
}

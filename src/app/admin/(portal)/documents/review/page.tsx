import { Suspense } from "react";
import { ReviewPage } from "@/components/admin/ReviewPage";

export default function AdminReviewPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading document</p>}>
      <ReviewPage />
    </Suspense>
  );
}

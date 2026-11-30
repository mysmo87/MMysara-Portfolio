"use client";

import { useSearchParams } from "next/navigation";
import { AdvisorChat } from "./AdvisorChat";

/** Full-screen advisor; reads optional ?solution= context from the URL. */
export function AdvisorFullScreen({ solutionNames }: { solutionNames: Record<string, string> }) {
  const params = useSearchParams();
  const slug = params.get("solution");
  const context = slug && solutionNames[slug] ? { slug, name: solutionNames[slug] } : undefined;
  return <AdvisorChat variant="full" context={context} autoFocus />;
}

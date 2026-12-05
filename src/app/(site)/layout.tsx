import { AdvisorLauncher } from "@/components/advisor/AdvisorLauncher";
import { CinematicBackdrop } from "@/components/shell/CinematicBackdrop";
import { NewsTicker } from "@/components/shell/NewsTicker";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { features } from "@/content/features";

/** Public website chrome: cinematic backdrop, news ticker, header and (when switched on) the advisor launcher. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <CinematicBackdrop />
      <div className="relative z-10 flex min-h-dvh flex-col">
        {/* The news ticker is always the topmost element, above the header. */}
        <div className="sticky top-0 z-40">
          <NewsTicker />
          <SiteHeader />
        </div>
        <main id="main" className="relative flex flex-1 flex-col">
          {children}
        </main>
      </div>
      {features.aiAdvisor && <AdvisorLauncher />}
    </>
  );
}

/**
 * Phase switches for visitor-facing features.
 *
 * Switching a feature off hides it from visitors: its menu entry, links, tabs
 * and buttons disappear, its page returns "not found", and (for the advisor)
 * the public API stops answering. Nothing is deleted. The code, content,
 * administration portal, knowledge base and tests all stay in place, so
 * setting a switch back to `true` restores every entry point as it was.
 */
export const features = {
  /** 07 Execution Strategy: the /execution-strategy page and its menu entry. Hidden. */
  executionStrategy: false,
  /** 08 Build Your AI Strategy: the /build-your-strategy page and its menu entry. Hidden for phase 1. */
  strategyBuilder: false,
  /**
   * 09 Ask My AI Advisor: the /advisor page, its menu entry, the floating
   * advisor button, the "Ask My AI Advisor" tab on solution pages, the
   * contact page card and the public /api/advisor endpoint. Hidden for phase 1.
   */
  aiAdvisor: false,
};

export type FeatureId = keyof typeof features;

export const isFeatureEnabled = (id: FeatureId): boolean => features[id];

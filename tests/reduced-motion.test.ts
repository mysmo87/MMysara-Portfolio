import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Guards the rule in src/lib/reduced-motion.ts: the server cannot know a
 * visitor's motion setting, so anything rendered must not depend on motion's
 * useReducedMotion() (it differs between server and first client render).
 * Breaking this made React rebuild pages on the client and crashed them for
 * visitors who reduce motion.
 */
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

const direct = walk("src")
  .filter((f) => f.endsWith(".tsx"))
  .filter((f) => /const reduce = useReducedMotion\(\)/.test(readFileSync(f, "utf8")));

describe("reduced motion", () => {
  it("finds the components that read motion's hook directly", () => {
    expect(direct.length).toBeGreaterThan(5);
  });

  it.each(direct)("%s renders the same markup on server and client", (file) => {
    const src = readFileSync(file, "utf8");
    // A different element or branch for reduced motion.
    expect(src).not.toMatch(/if\s*\(\s*reduce\s*\)/);
    // Dropping animation props, which removes the server's inline start styles.
    expect(src).not.toMatch(/reduce\s*\?\s*\{\s*\}/);
    // Classes or conditional elements that depend on the setting.
    expect(src).not.toMatch(/className=\{[^}]*\breduce\b/);
    expect(src).not.toMatch(/\breduce\s*&&|!reduce\s*&&/);
  });

  it("keeps the page wrapper and reveal blocks on one element", () => {
    for (const file of ["src/app/(site)/template.tsx", "src/components/ui/Reveal.tsx"]) {
      const src = readFileSync(file, "utf8");
      expect(src.match(/return\s*\(/g)).toHaveLength(1);
      expect(src).toMatch(/transition=\{reduce \? \{ duration: 0 \}/);
    }
  });
});

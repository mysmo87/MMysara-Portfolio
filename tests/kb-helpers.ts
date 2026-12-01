import { randomBytes } from "node:crypto";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/** Configures an isolated knowledge base (in-memory databases, temp storage). */
export async function setupKb(overrides: Partial<Record<"private" | "index", string | null>> = { private: null, index: null }) {
  const key = () => randomBytes(32).toString("base64");
  process.env.KB_ENCRYPTION_KEY = key();
  process.env.KB_FINGERPRINT_KEY = key();
  process.env.ADMIN_SESSION_SECRET = key();
  process.env.KB_DATA_DIR = mkdtempSync(path.join(os.tmpdir(), "kb-test-"));
  process.env.ADVISOR_PROVIDER = "none";
  const { configureTestDatabases } = await import("@/server/kb/db");
  await configureTestDatabases(overrides);
}

export const actor = { id: "test-admin", email: "admin@example.local", role: "admin" };

/** Fictional identifiers planted in the synthetic samples. */
export const PLANTED = [
  "Valoria National Police", "VNP", "Valoria", "Daniel Okafor", "Okafor", "Layla Haddad", "SILVERHAWK", "Kestrel Systems Integration",
  "RFP-2025-0412", "4,850,000", "VAL-SQL-PRD-02", "10.24.8.17", "vnp.internal", "valoria-police.example", "555 0142",
  "DEMO-NOT-A-REAL-PASSWORD", "Port Meridian Immigration Authority", "PMIA", "Samuel Reyes", "BLUE HARBOR", "Tidewater Analytics",
  "ITT-PM-2024-118", "12.4 million", "192.168.30.21", "pmia-ml01", "Civic Resilience", "Eastmarch", "Mariam Al Sayegh",
  "LEDGERLIGHT", "Orchid Data Partners", "640,000", "civicresilience.example", "7946 0958", "Northwind Civil Defence",
  "RAINSHIELD", "Helena Varga", "172.16.40.5", "nwcd-gis01", "Harbor City Constabulary", "Tomas Lindqvist",
  "شرطة فالوريا", "أوكافور", "الصقر الفضي",
];

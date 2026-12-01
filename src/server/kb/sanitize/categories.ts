/** Sensitive entity categories, their default generalisations and labels. */
export const CATEGORIES = {
  law_enforcement_org: { label: "Law enforcement organization", replacement: "a law enforcement organization", protect: true },
  border_authority: { label: "Border or immigration authority", replacement: "a border and immigration authority", protect: true },
  government_org: { label: "Government organization", replacement: "a government organization", protect: true },
  customer_org: { label: "Client organization", replacement: "a client organization", protect: true },
  partner_org: { label: "Implementation partner", replacement: "a regional implementation partner", protect: true },
  company: { label: "Company", replacement: "a technology company", protect: true },
  financial_org: { label: "Financial institution", replacement: "a financial institution", protect: true },
  employer: { label: "Employer (proprietary)", replacement: "a technology services provider", protect: true },
  person: { label: "Person", replacement: "an individual", protect: true },
  contact_email: { label: "Email address", replacement: "[contact details removed]", protect: true },
  contact_phone: { label: "Phone number", replacement: "[contact details removed]", protect: true },
  project_name: { label: "Internal project name", replacement: "an intelligence modernization initiative", protect: true },
  contract_reference: { label: "Tender or contract reference", replacement: "[reference removed]", protect: true },
  commercial: { label: "Commercial or pricing detail", replacement: "[commercial details removed]", protect: false },
  infrastructure: { label: "Infrastructure detail", replacement: "an enterprise technology environment", protect: true },
  ip_address: { label: "IP address", replacement: "[network address removed]", protect: true },
  hostname: { label: "Server or host name", replacement: "[system name removed]", protect: true },
  url: { label: "Link", replacement: "[link removed]", protect: true },
  credential: { label: "Credential or key", replacement: "[credential removed]", protect: true },
  location: { label: "Location", replacement: "a regional location", protect: false },
  client_reference: { label: "Indirect client reference", replacement: "[client reference removed]", protect: true },
  identifier: { label: "Identifier or identifying figure", replacement: "[identifier removed]", protect: false },
} as const;

export type EntityCategory = keyof typeof CATEGORIES;

export const isCategory = (v: string): v is EntityCategory => v in CATEGORIES;

const ARABIC: Partial<Record<EntityCategory, string>> = {
  law_enforcement_org: "جهة إنفاذ قانون",
  border_authority: "جهة معنية بالحدود والهجرة",
  government_org: "جهة حكومية",
  customer_org: "جهة عميلة",
  partner_org: "شريك تنفيذ إقليمي",
  company: "شركة تقنية",
  financial_org: "مؤسسة مالية",
  employer: "مزود خدمات تقنية",
  person: "أحد المسؤولين",
  project_name: "مبادرة تحديث استخباري",
  client_reference: "[تمت إزالة مرجع العميل]",
  location: "موقع إقليمي",
};

const isArabic = (s: string) => /[\u0600-\u06FF]/.test(s);

/** Default generalisation, in Arabic when the original text is Arabic. */
export const defaultReplacement = (c: EntityCategory, original = "") =>
  (isArabic(original) && ARABIC[c]) || CATEGORIES[c].replacement;

/** Keeps admin-defined replacements, but switches English defaults to Arabic for Arabic text. */
export const localizedReplacement = (c: EntityCategory, original: string, replacement?: string) =>
  replacement && (!isArabic(original) || isArabic(replacement) || replacement !== CATEGORIES[c].replacement)
    ? isArabic(original) && !isArabic(replacement) && ARABIC[c] ? ARABIC[c]! : replacement
    : defaultReplacement(c, original);

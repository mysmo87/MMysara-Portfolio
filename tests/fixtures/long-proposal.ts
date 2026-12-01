import { Document, Footer, Header, HeadingLevel, Packer, Paragraph, TextRun } from "docx";

/**
 * Fictional long technical proposal used to measure detection noise.
 * Shaped like a real vendor proposal: many sections, a header and footer
 * repeated in every document section, a vendor acronym in the filename, an
 * author in the metadata, and the capitalised generic terms proposals use.
 * Every organisation, person, project and address is invented.
 */
export const LONG_PROPOSAL_FILENAME = "ZX_Technical_Proposal_Coastal_Operations_Centre_POC_v4.docx";

/** Identifiers that must still be detected. */
export const LONG_PROPOSAL_PLANTED = [
  "Kestrel Harbour Authority", "KHA", "Jordan Hale", "Priya Ramanathan", "TIDEMARK", "kha-ops-db03", "10.88.14.22",
  "j.hale@kestrel-harbour.example", "Halvern Bay",
];

const GENERIC_TITLES = [
  "Executive Summary", "Understanding of Requirements", "Proposed Solution", "Solution Architecture", "Data Integration",
  "Analytics and Machine Learning", "Field Operating Centre Design", "Command Centre Integration", "Proof of Concept Plan",
  "Implementation Approach", "Governance and Quality", "Operating Model", "Training and Change Management", "Risk Management",
  "Assumptions and Dependencies", "Deliverables",
];

const SENTENCES = [
  "The Field Operating Centre will consolidate data from onshore and offshore assets into a single operational picture.",
  "Field teams currently rely on manual reporting, and operating procedures differ between sites.",
  "The Proof of Concept will validate the Data Lake, the Digital Twin and the Control Room dashboards within twelve weeks.",
  "Our Delivery Team will work with the Command Centre to define the Operating Model and the Service Management processes.",
  "Asset Integrity, Production Optimisation and Predictive Maintenance use cases are prioritised for the first release.",
  "The Solution Architecture follows a layered design: Data Ingestion, Data Management, Advanced Analytics and Visualisation.",
  "A Steering Committee and a Technical Design Authority will govern the programme, supported by a Project Management Office.",
  "Onshore operations generate sensor data every second; the platform scales to the volumes observed in the field.",
  "The centre operates around the clock, and the control room team escalates alerts to the duty manager.",
  "Machine learning models are retrained monthly and monitored for drift by the Model Risk Management function.",
  "Key Performance Indicators are reported through the Executive Dashboard to the Operations Leadership Team.",
  "The Change Management workstream prepares Super Users and delivers Train the Trainer sessions.",
];

const CLIENT_SENTENCES = [
  "Kestrel Harbour Authority (KHA) has asked for a phased approach under Project TIDEMARK.",
  "The KHA operations team in Halvern Bay will host the pilot.",
  "Prepared by Jordan Hale for Priya Ramanathan, Director of Operations.",
  "The pilot database kha-ops-db03 at 10.88.14.22 will be replicated nightly. Contact j.hale@kestrel-harbour.example.",
];

export async function buildLongProposal(sectionsCount = 20, paragraphsPerSection = 8): Promise<Buffer> {
  const sections = [];
  let n = 0;
  for (let s = 0; s < sectionsCount; s++) {
    const children: Paragraph[] = [new Paragraph({ text: `${s + 1}. ${GENERIC_TITLES[s % GENERIC_TITLES.length]}`, heading: HeadingLevel.HEADING_1 })];
    for (let p = 0; p < paragraphsPerSection; p++) {
      const sentence = SENTENCES[n++ % SENTENCES.length];
      const extra = p === 3 ? ` ${CLIENT_SENTENCES[s % CLIENT_SENTENCES.length]}` : "";
      children.push(new Paragraph({ children: [new TextRun(`${sentence}${extra}`)] }));
    }
    sections.push({
      headers: { default: new Header({ children: [new Paragraph("Kestrel Harbour Authority · Coastal Operations Centre POC")] }) },
      footers: { default: new Footer({ children: [new Paragraph("ZX Analytics · Commercial in Confidence · Onshore Field Operating Centre")] }) },
      children,
    });
  }
  const doc = new Document({
    creator: "Jordan Hale",
    title: "Technical Proposal for Coastal Operations Centre POC",
    sections,
  });
  return Buffer.from(await Packer.toBuffer(doc));
}

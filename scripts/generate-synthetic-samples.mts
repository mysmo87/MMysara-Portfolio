/**
 * Generates FICTIONAL documents for demonstrating and testing the knowledge
 * base pipeline. Every organization, person, project, reference, address and
 * figure below is invented. Do not replace with real documents.
 *
 * Run: npm run kb:samples   (writes samples/synthetic/)
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { AlignmentType, Document, ExternalHyperlink, Footer, Header, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from "docx";
import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts } from "pdf-lib";
import PptxGenJS from "pptxgenjs";

const OUT = path.join(process.cwd(), "samples", "synthetic");
mkdirSync(OUT, { recursive: true });

/* 1. DOCX: investigation management proposal ---------------------------- */
async function docx() {
  const h = (text: string, level: (typeof HeadingLevel)[keyof typeof HeadingLevel] = HeadingLevel.HEADING_1) => new Paragraph({ text, heading: level });
  const p = (text: string) => new Paragraph({ children: [new TextRun(text)] });
  const row = (cells: string[], bold = false) =>
    new TableRow({ children: cells.map((c) => new TableCell({ width: { size: 3000, type: WidthType.DXA }, children: [new Paragraph({ children: [new TextRun({ text: c, bold })] })] })) });

  const doc = new Document({
    creator: "Daniel Okafor",
    title: "Valoria National Police - Project SILVERHAWK Technical Proposal",
    description: "Prepared by Kestrel Systems Integration LLC",
    sections: [
      {
        headers: { default: new Header({ children: [p("Valoria National Police | Project SILVERHAWK | Strictly Confidential")] }) },
        footers: { default: new Footer({ children: [p("Kestrel Systems Integration LLC, Tender RFP-2025-0412")] }) },
        children: [
          new Paragraph({ text: "Intelligent Investigation Platform: Technical Proposal", heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER }),
          p("Client: Valoria National Police"),
          p("Project: Project SILVERHAWK"),
          p("Implementation partner: Kestrel Systems Integration LLC"),
          p("Prepared by: Daniel Okafor"),
          h("1. Executive Summary"),
          p("The Valoria National Police (VNP) seeks to modernize how investigations are managed. This proposal describes a unified investigation management platform that connects cases, evidence, people, organizations and locations into a single entity graph so investigators can see links between related cases earlier."),
          h("2. Business Challenges"),
          p("Investigative information at VNP is fragmented across 14 legacy case systems, paper evidence registers and email. Investigators spend significant time re-keying data, related cases are linked manually, and supervisors lack a consistent view of investigative progress. Case backlogs have grown because analysts cannot easily search across systems."),
          h("3. Proposed Solution"),
          p("We propose an investigation workspace with structured workflows for case intake, tasking, evidence handling and supervisory review. Entity resolution will merge duplicate records of people and vehicles, and link analysis will surface connections between cases for investigator validation. Semantic search across statements and reports will help investigators find relevant information quickly."),
          h("4. Solution Architecture"),
          p("The architecture has four layers: an ingestion and integration layer, a governed data platform with an entity graph, an analytics and AI services layer, and an investigator workspace with role-based access and full audit logging. Containerized services will run on Red Hat OpenShift, with Snowflake as the analytical data platform."),
          new Table({
            rows: [
              row(["Layer", "Components", "Notes"], true),
              row(["Integration", "Kafka connectors, REST APIs", "Connects records management and forensic tools"]),
              row(["Data", "Entity graph, Snowflake", "Master records for people, vehicles and locations"]),
              row(["AI services", "Entity extraction, semantic search", "Suggestions require investigator validation"]),
              row(["Workspace", "Case views, link charts", "Role-based access and audit trail"]),
            ],
          }),
          p("Production data will be hosted on VAL-SQL-PRD-02 (10.24.8.17) in the vnp.internal domain. Service account password = DEMO-NOT-A-REAL-PASSWORD-0000."),
          h("5. Data Sources and Integration"),
          p("Data sources include the case management system, the evidence property register, witness and suspect statements, call detail records where lawfully obtained, and partner-agency referrals. Integration will use secure APIs and a message bus, with data quality rules applied at ingestion."),
          h("6. AI and Machine Learning Techniques"),
          p("Named entity recognition will extract people, organizations, phone numbers and vehicles from statements. A case similarity model will recommend potentially related cases. Summarization will produce case digests for supervisory review. All AI outputs are presented as leads for investigators to verify."),
          h("7. Implementation Approach"),
          p("Delivery follows four phases: discovery and workflow mapping with investigators, data integration for priority sources, a pilot for burglary and fraud cases in two districts, and phased rollout with training and change management. Each phase ends with a governance review."),
          h("8. Governance and Human Oversight"),
          p("Access is need-to-know with full audit trails. Every data source has a documented lawful basis and retention rule. Models are validated before operational use and monitored for drift and bias. Investigative and charging decisions remain with authorized officers."),
          h("9. Expected Benefits"),
          p("Expected benefits include faster identification of linked cases, less duplicate data entry, more consistent supervision and a traceable record of investigative decisions. These benefits are anticipated and will be measured during the pilot."),
          h("10. Commercial Proposal"),
          p("Total price: USD 4,850,000 including licenses and services. Payment terms: 30% on signature, 40% on pilot acceptance and 30% on go-live. A 12% discount applies if the contract is signed before the end of the quarter."),
          h("11. Contacts"),
          p("Colonel Daniel Okafor, Director of Criminal Investigations, d.okafor@valoria-police.example, +971 4 555 0142."),
          p("Eng. Layla Haddad, Solution Architect, Kestrel Systems Integration LLC, layla.haddad@kestrel-si.example."),
          new Paragraph({ children: [new TextRun("Tender portal: "), new ExternalHyperlink({ link: "https://tenders.valoria-police.example/rfp-2025-0412", children: [new TextRun("RFP-2025-0412 documents")] })] }),
        ],
      },
    ],
  });
  writeFileSync(path.join(OUT, "Valoria_Police_SILVERHAWK_Investigation_Proposal_v3.docx"), await Packer.toBuffer(doc));
}

/* 2. PPTX: passenger pre-clearance ---------------------------------------- */
async function pptx() {
  const deck = new PptxGenJS();
  deck.author = "Samuel Reyes";
  deck.company = "Tidewater Analytics Ltd";
  deck.title = "Port Meridian Immigration Authority - Project BLUE HARBOR";
  const slide = (title: string, body: string[], notes?: string) => {
    const s = deck.addSlide();
    s.addText(title, { placeholder: "title", x: 0.5, y: 0.3, w: 9, h: 0.8, fontSize: 28 });
    s.addText(body.map((t) => ({ text: t, options: { bullet: true } })), { x: 0.5, y: 1.3, w: 9, h: 4 });
    if (notes) s.addNotes(notes);
    return s;
  };
  slide("Intelligent Passenger Pre-Clearance for Port Meridian Immigration Authority", ["Proposal for Project BLUE HARBOR", "Prepared by Tidewater Analytics Ltd", "Reference: ITT-PM-2024-118"], "Presenter: Brigadier Samuel Reyes, Director of Border Operations (samuel.reyes@pmia.example).");
  slide("Business Challenge", ["Passenger volumes are growing faster than officer capacity", "Risk assessment happens mostly on arrival, leaving little time for informed decisions", "Queues at peak times affect traveler experience"]);
  slide("Proposed Capability", ["Use lawfully received advance passenger information to support assessment before arrival", "Faster processing for low-risk travelers through smart gates", "Every decision about a traveler is made by a trained officer"]);
  const arch = slide("Solution Architecture", ["Secure ingestion of advance passenger data", "Rules-based targeting and explainable risk models", "Officer review workspace integrated with smart gates"]);
  arch.addTable(
    [
      [{ text: "Component" }, { text: "Purpose" }],
      [{ text: "API/PNR gateway" }, { text: "Receives airline data through approved channels" }],
      [{ text: "Assessment engine" }, { text: "Applies targeting rules and risk indicators" }],
      [{ text: "Officer workspace" }, { text: "Review and decision with full audit trail" }],
    ],
    { x: 0.5, y: 3.8, w: 9 },
  );
  slide("AI Models and Fairness", ["Risk models with documented features and explanations", "Anomaly detection on travel patterns", "Monitoring for drift and bias; no protected characteristics used"], "Model infrastructure will be hosted in the PMIA data centre at 192.168.30.21 (pmia-ml01.corp).");
  slide("Implementation Roadmap", ["Phase 1: legal framework and data protection assessment", "Phase 2: pilot on two inbound routes with full officer review", "Phase 3: scale with outcome and fairness monitoring"]);
  slide("Commercial Summary", ["Total contract value: AED 12.4 million over three years", "Annual support: AED 1,100,000"]);
  // A native chart whose title, series and categories carry fictional identifiers,
  // so tests prove that chart data is read and sanitized like body text.
  const forecast = slide("Passenger Forecast", ["Forecast inbound passengers on pilot routes (thousands)"]);
  forecast.addChart(
    deck.ChartType.bar,
    [
      { name: "PMIA baseline", labels: ["BLUE HARBOR pilot", "Route A", "Route B"], values: [120, 95, 80] },
      { name: "With pre-clearance", labels: ["BLUE HARBOR pilot", "Route A", "Route B"], values: [150, 110, 92] },
    ],
    {
      x: 0.5, y: 2.2, w: 9, h: 3.2, barDir: "col", showTitle: true, title: "Port Meridian Immigration Authority passenger forecast",
      showLegend: true, showValAxisTitle: true, valAxisTitle: "Passengers (thousands)",
    },
  );
  await deck.writeFile({ fileName: path.join(OUT, "PMIA_BlueHarbor_PreClearance_Briefing.pptx") });
}

/* 3. XLSX: procurement integrity requirements ------------------------------ */
async function xlsx() {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Mariam Al Sayegh";
  wb.company = "Orchid Data Partners LLC";
  wb.title = "Ministry of Civic Resilience of Eastmarch - Project LEDGERLIGHT requirements";
  const req = wb.addWorksheet("Requirements");
  req.addRow(["ID", "Requirement", "Type", "Priority"]);
  [
    ["FR-01", "The system shall resolve duplicate vendor and employee records using entity resolution.", "Functional", "Must"],
    ["FR-02", "The system shall analyze relationships between suppliers, vendors and employees to flag potential conflicts of interest.", "Functional", "Must"],
    ["FR-03", "Auditors shall be able to review each red-flag indicator with an explanation.", "Functional", "Must"],
    ["TR-01", "The platform shall integrate with the ERP procurement module through secure APIs.", "Technical", "Must"],
    ["TR-02", "Risk scoring models shall be monitored for drift and documented for audit.", "Technical", "Should"],
    ["GV-01", "Access to employee data shall be proportionate and fully audited.", "Governance", "Must"],
    ["GV-02", "Anyone flagged shall be reviewed under existing audit procedures before any action.", "Governance", "Must"],
  ].forEach((r) => req.addRow(r));
  const price = wb.addWorksheet("Pricing");
  price.addRow(["Item", "Cost"]);
  price.addRow(["Platform licenses", "USD 640,000"]);
  price.addRow(["Implementation services", "USD 410,000"]);
  const contacts = wb.addWorksheet("Contacts");
  contacts.addRow(["Name", "Role", "Email", "Phone"]);
  contacts.addRow(["Eng. Mariam Al Sayegh", "Project Manager, Project LEDGERLIGHT", "m.alsayegh@civicresilience.example", "+44 20 7946 0958"]);
  await wb.xlsx.writeFile(path.join(OUT, "Eastmarch_LEDGERLIGHT_Procurement_Requirements.xlsx"));
}

/* 4. PDF (text) and 5. scanned PDF ---------------------------------------- */
const pdfText = [
  ["Flood Early Warning and Crisis Intelligence", true],
  ["Prepared for the Northwind Civil Defence Directorate under Project RAINSHIELD.", false],
  ["Operational Challenge", true],
  ["Flash floods develop within hours. Emergency managers need earlier warning and a clearer view of potential impacts on roads, hospitals and power substations so resources can be positioned before an event.", false],
  ["Analytical Methodology", true],
  ["The approach combines meteorological forecasts, river gauge sensors and satellite imagery. Machine learning flood forecasting estimates water levels for each catchment, and impact models overlay forecasts on infrastructure and population data to prioritize response.", false],
  ["Implementation Approach", true],
  ["Phase one integrates forecast and sensor feeds. Phase two validates models against past flood events. Phase three exercises the capability with emergency managers before operational use.", false],
  ["Infrastructure", true],
  ["The GIS server nwcd-gis01.corp at 172.16.40.5 hosts the common operating picture. Contact Dr. Helena Varga for access.", false],
] as const;

async function pdf(scanned: boolean) {
  const doc = await PDFDocument.create();
  doc.setTitle("Northwind Civil Defence Directorate - Project RAINSHIELD");
  doc.setAuthor("Helena Varga");
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([595, 842]);
  let y = 790;
  for (const [text, isHeading] of pdfText) {
    const size = isHeading ? 15 : 11;
    const words = text.split(" ");
    let line = "";
    const lines: string[] = [];
    for (const w of words) {
      if ((line + " " + w).length > 88) {
        lines.push(line);
        line = w;
      } else line = line ? `${line} ${w}` : w;
    }
    lines.push(line);
    y -= isHeading ? 14 : 0;
    for (const l of lines) {
      page.drawText(l, { x: 50, y, size, font: isHeading ? bold : font });
      y -= size + 5;
    }
    y -= 6;
  }
  const bytes = await doc.save();
  if (!scanned) {
    writeFileSync(path.join(OUT, "Northwind_RAINSHIELD_Flood_Intelligence_Methodology.pdf"), bytes);
    return;
  }
  // Scanned version: rasterise the page and embed it as an image only.
  const work = mkdtempSync(path.join(os.tmpdir(), "kb-sample-"));
  try {
    writeFileSync(path.join(work, "in.pdf"), bytes);
    execFileSync("pdftoppm", ["-r", "150", "-png", "-singlefile", path.join(work, "in.pdf"), path.join(work, "page")]);
    const img = await PDFDocument.create();
    const png = await img.embedPng(readFileSync(path.join(work, "page.png")));
    const p = img.addPage([595, 842]);
    p.drawImage(png, { x: 0, y: 0, width: 595, height: 842 });
    writeFileSync(path.join(OUT, "Scanned_Northwind_Flood_Assessment.pdf"), await img.save());
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/* 6. Markdown with Arabic and 7. plain text -------------------------------- */
function markdown() {
  writeFileSync(
    path.join(OUT, "Valoria_Digital_Forensics_Notes.md"),
    `# Digital Forensics Intelligence: Technical Notes

Prepared for: Valoria National Police

## Forensic Triage Methodology

Extraction reports from mobile and computer forensic tools are normalized into a common model. Cross-device correlation links communications, media and locations, and a timeline reconstruction helps examiners build structured narratives. Chain of custody is preserved end to end.

| Capability | Technique |
| --- | --- |
| Media triage | Image classification and object detection on GPU servers |
| Audio | Speech-to-text and translation |
| Documents | Optical character recognition |

See the internal wiki at [forensics portal](https://wiki.vnp.internal/forensics) for lab procedures.

## ملخص باللغة العربية

تطلب شرطة فالوريا الوطنية منصة لتحليل الأدلة الرقمية ضمن مشروع الصقر الفضي، بإشراف العقيد دانيال أوكافور. تعتمد المنهجية على توحيد تقارير الاستخراج وربط الاتصالات والمواقع عبر الأجهزة، مع الحفاظ على سلسلة الحيازة ومراجعة الخبراء لكل النتائج.
`,
  );
}

function text() {
  writeFileSync(
    path.join(OUT, "Harbor_City_OSINT_Briefing.txt"),
    `OPEN SOURCE INTELLIGENCE FOR IMMIGRATION ASSESSMENTS

Client: Harbor City Constabulary
Prepared by: Inspector Tomas Lindqvist

1. CONTEXT

Officers increasingly rely on publicly available information in some immigration assessments, but collection is inconsistent and poorly documented.

2. PROPOSED APPROACH

A governed OSINT capability will help authorized officers collect lawfully accessible open-source information with recorded justification, verify entities, assess source reliability and keep full provenance for every item collected. Translation and summarization support officer review.

3. GOVERNANCE

Necessity and proportionality are assessed for each case. Collection is limited to lawfully accessible information, and regular compliance reviews check that the capability is used as intended. Officers decide what is relevant; no automated output is treated as a conclusion about an individual.

4. SENSITIVE ANNEX

Undercover officers will use call signs HARBOR-7 and HARBOR-9 when coordinating with informants.
`,
  );
}

// Optional: regenerate selected samples only, e.g. `npm run kb:samples -- pptx`.
const only = new Set(process.argv.slice(2));
const want = (name: string) => only.size === 0 || only.has(name);
if (want("docx")) await docx();
if (want("pptx")) await pptx();
if (want("xlsx")) await xlsx();
if (want("pdf")) {
  await pdf(false);
  await pdf(true);
}
if (want("md")) markdown();
if (want("txt")) text();
console.log(`Synthetic samples written to ${path.relative(process.cwd(), OUT)}`);

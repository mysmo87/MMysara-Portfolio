import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { AlignmentType, Document, HeadingLevel, Packer, Paragraph } from "docx";
import PptxGenJS from "pptxgenjs";
import { afterAll, describe, expect, it } from "vitest";
import { actor, setupKb } from "./kb-helpers";

/* Fixture builders ----------------------------------------------------------
 * SmartArt and connector markup follows what PowerPoint writes: presentation
 * points, transition points and presOf connections that must be ignored, and
 * connections stored out of sibling order. */

type Files = Record<string, Uint8Array>;

async function baseDeck(slides: number): Promise<Files> {
  const deck = new PptxGenJS();
  for (let i = 0; i < slides; i++) deck.addSlide().addText(`Slide text ${i + 1}`, { x: 0.5, y: 0.5, w: 8, h: 1 });
  return unzipSync(new Uint8Array((await deck.write({ outputType: "nodebuffer" })) as Buffer));
}

function inject(files: Files, slide: number, shapes: string, rels: string) {
  const s = `ppt/slides/slide${slide}.xml`;
  files[s] = strToU8(strFromU8(files[s]).replace("</p:spTree>", `${shapes}</p:spTree>`));
  const r = `ppt/slides/_rels/slide${slide}.xml.rels`;
  files[r] = strToU8(strFromU8(files[r]).replace("</Relationships>", `${rels}</Relationships>`));
}

const pack = (files: Files) => Buffer.from(zipSync(files));

const t = (s: string) =>
  `<dgm:t><a:bodyPr/><a:lstStyle/><a:p>${s ? `<a:r><a:rPr lang="en-US" dirty="0"/><a:t>${s}</a:t></a:r>` : '<a:endParaRPr lang="en-US"/>'}</a:p></dgm:t>`;

function smartArtData(layout: string, category: string, nodes: { id: string; text: string; parent?: string }[]): string {
  const pts = [
    `<dgm:pt modelId="{DOC}" type="doc"><dgm:prSet loTypeId="urn:microsoft.com/office/officeart/2005/8/layout/${layout}" loCatId="${category}" qsTypeId="urn:microsoft.com/office/officeart/2005/8/quickstyle/simple1" qsCatId="simple" csTypeId="urn:microsoft.com/office/officeart/2005/8/colors/accent1_2" csCatId="accent1" phldr="1"/><dgm:spPr/>${t("")}</dgm:pt>`,
  ];
  const cxns: string[] = [];
  const order = new Map<string, number>();
  nodes.forEach((n, i) => {
    const parent = n.parent ? `{${n.parent}}` : "{DOC}";
    const ord = order.get(parent) ?? 0;
    order.set(parent, ord + 1);
    pts.push(`<dgm:pt modelId="{${n.id}}"><dgm:prSet phldrT="[Text]"/><dgm:spPr/>${t(n.text)}</dgm:pt>`);
    pts.push(`<dgm:pt modelId="{${n.id}-P}" type="parTrans" cxnId="{${n.id}-C}"><dgm:prSet/><dgm:spPr/>${t("")}</dgm:pt>`);
    pts.push(`<dgm:pt modelId="{${n.id}-S}" type="sibTrans" cxnId="{${n.id}-C}"><dgm:prSet/><dgm:spPr/>${t("")}</dgm:pt>`);
    pts.push(
      `<dgm:pt modelId="{${n.id}-PRES}" type="pres"><dgm:prSet presAssocID="{${n.id}}" presName="node" presStyleLbl="node1" presStyleIdx="${i}" presStyleCnt="${nodes.length}"><dgm:presLayoutVars><dgm:bulletEnabled val="1"/></dgm:presLayoutVars></dgm:prSet><dgm:spPr/></dgm:pt>`,
    );
    cxns.push(`<dgm:cxn modelId="{${n.id}-C}" srcId="${parent}" destId="{${n.id}}" srcOrd="${ord}" destOrd="0" parTransId="{${n.id}-P}" sibTransId="{${n.id}-S}"/>`);
    cxns.push(`<dgm:cxn modelId="{${n.id}-X}" type="presOf" srcId="{${n.id}}" destId="{${n.id}-PRES}" srcOrd="0" destOrd="0" presId="urn:microsoft.com/office/officeart/2005/8/layout/${layout}"/>`);
  });
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<dgm:dataModel xmlns:dgm="http://schemas.openxmlformats.org/drawingml/2006/diagram" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><dgm:ptLst>${pts.join("")}</dgm:ptLst><dgm:cxnLst>${cxns.reverse().join("")}</dgm:cxnLst><dgm:bg/><dgm:whole/><dgm:extLst><a:ext uri="http://schemas.microsoft.com/office/drawing/2008/diagram"><dsp:dataModelExt xmlns:dsp="http://schemas.microsoft.com/office/drawing/2008/diagram" relId="rId99" minVer="http://schemas.openxmlformats.org/drawingml/2006/diagram"/></a:ext></dgm:extLst></dgm:dataModel>`;
}

const smartArtFrame = (id: number, rel: string) =>
  `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${id}" name="Diagram ${id}"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="0" y="0"/><a:ext cx="100" cy="100"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/diagram"><dgm:relIds xmlns:dgm="http://schemas.openxmlformats.org/drawingml/2006/diagram" r:dm="${rel}" r:lo="${rel}lo" r:qs="${rel}qs" r:cs="${rel}cs"/></a:graphicData></a:graphic></p:graphicFrame>`;

const rel = (id: string, type: string, target: string) => `<Relationship Id="${id}" Type="${type}" Target="${target}"/>`;
const DIAGRAM_DATA = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/diagramData";
const DIAGRAM_DRAWING = "http://schemas.microsoft.com/office/2007/relationships/diagramDrawing";
const CHART = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart";
const CHART_EX = "http://schemas.microsoft.com/office/2014/relationships/chartEx";

const shape = (id: number, text: string) =>
  `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Rectangle ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US"/><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp>`;

const connector = (id: number, from?: number, to?: number, ends: { head?: string; tail?: string } = {}) =>
  `<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${id}" name="Straight Arrow Connector ${id}"/><p:cNvCxnSpPr>${from ? `<a:stCxn id="${from}" idx="3"/>` : ""}${to ? `<a:endCxn id="${to}" idx="1"/>` : ""}</p:cNvCxnSpPr><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="10" cy="0"/></a:xfrm><a:prstGeom prst="straightConnector1"><a:avLst/></a:prstGeom><a:ln w="12700">${ends.head ? `<a:headEnd type="${ends.head}"/>` : ""}${ends.tail ? `<a:tailEnd type="${ends.tail}"/>` : ""}</a:ln></p:spPr></p:cxnSp>`;

const WATERFALL = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cx:chartSpace xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:cx="http://schemas.microsoft.com/office/drawing/2014/chartex"><cx:chartData><cx:data id="0"><cx:strDim type="cat"><cx:f>Sheet1!$A$2:$A$5</cx:f><cx:lvl ptCount="4"><cx:pt idx="0">Opening budget</cx:pt><cx:pt idx="1">Savings</cx:pt><cx:pt idx="2">New scope</cx:pt><cx:pt idx="3">Closing budget</cx:pt></cx:lvl></cx:strDim><cx:numDim type="val"><cx:f>Sheet1!$B$2:$B$5</cx:f><cx:lvl ptCount="4" formatCode="General"><cx:pt idx="0">100</cx:pt><cx:pt idx="1">-15</cx:pt><cx:pt idx="2">25</cx:pt><cx:pt idx="3">110</cx:pt></cx:lvl></cx:numDim></cx:data></cx:chartData><cx:chart><cx:title pos="t" align="ctr" overlay="0"><cx:tx><cx:txData><cx:v>Budget bridge</cx:v></cx:txData></cx:tx></cx:title><cx:plotArea><cx:plotAreaRegion><cx:series layoutId="waterfall" uniqueId="{00000001}"><cx:tx><cx:txData><cx:f>Sheet1!$B$1</cx:f><cx:v>Budget</cx:v></cx:txData></cx:tx><cx:dataId val="0"/><cx:layoutPr><cx:subtotals><cx:idx val="0"/><cx:idx val="3"/></cx:subtotals></cx:layoutPr></cx:series></cx:plotAreaRegion></cx:plotArea></cx:chart></cx:chartSpace>`;

const chartExFrame = (rId: string) =>
  `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><mc:Choice xmlns:cx1="http://schemas.microsoft.com/office/drawing/2015/9/8/chartex" Requires="cx1"><p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="30" name="Chart 30"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="0" y="0"/><a:ext cx="1" cy="1"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.microsoft.com/office/drawing/2014/chartex"><cx:chart xmlns:cx="http://schemas.microsoft.com/office/drawing/2014/chartex" r:id="${rId}"/></a:graphicData></a:graphic></p:graphicFrame></mc:Choice><mc:Fallback>${shape(31, "This chart isn't available in your version of PowerPoint")}</mc:Fallback></mc:AlternateContent>`;

async function graphicsDeck(): Promise<Buffer> {
  const files = await baseDeck(5);
  // Slide 1: a process SmartArt diagram.
  files["ppt/diagrams/data1.xml"] = strToU8(
    smartArtData("process1", "process", [
      { id: "A", text: "Collect data" },
      { id: "B", text: "Analyse" },
      { id: "C", text: "Decide" },
      { id: "D", text: "Act" },
    ]),
  );
  inject(files, 1, smartArtFrame(20, "rId20"), rel("rId20", DIAGRAM_DATA, "../diagrams/data1.xml"));
  // Slide 2: a hierarchy with an empty grouping shape, and a cycle.
  files["ppt/diagrams/data2.xml"] = strToU8(
    smartArtData("hierarchy1", "hierarchy", [
      { id: "R", text: "Command centre" },
      { id: "I", text: "Intelligence unit", parent: "R" },
      { id: "G", text: "", parent: "R" },
      { id: "N", text: "Analysts", parent: "I" },
      { id: "O", text: "Operations unit", parent: "G" },
    ]),
  );
  files["ppt/diagrams/data3.xml"] = strToU8(
    smartArtData("cycle2", "cycle", [
      { id: "P", text: "Plan" },
      { id: "Q", text: "Do" },
      { id: "S", text: "Check" },
      { id: "T", text: "Act" },
    ]),
  );
  inject(
    files,
    2,
    smartArtFrame(21, "rId21") + smartArtFrame(22, "rId22"),
    rel("rId21", DIAGRAM_DATA, "../diagrams/data2.xml") + rel("rId22", DIAGRAM_DATA, "../diagrams/data3.xml"),
  );
  // Slide 3: a diagram whose data model has no text, read from the cached drawing.
  files["ppt/diagrams/data4.xml"] = strToU8(smartArtData("default", "list", [{ id: "E", text: "" }]));
  files["ppt/diagrams/drawing4.xml"] = strToU8(
    `<dsp:drawing xmlns:dsp="http://schemas.microsoft.com/office/drawing/2008/diagram" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><dsp:spTree><dsp:sp modelId="{1}"><dsp:txBody><a:bodyPr/><a:p><a:r><a:t>Lawful collection</a:t></a:r></a:p></dsp:txBody></dsp:sp><dsp:sp modelId="{2}"><dsp:txBody><a:bodyPr/><a:p><a:r><a:t>Human review</a:t></a:r></a:p></dsp:txBody></dsp:sp></dsp:spTree></dsp:drawing>`,
  );
  inject(files, 3, smartArtFrame(23, "rId23"), rel("rId23", DIAGRAM_DATA, "../diagrams/data4.xml") + rel("rId24", DIAGRAM_DRAWING, "../diagrams/drawing4.xml"));
  // Slide 4: a hand-drawn diagram with connectors.
  inject(
    files,
    4,
    shape(40, "Data sources") +
      shape(41, "Integration layer") +
      shape(42, "Analytics") +
      connector(50, 40, 41, { tail: "triangle" }) +
      connector(51, 42, 41, { head: "triangle" }) +
      connector(52, 40, 42) +
      connector(53, 40, undefined, { tail: "triangle" }),
    "",
  );
  // Slide 5: a waterfall chart inside PowerPoint's compatibility wrapper.
  files["ppt/charts/chartEx1.xml"] = strToU8(WATERFALL);
  inject(files, 5, chartExFrame("rId30"), rel("rId30", CHART_EX, "../charts/chartEx1.xml"));
  return pack(files);
}

/* PowerPoint ----------------------------------------------------------------- */

describe("PowerPoint graphics", () => {
  it("reads SmartArt as flows and outlines, in sibling order, ignoring presentation points", async () => {
    const { extractPptx } = await import("@/server/kb/ingest/extract/pptx");
    const r = await extractPptx(await graphicsDeck());
    const text = (page: number) => r.blocks.filter((b) => b.page === page && b.kind !== "heading").map((b) => b.text);

    expect(text(1)).toContain("Diagram (process): Collect data → Analyse → Decide → Act");
    expect(text(2)).toContain(
      "Diagram (hierarchy):\n- Command centre\n  - Intelligence unit\n    - Analysts\n  - Operations unit",
    );
    expect(text(2)).toContain("Diagram (cycle): Plan → Do → Check → Act → Plan");
    expect(text(3)).toContain("Diagram:\n- Lawful collection\n- Human review");
    expect(r.blocks.find((b) => b.text.startsWith("Diagram (hierarchy)"))?.kind).toBe("list");
  });

  it("keeps the direction of connector lines between labelled shapes", async () => {
    const { extractPptx } = await import("@/server/kb/ingest/extract/pptx");
    const r = await extractPptx(await graphicsDeck());
    const flows = r.blocks.find((b) => b.page === 4 && b.text.startsWith("Diagram connections"));
    expect(flows?.text).toBe("Diagram connections: Data sources → Integration layer; Integration layer → Analytics; Data sources – Analytics");
  });

  it("reads newer chart types and skips the compatibility fallback text", async () => {
    const { extractPptx } = await import("@/server/kb/ingest/extract/pptx");
    const r = await extractPptx(await graphicsDeck());
    const all = r.blocks.map((b) => b.text).join("\n");
    expect(all).not.toContain("isn't available in your version");
    const chart = r.blocks.find((b) => b.page === 5 && b.kind === "table");
    expect(chart?.text).toBe(
      "Chart: Budget bridge (waterfall chart)\nCategory | Budget\nOpening budget | 100\nSavings | -15\nNew scope | 25\nClosing budget | 110",
    );
    expect(r.warnings.join(" ")).toMatch(/Read 4 SmartArt diagrams, 1 chart, connector lines on 1 slide/);
  });

  it("reads native charts written by presentation software, with titles, axes and percentages", async () => {
    const deck = new PptxGenJS();
    const s = deck.addSlide();
    s.addChart(
      deck.ChartType.bar,
      [
        { name: "2023", labels: ["Q1", "Q2", "Q3"], values: [12, 10.5, 9] },
        { name: "2024", labels: ["Q1", "Q2", "Q3"], values: [9, 8.25, 7] },
      ],
      { x: 0.5, y: 1, w: 8, h: 4, barDir: "col", showTitle: true, title: "Average response time", showValAxisTitle: true, valAxisTitle: "Minutes", showCatAxisTitle: true, catAxisTitle: "Quarter" },
    );
    deck.addSlide().addChart(deck.ChartType.pie, [{ name: "Channel share", labels: ["Web", "Phone", "Counter"], values: [0.45, 0.35, 0.2] }], {
      x: 1, y: 1, w: 6, h: 4, dataLabelFormatCode: "0%",
    });
    deck.addSlide().addChart(deck.ChartType.line, [{ name: "Cases", labels: Array.from({ length: 70 }, (_, i) => `D${i + 1}`), values: Array.from({ length: 70 }, (_, i) => i) }], {
      x: 1, y: 1, w: 6, h: 4,
    });
    const { extractPptx } = await import("@/server/kb/ingest/extract/pptx");
    const r = await extractPptx((await deck.write({ outputType: "nodebuffer" })) as Buffer);
    const charts = r.blocks.filter((b) => b.kind === "table").map((b) => b.text);
    expect(charts[0]).toBe("Chart: Average response time (column chart)\nAxis titles: Quarter; Minutes\nCategory | 2023 | 2024\nQ1 | 12 | 9\nQ2 | 10.5 | 8.25\nQ3 | 9 | 7");
    expect(charts[1]).toBe("Chart: Channel share (pie chart)\nCategory | Channel share\nWeb | 45%\nPhone | 35%\nCounter | 20%");
    expect(charts[2].startsWith("Chart: Cases (line chart)\nCategory | Cases\nD1 | 0")).toBe(true);
    expect(charts[2]).toContain("(10 more data points not shown)");
  });
});

/* Chart XML edge cases --------------------------------------------------------- */

describe("chart parts", () => {
  const space = (plot: string, title = "") =>
    `<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><c:chart>${title}<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${plot}</c:plotArea></c:chart></c:chartSpace>`;

  it("joins multi-level categories and removes floating point noise", async () => {
    const { chartText } = await import("@/server/kb/ingest/extract/graphics");
    const xml = space(
      `<c:barChart><c:barDir val="bar"/><c:ser><c:idx val="0"/><c:order val="0"/><c:tx><c:v>Arrests</c:v></c:tx><c:cat><c:multiLvlStrRef><c:f>Sheet1!$A$2:$B$5</c:f><c:multiLvlStrCache><c:ptCount val="4"/><c:lvl><c:pt idx="0"><c:v>H1</c:v></c:pt><c:pt idx="1"><c:v>H2</c:v></c:pt><c:pt idx="2"><c:v>H1</c:v></c:pt><c:pt idx="3"><c:v>H2</c:v></c:pt></c:lvl><c:lvl><c:pt idx="0"><c:v>2023</c:v></c:pt><c:pt idx="2"><c:v>2024</c:v></c:pt></c:lvl></c:multiLvlStrCache></c:multiLvlStrRef></c:cat><c:val><c:numRef><c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="4"/><c:pt idx="0"><c:v>0.30000000000000004</c:v></c:pt><c:pt idx="1"><c:v>12</c:v></c:pt><c:pt idx="3"><c:v>7.5</c:v></c:pt></c:numCache></c:numRef></c:val></c:ser></c:barChart>`,
      `<c:title><c:tx><c:rich><a:bodyPr/><a:p><a:r><a:t>Arrests by half year</a:t></a:r></a:p></c:rich></c:tx></c:title>`,
    );
    expect(chartText(xml)).toBe("Chart: Arrests by half year (bar chart)\nCategory | Arrests\n2023 / H1 | 0.3\n2023 / H2 | 12\n2024 / H1 | \n2024 / H2 | 7.5");
  });

  it("lists scatter points per series and titles single-series charts by their series", async () => {
    const { chartText } = await import("@/server/kb/ingest/extract/graphics");
    const xml = space(
      `<c:scatterChart><c:scatterStyle val="lineMarker"/><c:ser><c:idx val="0"/><c:tx><c:strRef><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>Response vs distance</c:v></c:pt></c:strCache></c:strRef></c:tx><c:xVal><c:numRef><c:numCache><c:pt idx="0"><c:v>1.5</c:v></c:pt><c:pt idx="1"><c:v>4</c:v></c:pt></c:numCache></c:numRef></c:xVal><c:yVal><c:numRef><c:numCache><c:formatCode>0.0</c:formatCode><c:pt idx="0"><c:v>6</c:v></c:pt><c:pt idx="1"><c:v>11.2</c:v></c:pt></c:numCache></c:numRef></c:yVal></c:ser></c:scatterChart><c:valAx><c:title><c:tx><c:rich><a:p><a:r><a:t>Kilometres</a:t></a:r></a:p></c:rich></c:tx></c:title></c:valAx>`,
    );
    expect(chartText(xml)).toBe("Chart: Response vs distance (scatter chart)\nAxis titles: Kilometres\nSeries | X | Y\nResponse vs distance | 1.5 | 6\nResponse vs distance | 4 | 11.2");
  });

  it("returns nothing for empty or foreign parts", async () => {
    const { chartText, chartExText, smartArtText } = await import("@/server/kb/ingest/extract/graphics");
    expect(chartText("<x/>")).toBeNull();
    expect(chartText(space(""))).toBeNull();
    expect(chartExText("<cx:chartSpace/>")).toBeNull();
    expect(smartArtText(undefined)).toBeNull();
    expect(smartArtText('<dgm:dataModel><dgm:ptLst><dgm:pt modelId="{D}" type="doc"/></dgm:ptLst></dgm:dataModel>')).toBeNull();
  });

  it("resolves relationship targets and ignores external ones", async () => {
    const { graphicRefs, resolvePart, relsPathFor } = await import("@/server/kb/ingest/extract/graphics");
    expect(resolvePart("ppt/slides/slide3.xml", "../charts/chart2.xml")).toBe("ppt/charts/chart2.xml");
    expect(resolvePart("word/document.xml", "charts/chart1.xml")).toBe("word/charts/chart1.xml");
    expect(resolvePart("word/document.xml", "/word/diagrams/data1.xml")).toBe("word/diagrams/data1.xml");
    expect(relsPathFor("ppt/slides/slide3.xml")).toBe("ppt/slides/_rels/slide3.xml.rels");
    const refs = graphicRefs(
      "ppt/slides/slide1.xml",
      `<c:chart r:id="rId1"/><c:chart r:id="rId2"/>`,
      `<Relationships>${rel("rId1", CHART, "../charts/chart1.xml")}<Relationship Id="rId2" Type="${CHART}" Target="https://example.org/chart.xml" TargetMode="External"/></Relationships>`,
    );
    expect(refs.map((r) => r.chartPart)).toEqual(["ppt/charts/chart1.xml"]);
  });
});

/* Word ------------------------------------------------------------------------- */

describe("Word graphics", () => {
  it("places SmartArt and charts under the heading where they appear", async () => {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({ text: "Approach", heading: HeadingLevel.HEADING_1 }),
            new Paragraph({ text: "We work in four steps.", alignment: AlignmentType.LEFT }),
            new Paragraph({ text: "Results", heading: HeadingLevel.HEADING_1 }),
            new Paragraph({ text: "Response times improved." }),
          ],
        },
      ],
    });
    const files = unzipSync(new Uint8Array(await Packer.toBuffer(doc)));
    const drawing = (graphic: string) =>
      `<w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="1" cy="1"/><wp:docPr id="9" name="Graphic"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">${graphic}</a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    let xml = strFromU8(files["word/document.xml"]);
    xml = xml.replace(
      /(We work in four steps\.<\/w:t><\/w:r><\/w:p>)/,
      `$1${drawing(`<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/diagram"><dgm:relIds xmlns:dgm="http://schemas.openxmlformats.org/drawingml/2006/diagram" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:dm="rIdD1" r:lo="x" r:qs="y" r:cs="z"/></a:graphicData>`)}`,
    );
    xml = xml.replace(
      /(Response times improved\.<\/w:t><\/w:r><\/w:p>)/,
      `$1${drawing(`<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rIdC1"/></a:graphicData>`)}`,
    );
    files["word/document.xml"] = strToU8(xml);
    const relsName = "word/_rels/document.xml.rels";
    files[relsName] = strToU8(
      strFromU8(files[relsName]).replace("</Relationships>", `${rel("rIdD1", DIAGRAM_DATA, "diagrams/data1.xml")}${rel("rIdC1", CHART, "charts/chart1.xml")}</Relationships>`),
    );
    files["word/diagrams/data1.xml"] = strToU8(
      smartArtData("process1", "process", [
        { id: "A", text: "Assess" },
        { id: "B", text: "Design" },
        { id: "C", text: "Deliver" },
        { id: "D", text: "Review" },
      ]),
    );
    // The generator numbers chart parts across decks, so take whichever chart part it wrote.
    const generated = unzipSync(
      new Uint8Array(
        (await (() => {
          const deck = new PptxGenJS();
          deck.addSlide().addChart(deck.ChartType.bar, [{ name: "Minutes", labels: ["Before", "After"], values: [14, 9] }], { x: 1, y: 1, w: 5, h: 3, showTitle: true, title: "Response time" });
          return deck.write({ outputType: "nodebuffer" });
        })()) as Buffer,
      ),
    );
    const chartName = Object.keys(generated).find((n) => /^ppt\/charts\/chart\d+\.xml$/.test(n))!;
    files["word/charts/chart1.xml"] = generated[chartName];

    const { extractDocx } = await import("@/server/kb/ingest/extract/docx");
    const r = await extractDocx(Buffer.from(zipSync(files)));
    const summary = r.blocks.map((b) => `${b.kind}:${b.path.join(">")}:${b.text.split("\n")[0]}`);
    expect(summary).toEqual([
      "heading::Approach",
      "paragraph:Approach:We work in four steps.",
      "paragraph:Approach:Diagram (process): Assess → Design → Deliver → Review",
      "heading::Results",
      "paragraph:Results:Response times improved.",
      "table:Results:Chart: Response time (column chart)",
    ]);
    expect(r.warnings.join(" ")).toMatch(/Read 1 SmartArt diagram, 1 chart/);
  });
});

/* End to end --------------------------------------------------------------------- */

describe("graphics through sanitization", () => {
  afterAll(async () => {
    (await import("@/server/kb/jobs")).stopWorker();
    await (await import("@/server/kb/db")).closeDatabases();
  });

  it("redacts confidential names inside SmartArt, connectors and charts before review", async () => {
    await setupKb();
    const files = await baseDeck(2);
    files["ppt/diagrams/data1.xml"] = strToU8(
      smartArtData("process1", "process", [
        { id: "A", text: "Valoria National Police intake" },
        { id: "B", text: "Kestrel Systems Integration analysis" },
        { id: "C", text: "Decision by Daniel Okafor" },
      ]),
    );
    inject(files, 1, smartArtFrame(20, "rId20"), rel("rId20", DIAGRAM_DATA, "../diagrams/data1.xml"));
    inject(files, 2, shape(40, "SILVERHAWK sensors") + shape(41, "Fusion centre") + connector(50, 40, 41, { tail: "triangle" }), "");
    const docs = await import("@/server/kb/documents");
    const jobs = await import("@/server/kb/jobs");
    const { createDictionaryEntry } = await import("@/server/kb/dictionary-store");
    await createDictionaryEntry({ term: "Valoria National Police", category: "law_enforcement_org" }, actor);
    await createDictionaryEntry({ term: "Kestrel Systems Integration", category: "partner_org" }, actor);
    await createDictionaryEntry({ term: "SILVERHAWK", category: "project_name" }, actor);
    const up = await docs.uploadDocument({ name: "graphics-test.pptx", data: pack(files) }, { category: "proposal" }, actor);
    expect(up.ok, up.errors.join(" ")).toBe(true);
    await jobs.drainJobs();
    const detail = await docs.documentDetail(up.id!, true);
    const originals = detail.detections.map((d) => d.original);
    for (const name of ["Valoria National Police", "Kestrel Systems Integration", "Daniel Okafor", "SILVERHAWK"]) {
      expect(originals.some((o) => o?.includes(name)), name).toBe(true);
    }
    const publicView = await docs.documentDetail(up.id!, false);
    const text = publicView.sections.map((s) => s.sanitizedText).join("\n");
    expect(text).toMatch(/Diagram \(process\): .+ → .+ → /);
    expect(text).toMatch(/Diagram connections: .+ → Fusion centre/);
    for (const name of ["Valoria", "Kestrel", "Okafor", "SILVERHAWK"]) expect(text).not.toContain(name);
  }, 120_000);
});

/* Follow-on fixes ---------------------------------------------------------------- */

describe("code names and chart workbooks", () => {
  it("replaces a project code name once when it appears without the word Project", async () => {
    const { applyDetections, detectDocument } = await import("@/server/kb/sanitize/engine");
    const units = [
      { id: "a", location: "section" as const, text: "This proposal covers Project BLUE HARBOR for the authority." },
      { id: "b", location: "section" as const, text: "BLUE HARBOR pilot | 120 | 150" },
    ];
    const found = detectDocument(units, { dictionary: [] });
    const b = found.filter((d) => d.unitId === "b");
    expect(b.map((d) => d.original)).toEqual(["BLUE HARBOR"]);
    expect(applyDetections(units[1].text, b).text).toBe("An intelligence modernization initiative pilot | 120 | 150");
  });

  it("does not report a chart's own data workbook as an unread embedded object", async () => {
    const { validateUpload } = await import("@/server/kb/ingest/validate");
    const deck = new PptxGenJS();
    deck.addSlide().addChart(deck.ChartType.bar, [{ name: "Cases", labels: ["A", "B"], values: [1, 2] }], { x: 1, y: 1, w: 4, h: 3 });
    const files = unzipSync(new Uint8Array((await deck.write({ outputType: "nodebuffer" })) as Buffer));
    expect((await validateUpload("chart.pptx", pack(files))).warnings).toEqual([]);
    files["ppt/embeddings/oleObject1.bin"] = strToU8("not a real object");
    expect((await validateUpload("chart.pptx", pack(files))).warnings).toEqual(["Embedded objects were found; they were not extracted."]);
  });
});

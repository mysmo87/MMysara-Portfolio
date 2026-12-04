import { decodeEntities } from "@/server/news/normalize";
import { paragraphs } from "./ooxml";

/**
 * Reads the content of Office graphics that plain text extraction misses:
 * SmartArt diagrams, charts (classic and the newer "chartex" types) and
 * connector lines between shapes. Shared by the PowerPoint and Word
 * extractors. Everything returned is treated like any other extracted text:
 * it goes through sanitization and human review before it can be indexed.
 */

const attr = (tag: string, name: string): string | undefined => {
  const v = tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  return v === undefined ? undefined : decodeEntities(v);
};

/** Elements that may be self-closing or have a body, without nesting of the same name. */
function elements(xml: string, name: string): { tag: string; body: string }[] {
  const re = new RegExp(`<${name}(?=[\\s/>])([^>]*?)(?:/>|>([\\s\\S]*?)</${name}>)`, "g");
  return [...xml.matchAll(re)].map((m) => ({ tag: `<${name}${m[1]}>`, body: m[2] ?? "" }));
}

const first = (xml: string, name: string) => elements(xml, name)[0];

/* Relationships ------------------------------------------------------------ */

export interface Relationship {
  id: string;
  type: string;
  target: string;
  external: boolean;
}

export function parseRels(xml: string | undefined): Map<string, Relationship> {
  const out = new Map<string, Relationship>();
  for (const { tag } of elements(xml ?? "", "Relationship")) {
    const id = attr(tag, "Id");
    const target = attr(tag, "Target");
    if (!id || !target) continue;
    out.set(id, { id, type: attr(tag, "Type") ?? "", target, external: attr(tag, "TargetMode") === "External" });
  }
  return out;
}

/** The relationships part that belongs to a part: ppt/slides/slide1.xml -> ppt/slides/_rels/slide1.xml.rels */
export function relsPathFor(part: string): string {
  const i = part.lastIndexOf("/");
  return `${part.slice(0, i + 1)}_rels/${part.slice(i + 1)}.rels`;
}

/** Resolves a relationship target against the part that refers to it. */
export function resolvePart(fromPart: string, target: string): string {
  if (target.startsWith("/")) return target.slice(1);
  const stack = fromPart.split("/").slice(0, -1);
  for (const seg of target.split("/")) {
    if (seg === "..") stack.pop();
    else if (seg && seg !== ".") stack.push(seg);
  }
  return stack.join("/");
}

/* SmartArt ----------------------------------------------------------------- */

export type DiagramCategory = "process" | "cycle" | "hierarchy" | "relationship" | "matrix" | "pyramid" | "list";

function diagramCategory(catId: string | undefined, layoutId: string | undefined): DiagramCategory {
  const s = `${catId ?? ""} ${layoutId ?? ""}`.toLowerCase();
  if (/cycle|radial/.test(s)) return "cycle";
  if (/hierarchy|orgchart/.test(s)) return "hierarchy";
  if (/pyramid/.test(s)) return "pyramid";
  if (/matrix/.test(s)) return "matrix";
  if (/relationship|venn|balance|funnel|gear|target/.test(s)) return "relationship";
  if (/process|chevron|arrow/.test(s)) return "process";
  return "list";
}

interface DiagramNode {
  text: string;
  children: DiagramNode[];
}

const MAX_DIAGRAM_NODES = 300;

/**
 * Text of a SmartArt diagram from its data model (ppt/diagrams/dataN.xml),
 * keeping the structure: processes read as "A → B → C", hierarchies as an
 * indented outline. Falls back to the cached drawing when the data model has
 * no usable text.
 */
export function smartArtText(dataXml: string | undefined, drawingXml?: string): string | null {
  if (dataXml) {
    const points = new Map<string, { type: string; text: string; tag: string }>();
    for (const { tag, body } of elements(dataXml, "dgm:pt")) {
      const id = attr(tag, "modelId");
      if (!id) continue;
      const tBody = first(body, "dgm:t")?.body ?? "";
      points.set(id, { type: attr(tag, "type") ?? "node", text: paragraphs(tBody, "a:p").join("; "), tag: first(body, "dgm:prSet")?.tag ?? "" });
    }
    const children = new Map<string, { id: string; ord: number }[]>();
    for (const { tag } of elements(dataXml, "dgm:cxn")) {
      if ((attr(tag, "type") ?? "parOf") !== "parOf") continue;
      const src = attr(tag, "srcId");
      const dest = attr(tag, "destId");
      if (!src || !dest) continue;
      const list = children.get(src) ?? [];
      list.push({ id: dest, ord: Number(attr(tag, "srcOrd") ?? list.length) });
      children.set(src, list);
    }
    const docId = [...points.entries()].find(([, p]) => p.type === "doc")?.[0];
    if (docId) {
      const doc = points.get(docId)!;
      const category = diagramCategory(attr(doc.tag, "loCatId"), attr(doc.tag, "loTypeId"));
      const seen = new Set<string>([docId]);
      let count = 0;
      const build = (id: string, depth: number): DiagramNode[] => {
        const out: DiagramNode[] = [];
        for (const c of [...(children.get(id) ?? [])].sort((a, b) => a.ord - b.ord)) {
          const p = points.get(c.id);
          if (!p || seen.has(c.id) || depth > 12 || count >= MAX_DIAGRAM_NODES) continue;
          seen.add(c.id);
          if (p.type !== "node" && p.type !== "asst") continue;
          count++;
          const kids = build(c.id, depth + 1);
          // A shape without text still groups its children (common in hierarchies).
          if (p.text) out.push({ text: p.text, children: kids });
          else out.push(...kids);
        }
        return out;
      };
      const tree = build(docId, 0);
      const rendered = renderDiagram(category, tree);
      if (rendered) return rendered;
    }
  }
  if (drawingXml) {
    const texts = elements(drawingXml, "dsp:sp")
      .map(({ body }) => paragraphs(body, "a:p").join("; "))
      .filter(Boolean);
    if (texts.length) return `Diagram:\n${texts.map((t) => `- ${t}`).join("\n")}`;
  }
  return null;
}

function renderDiagram(category: DiagramCategory, tree: DiagramNode[]): string | null {
  if (!tree.length) return null;
  const flat = tree.every((n) => n.children.length === 0);
  if (flat && (category === "process" || category === "cycle") && tree.length > 1) {
    const chain = tree.map((n) => n.text);
    if (category === "cycle") chain.push(tree[0].text);
    return `Diagram (${category}): ${chain.join(" → ")}`;
  }
  const lines: string[] = [];
  const walk = (nodes: DiagramNode[], depth: number) => {
    for (const n of nodes) {
      lines.push(`${"  ".repeat(depth)}- ${n.text}`);
      walk(n.children, depth + 1);
    }
  };
  walk(tree, 0);
  const note = category === "process" ? " (steps in order)" : category === "cycle" ? " (repeating cycle)" : "";
  return `Diagram (${category})${note}:\n${lines.join("\n")}`;
}

/* Charts ------------------------------------------------------------------- */

const MAX_CHART_ROWS = 60;
const MAX_CHART_SERIES = 12;

const CHART_TYPES: Record<string, string> = {
  barChart: "bar",
  bar3DChart: "3-D bar",
  lineChart: "line",
  line3DChart: "3-D line",
  pieChart: "pie",
  pie3DChart: "3-D pie",
  ofPieChart: "pie",
  doughnutChart: "doughnut",
  areaChart: "area",
  area3DChart: "3-D area",
  scatterChart: "scatter",
  bubbleChart: "bubble",
  radarChart: "radar",
  stockChart: "stock",
  surfaceChart: "surface",
  surface3DChart: "3-D surface",
};

/** Removes floating-point noise and applies percentage formats. */
function formatValue(raw: string, formatCode: string | undefined): string {
  const v = raw.trim();
  const n = Number(v);
  if (v === "" || !Number.isFinite(n)) return v;
  if (formatCode && /%/.test(formatCode.replace(/"[^"]*"/g, ""))) return `${Number((n * 100).toPrecision(12))}%`;
  return String(Number(n.toPrecision(12)));
}

/** idx -> value from a cache (c:strCache, c:numCache or c:lvl). */
function cachePoints(xml: string, tag = "c:pt", valueTag = "c:v"): Map<number, string> {
  const out = new Map<number, string>();
  for (const { tag: open, body } of elements(xml, tag)) {
    const idx = Number(attr(open, "idx"));
    if (!Number.isInteger(idx)) continue;
    const value = valueTag ? first(body, valueTag)?.body : body;
    if (value !== undefined) out.set(idx, decodeEntities(value).trim());
  }
  return out;
}

/** Category labels, including multi-level categories ("2024 / Q1"). */
function categoryLabels(catXml: string): Map<number, string> {
  const multi = first(catXml, "c:multiLvlStrCache");
  if (multi) {
    const levels = elements(multi.body, "c:lvl").map((l) => cachePoints(l.body));
    const count = Number(attr(first(multi.body, "c:ptCount")?.tag ?? "", "val") ?? 0) || Math.max(0, ...levels.map((l) => Math.max(-1, ...l.keys()) + 1));
    const out = new Map<number, string>();
    const carry: string[] = [];
    for (let i = 0; i < count; i++) {
      const parts: string[] = [];
      levels.forEach((lvl, depth) => {
        if (lvl.has(i)) carry[depth] = lvl.get(i)!;
        if (carry[depth]) parts.push(carry[depth]);
      });
      out.set(i, parts.reverse().join(" / "));
    }
    return out;
  }
  return cachePoints(catXml);
}

function seriesName(serXml: string, index: number): string {
  const tx = first(serXml, "c:tx")?.body;
  if (tx) {
    const cached = [...cachePoints(tx).values()][0];
    if (cached) return cached;
    const direct = first(tx, "c:v")?.body;
    if (direct) return decodeEntities(direct).trim();
  }
  return `Series ${index + 1}`;
}

function titleText(titleXml: string | undefined): string {
  if (!titleXml) return "";
  const rich = paragraphs(titleXml, "a:p").join(" ");
  if (rich) return rich;
  return [...cachePoints(titleXml).values()].join(" ");
}

/** A classic chart part (ppt/charts/chartN.xml) as a titled table of its saved values. */
export function chartText(xml: string): string | null {
  const chart = first(xml, "c:chart")?.body;
  if (!chart) return null;
  const plotStart = chart.indexOf("<c:plotArea");
  const head = plotStart >= 0 ? chart.slice(0, plotStart) : chart;
  const plot = first(chart, "c:plotArea")?.body ?? "";
  let title = titleText(first(head, "c:title")?.body);

  const groups: { type: string; series: { name: string; cats: Map<number, string>; vals: Map<number, string>; scatter: boolean }[] }[] = [];
  let index = 0;
  for (const [type, label] of Object.entries(CHART_TYPES)) {
    for (const group of elements(plot, `c:${type}`)) {
      const dir = attr(first(group.body, "c:barDir")?.tag ?? "", "val");
      const typeLabel = type === "barChart" || type === "bar3DChart" ? (dir === "col" ? label.replace("bar", "column") : label) : label;
      const series = elements(group.body, "c:ser").map(({ body }) => {
        const scatter = type === "scatterChart" || type === "bubbleChart";
        const catXml = first(body, scatter ? "c:xVal" : "c:cat")?.body ?? "";
        const valXml = first(body, scatter ? "c:yVal" : "c:val")?.body ?? "";
        // Values often carry "General" while the visible labels use a format such as "0%".
        const labelFormat = (xml: string) => {
          const lbls = first(xml, "c:dLbls")?.body;
          return lbls ? attr(first(lbls, "c:numFmt")?.tag ?? "", "formatCode") : undefined;
        };
        const cached = first(valXml, "c:formatCode")?.body;
        const fmt = cached && cached !== "General" ? cached : labelFormat(body) ?? labelFormat(group.body) ?? cached;
        const vals = new Map([...cachePoints(valXml)].map(([i, v]) => [i, formatValue(v, fmt)]));
        return { name: seriesName(body, index++), cats: categoryLabels(catXml), vals, scatter };
      });
      if (series.length) groups.push({ type: typeLabel, series });
    }
  }
  const all = groups.flatMap((g) => g.series).slice(0, MAX_CHART_SERIES);
  if (!all.length) return title ? `Chart: ${title}` : null;
  if (!title && all.length === 1 && !/^Series \d+$/.test(all[0].name)) title = all[0].name;

  const axisTitles = ["c:catAx", "c:valAx", "c:dateAx", "c:serAx"]
    .flatMap((ax) => elements(plot, ax).map((a) => titleText(first(a.body, "c:title")?.body)))
    .filter(Boolean);
  const types = [...new Set(groups.map((g) => g.type))].join(" and ");
  const lines = [`Chart: ${title || "Untitled"} (${types} chart)`];
  if (axisTitles.length) lines.push(`Axis titles: ${axisTitles.join("; ")}`);

  const scatter = all.every((s) => s.scatter);
  let truncated = 0;
  if (scatter) {
    lines.push("Series | X | Y");
    for (const s of all) {
      const idx = [...s.vals.keys()].sort((a, b) => a - b);
      for (const i of idx) {
        if (lines.length > MAX_CHART_ROWS + 2) {
          truncated++;
          continue;
        }
        lines.push(`${s.name} | ${s.cats.get(i) ?? String(i + 1)} | ${s.vals.get(i)}`);
      }
    }
  } else {
    const cats = all.find((s) => s.cats.size)?.cats ?? new Map<number, string>();
    const count = Math.max(0, ...all.map((s) => Math.max(-1, ...s.vals.keys()) + 1), Math.max(-1, ...cats.keys()) + 1);
    lines.push(["Category", ...all.map((s) => s.name)].join(" | "));
    for (let i = 0; i < count; i++) {
      if (i >= MAX_CHART_ROWS) {
        truncated = count - MAX_CHART_ROWS;
        break;
      }
      lines.push([cats.get(i) || String(i + 1), ...all.map((s) => s.vals.get(i) ?? "")].join(" | "));
    }
  }
  if (truncated > 0) lines.push(`(${truncated} more data points not shown)`);
  return lines.join("\n");
}

/** A newer chart type part (waterfall, treemap, sunburst, funnel, histogram, box and whisker, map). */
export function chartExText(xml: string): string | null {
  const data = new Map<string, { cats: Map<number, string>; vals: Map<number, string> }>();
  for (const { tag, body } of elements(xml, "cx:data")) {
    const id = attr(tag, "id") ?? String(data.size);
    const strDim = first(body, "cx:strDim")?.body ?? "";
    const levels = elements(strDim, "cx:lvl").map((l) => cachePoints(l.body, "cx:pt", ""));
    const cats = new Map<number, string>();
    const count = Math.max(-1, ...levels.flatMap((l) => [...l.keys()])) + 1;
    for (let i = 0; i < count; i++) {
      // Levels are listed leaf first; show the path from the top level down.
      const parts = levels.map((l) => l.get(i)).filter((v): v is string => Boolean(v));
      cats.set(i, parts.reverse().join(" / "));
    }
    const numLvl = first(first(body, "cx:numDim")?.body ?? "", "cx:lvl");
    const fmt = numLvl ? attr(numLvl.tag, "formatCode") : undefined;
    const vals = new Map([...cachePoints(numLvl?.body ?? "", "cx:pt", "")].map(([i, v]) => [i, formatValue(v, fmt)]));
    data.set(id, { cats, vals });
  }
  const series = elements(xml, "cx:series").slice(0, MAX_CHART_SERIES).map(({ tag, body }, i) => ({
    layout: attr(tag, "layoutId") ?? "chart",
    name: first(first(body, "cx:tx")?.body ?? "", "cx:v")?.body?.trim() || `Series ${i + 1}`,
    data: data.get(attr(first(body, "cx:dataId")?.tag ?? "", "val") ?? "0"),
  }));
  const titleXml = first(xml, "cx:title")?.body;
  const title = titleXml ? paragraphs(titleXml, "a:p").join(" ") || first(titleXml, "cx:v")?.body?.trim() || "" : "";
  if (!series.length) return title ? `Chart: ${title}` : null;
  const layout = series[0].layout.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  const lines = [`Chart: ${title || "Untitled"} (${layout} chart)`];
  const base = series.find((s) => s.data)?.data;
  if (base) {
    lines.push(["Category", ...series.map((s) => s.name)].join(" | "));
    const count = Math.max(base.cats.size, ...series.map((s) => s.data?.vals.size ?? 0));
    for (let i = 0; i < Math.min(count, MAX_CHART_ROWS); i++) {
      lines.push([base.cats.get(i) || String(i + 1), ...series.map((s) => s.data?.vals.get(i) ?? "")].join(" | "));
    }
    if (count > MAX_CHART_ROWS) lines.push(`(${count - MAX_CHART_ROWS} more data points not shown)`);
  }
  return lines.join("\n");
}

/* Connectors between shapes (diagrams drawn by hand) ----------------------- */

const ARROW = (end: string | undefined) => Boolean(end && end !== "none");

/**
 * "A → B" for every connector line glued to two shapes that carry text, so a
 * hand-drawn diagram keeps its flow, not only its labels.
 */
export function connectorFlows(slideXml: string): string[] {
  const labels = new Map<string, string>();
  for (const name of ["p:sp", "p:pic", "p:graphicFrame"]) {
    for (const { body } of elements(slideXml, name)) {
      const cNvPr = first(body, "p:cNvPr");
      const id = cNvPr ? attr(cNvPr.tag, "id") : undefined;
      if (!id) continue;
      const text = paragraphs(body, "a:p").join(" ") || (cNvPr ? attr(cNvPr.tag, "descr") ?? "" : "");
      if (text) labels.set(id, text.length > 120 ? `${text.slice(0, 117)}...` : text);
    }
  }
  const flows: string[] = [];
  for (const { body } of elements(slideXml, "p:cxnSp")) {
    const from = attr(first(body, "a:stCxn")?.tag ?? "", "id");
    const to = attr(first(body, "a:endCxn")?.tag ?? "", "id");
    const a = from ? labels.get(from) : undefined;
    const b = to ? labels.get(to) : undefined;
    if (!a || !b || a === b) continue;
    const ln = first(body, "a:ln")?.body ?? "";
    const atStart = ARROW(attr(first(ln, "a:headEnd")?.tag ?? "", "type"));
    const atEnd = ARROW(attr(first(ln, "a:tailEnd")?.tag ?? "", "type"));
    flows.push(atStart && atEnd ? `${a} ↔ ${b}` : atStart ? `${b} → ${a}` : atEnd ? `${a} → ${b}` : `${a} – ${b}`);
  }
  return [...new Set(flows)];
}

/** Drops the fallback branch of mc:AlternateContent so it is not read twice. */
export const withoutFallbacks = (xml: string) => xml.replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, "");

/* References from a part to its graphics ------------------------------------ */

export interface GraphicRef {
  kind: "diagram" | "chart" | "chartex";
  /** Character offset in the referring part, for ordering. */
  at: number;
  dataPart?: string;
  drawingPart?: string;
  chartPart?: string;
}

/** Finds SmartArt and chart references in a slide or document part and resolves their parts. */
export function graphicRefs(partName: string, xml: string, relsXml: string | undefined): GraphicRef[] {
  const rels = parseRels(relsXml);
  const target = (id: string | undefined) => {
    const r = id ? rels.get(id) : undefined;
    return r && !r.external ? resolvePart(partName, r.target) : undefined;
  };
  const refs: GraphicRef[] = [];
  for (const m of xml.matchAll(/<dgm:relIds\b[^>]*>/g)) {
    const dataPart = target(attr(m[0], "r:dm"));
    if (!dataPart) continue;
    const dataNum = dataPart.match(/(\d+)\.xml$/)?.[1];
    const drawing = [...rels.values()].find(
      (r) => /\/diagramDrawing$/.test(r.type) && r.target.match(/(\d+)\.xml$/)?.[1] === dataNum,
    );
    refs.push({ kind: "diagram", at: m.index ?? 0, dataPart, drawingPart: drawing ? resolvePart(partName, drawing.target) : undefined });
  }
  for (const m of xml.matchAll(/<c:chart\b[^>]*r:id="([^"]+)"[^>]*>/g)) {
    const chartPart = target(m[1]);
    if (chartPart) refs.push({ kind: "chart", at: m.index ?? 0, chartPart });
  }
  for (const m of xml.matchAll(/<cx:chart\b[^>]*r:id="([^"]+)"[^>]*>/g)) {
    const chartPart = target(m[1]);
    if (chartPart) refs.push({ kind: "chartex", at: m.index ?? 0, chartPart });
  }
  return refs.sort((a, b) => a.at - b.at);
}

/** Text for one graphic reference, given the parts that were read. */
export function graphicText(ref: GraphicRef, parts: Record<string, string>): string | null {
  if (ref.kind === "diagram") return smartArtText(ref.dataPart ? parts[ref.dataPart] : undefined, ref.drawingPart ? parts[ref.drawingPart] : undefined);
  const xml = ref.chartPart ? parts[ref.chartPart] : undefined;
  if (!xml) return null;
  return ref.kind === "chart" ? chartText(xml) : chartExText(xml);
}

/** Part names worth decompressing for graphics in a package (prefix: "ppt" or "word"). */
export const graphicPartFilter = (prefix: "ppt" | "word") => (name: string) =>
  name.startsWith(`${prefix}/diagrams/data`) ||
  name.startsWith(`${prefix}/diagrams/drawing`) ||
  (name.startsWith(`${prefix}/charts/`) && /\/chart(Ex)?\d+\.xml$/.test(name));

/** Summary flag for the reviewer about graphics that were read (or could not be). */
export function graphicsWarning(read: { diagrams: number; charts: number; unreadable: number; connectors: number }): string[] {
  const out: string[] = [];
  const parts: string[] = [];
  if (read.diagrams) parts.push(`${read.diagrams} SmartArt diagram${read.diagrams === 1 ? "" : "s"}`);
  if (read.charts) parts.push(`${read.charts} chart${read.charts === 1 ? "" : "s"}`);
  if (read.connectors) parts.push(`connector lines on ${read.connectors} slide${read.connectors === 1 ? "" : "s"}`);
  if (parts.length) {
    out.push(
      `Read ${parts.join(", ")}. Chart values come from the data saved in the file and diagrams are shown as outlines or flows; check them in review.`,
    );
  }
  if (read.unreadable) out.push(`${read.unreadable} diagram or chart could not be read; describe it in text if it matters.`);
  return out;
}

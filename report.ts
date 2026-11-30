import type { DocumentRecord, DroppedClaim, EvidenceMatrixRow, Finding } from "../data/types";
import { confidenceWithPasses } from "../data/derive";

export interface ReportInput {
  summary: string;
  findings: Finding[];
  dropped: DroppedClaim[];
  matrix: EvidenceMatrixRow[];
  limitations: string[];
  documents: DocumentRecord[];
  approvedBy: string;
  approvedAt: string;
}

const docName = (docs: DocumentRecord[], id: string) => docs.find((d) => d.id === id)?.fileName ?? id;

export function buildMarkdown(r: ReportInput): string {
  const lines: string[] = [];
  lines.push("# Cross-document compliance review — Corvane Freight Systems");
  lines.push("");
  lines.push("> SAMPLE REPORT — generated from fictional demo documents in SAN AgenticFlow.");
  lines.push("");
  lines.push(`Approved by ${r.approvedBy} on ${new Date(r.approvedAt).toUTCString()}`);
  lines.push("");
  lines.push("## Executive summary", "", r.summary, "");
  lines.push("## Evidence matrix", "");
  const ids = r.documents.map((d) => d.id);
  lines.push(`| Topic | ${r.documents.map((d) => d.name).join(" | ")} |`);
  lines.push(`|---|${ids.map(() => "---").join("|")}|`);
  for (const row of r.matrix) {
    lines.push(`| ${row.topic} | ${ids.map((id) => { const c = row.cells[id]; return c ? `${c.stance.toUpperCase()}: ${c.text}${c.cite ? ` (${c.cite})` : ""}` : "—"; }).join(" | ")} |`);
  }
  lines.push("", "## Findings", "");
  for (const f of r.findings) {
    lines.push(`### ${f.id} · ${f.topic} (${f.kind === "conflict" ? "Conflict" : "Missing evidence"}, ${f.severity} severity)`);
    lines.push("", f.statement, "");
    lines.push(`Verification: ${f.verification.replace("_", " ")} · Confidence: ${confidenceWithPasses(f)}`, "");
    for (const c of f.citations) lines.push(`- ${docName(r.documents, c.docId)}, p.${c.page} ${c.section}: "${c.quote}"`);
    lines.push("", `Recommendation: ${f.recommendation}`, "");
  }
  if (r.dropped.length) {
    lines.push("## Claims removed during verification", "");
    for (const d of r.dropped) lines.push(`- ${d.statement} — ${d.reason}`);
    lines.push("");
  }
  lines.push("## Limitations", "");
  for (const l of r.limitations) lines.push(`- ${l}`);
  lines.push("", "## Sources", "");
  for (const d of r.documents) lines.push(`- ${d.fileName} (v${d.version}, ${d.pages} pages)`);
  return lines.join("\n");
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function buildPrintableHtml(r: ReportInput): string {
  const ids = r.documents.map((d) => d.id);
  const rows = r.matrix
    .map((row) => `<tr><th>${esc(row.topic)}</th>${ids.map((id) => { const c = row.cells[id]; return `<td class="${c?.stance ?? ""}">${c ? `<b>${esc(c.stance)}</b><br>${esc(c.text)}${c.cite ? `<br><small>${esc(c.cite)}</small>` : ""}` : "—"}</td>`; }).join("")}</tr>`)
    .join("");
  const finds = r.findings
    .map((f) => `<section><h3>${esc(f.id)} · ${esc(f.topic)} <small>${f.kind === "conflict" ? "Conflict" : "Missing evidence"} · ${esc(f.severity)} severity · ${esc(f.verification.replace("_", " "))} · confidence ${confidenceWithPasses(f)}</small></h3><p>${esc(f.statement)}</p><ul>${f.citations.map((c) => `<li>${esc(docName(r.documents, c.docId))}, p.${c.page} ${esc(c.section)} — “${esc(c.quote)}”</li>`).join("")}</ul><p><b>Recommendation:</b> ${esc(f.recommendation)}</p></section>`)
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Compliance review — Corvane (sample)</title><style>
  body{font:13px/1.5 Georgia,serif;color:#0c1830;max-width:780px;margin:32px auto;padding:0 24px}
  h1{font-size:24px;margin:0 0 4px}h2{font-size:16px;margin:28px 0 8px;border-bottom:1px solid #ccd;padding-bottom:4px}h3{font-size:14px;margin:18px 0 4px}h3 small{font-weight:normal;color:#5f6e88;font-size:11px}
  .banner{background:#fff4dc;border:1px dashed #d48e05;padding:6px 10px;font:11px monospace;margin:10px 0}
  table{border-collapse:collapse;width:100%;font:11px/1.4 sans-serif}th,td{border:1px solid #dfe4ed;padding:6px;text-align:left;vertical-align:top}.conflicts{background:#fde8e8}.silent{color:#7f90ae}
  </style></head><body>
  <h1>Cross-document compliance review</h1><div>Corvane Freight Systems · approved by ${esc(r.approvedBy)} · ${esc(new Date(r.approvedAt).toUTCString())}</div>
  <div class="banner">SAMPLE REPORT — generated from fictional demo documents in SAN AgenticFlow</div>
  <h2>Executive summary</h2><p>${esc(r.summary)}</p>
  <h2>Evidence matrix</h2><table><tr><th>Topic</th>${r.documents.map((d) => `<th>${esc(d.name)}</th>`).join("")}</tr>${rows}</table>
  <h2>Findings &amp; recommendations</h2>${finds}
  ${r.dropped.length ? `<h2>Claims removed during verification</h2><ul>${r.dropped.map((d) => `<li>${esc(d.statement)} — ${esc(d.reason)}</li>`).join("")}</ul>` : ""}
  <h2>Limitations</h2><ul>${r.limitations.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
  <h2>Sources</h2><ul>${r.documents.map((d) => `<li>${esc(d.fileName)} (v${esc(d.version)}, ${d.pages} pages)</li>`).join("")}</ul>
  <script>window.onload=function(){window.print()}</script></body></html>`;
}

import { describe, expect, it } from "vitest";
import { confidenceWithPasses, deriveConfidence, summarize, validateUpload } from "./derive";
import { dailyStats, documents, findings, runs } from "./fixtures";

describe("summarize", () => {
  it("counts only indexed documents and their chunks", () => {
    const s = summarize(documents, dailyStats, runs);
    expect(s.indexedDocuments).toBe(3);
    expect(s.indexedChunks).toBe(142);
    expect(s.failedDocuments).toBe(1);
    expect(s.processingDocuments).toBe(1);
  });

  it("derives run totals from daily stats", () => {
    const s = summarize(documents, dailyStats, runs);
    expect(s.totalRuns).toBe(s.succeededRuns + s.failedRuns);
    expect(s.successRate).toBeCloseTo(s.succeededRuns / s.totalRuns);
  });

  it("returns nulls instead of invented numbers when there is no data", () => {
    const s = summarize([], [], []);
    expect(s.successRate).toBeNull();
    expect(s.avgLatencyMs).toBeNull();
  });
});

describe("confidence", () => {
  it("is low for unsupported claims", () => {
    expect(deriveConfidence({ verification: "unsupported", citations: [], kind: "conflict" })).toBe("low");
  });
  it("is high only for conflicts cited in two documents", () => {
    const f = findings.find((x) => x.id === "F1")!;
    expect(deriveConfidence(f)).toBe("high");
  });
  it("upgrades absence claims only after a second retrieval pass", () => {
    expect(confidenceWithPasses(findings.find((x) => x.id === "G1")!)).toBe("high");
    expect(confidenceWithPasses(findings.find((x) => x.id === "G3")!)).toBe("medium");
  });
});

describe("validateUpload", () => {
  it("accepts supported types", () => {
    expect(validateUpload("policy.PDF", 1000)).toEqual({ ok: true, type: "PDF" });
  });
  it("rejects unsupported, empty and oversize files", () => {
    expect(validateUpload("x.exe", 10).ok).toBe(false);
    expect(validateUpload("x.txt", 0).ok).toBe(false);
    expect(validateUpload("x.csv", 26 * 1024 * 1024).ok).toBe(false);
  });
});

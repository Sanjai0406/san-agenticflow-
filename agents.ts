import { FileText, Network, ScanSearch, Search, ShieldCheck, Cpu, type LucideIcon } from "lucide-react";
import type { AgentId } from "../data/types";

export const agentIcon: Record<AgentId | "system", LucideIcon> = {
  orchestrator: Network,
  retrieval: Search,
  analysis: ScanSearch,
  verification: ShieldCheck,
  report: FileText,
  system: Cpu,
};

export const agentLabel: Record<AgentId | "system", string> = {
  orchestrator: "Orchestrator",
  retrieval: "Retrieval",
  analysis: "Analysis",
  verification: "Verification",
  report: "Report",
  system: "System",
};

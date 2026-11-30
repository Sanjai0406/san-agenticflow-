import {
  Bot,
  FileSearch,
  FlaskConical,
  LayoutDashboard,
  Library,
  MessagesSquare,
  ScrollText,
  Settings,
  SquarePen,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Module slug from fixtures.modules when the screen is a roadmap preview. */
  module?: string;
}

export const NAV: NavItem[] = [
  { to: "/app", label: "Overview", icon: LayoutDashboard },
  { to: "/app/knowledge", label: "Knowledge Base", icon: Library },
  { to: "/app/documents", label: "Document Intelligence", icon: FileSearch, module: "documents" },
  { to: "/app/agents", label: "AI Agent Workspace", icon: Bot },
  { to: "/app/workflows", label: "Workflow Builder", icon: Workflow, module: "workflows" },
  { to: "/app/playground", label: "RAG Playground", icon: MessagesSquare, module: "playground" },
  { to: "/app/prompts", label: "Prompt Studio", icon: SquarePen, module: "prompts" },
  { to: "/app/evaluation", label: "Evaluation Lab", icon: FlaskConical, module: "evaluation" },
  { to: "/app/logs", label: "Execution Logs", icon: ScrollText, module: "logs" },
  { to: "/app/settings", label: "Settings", icon: Settings, module: "settings" },
];

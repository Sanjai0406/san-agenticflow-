import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import "./index.css";
import AppShell from "./components/AppShell";
import Landing from "./pages/Landing";
import Overview from "./pages/Overview";
import KnowledgeBase from "./pages/KnowledgeBase";
import AgentWorkspace from "./pages/AgentWorkspace";
import ModulePreview from "./pages/ModulePreview";
import NotFound from "./pages/NotFound";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/app" element={<AppShell />}>
          <Route index element={<Overview />} />
          <Route path="knowledge" element={<KnowledgeBase />} />
          <Route path="agents" element={<AgentWorkspace />} />
          <Route path=":module" element={<ModulePreview />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);

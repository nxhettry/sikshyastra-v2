"use client";

import { FileSpreadsheet, Grid3X3, Sparkles, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AutoMatchPanel } from "./AutoMatchPanel";
import { BulkUnlinkPanel } from "./BulkUnlinkPanel";
import { SectionGridPanel } from "./SectionGridPanel";
import { useUrlState } from "./useUrlState";

const TOOLS = [
  { key: "grid", label: "Section grid", icon: Grid3X3, manageOnly: false },
  { key: "match", label: "Auto-match by name", icon: Sparkles, manageOnly: false },
  { key: "unlink", label: "Bulk unlink", icon: Unlink, manageOnly: true },
] as const;

type ToolKey = (typeof TOOLS)[number]["key"];

export function BulkToolsTab({ canManage, onOpenCsv }: { canManage: boolean; onOpenCsv: () => void }) {
  const { get, set } = useUrlState();
  const available = TOOLS.filter((tool) => canManage || !tool.manageOnly);
  const active = (available.find((tool) => tool.key === get("tool"))?.key ?? "grid") as ToolKey;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {available.map((tool) => (
          <Button
            key={tool.key}
            variant={active === tool.key ? "default" : "outline"}
            className="gap-2"
            onClick={() => set({ tool: tool.key })}
          >
            <tool.icon className="h-4 w-4" /> {tool.label}
          </Button>
        ))}
        {canManage && (
          <Button variant="outline" className="gap-2" onClick={onOpenCsv}>
            <FileSpreadsheet className="h-4 w-4" /> Bulk link from file
          </Button>
        )}
      </div>

      {active === "grid" && <SectionGridPanel canManage={canManage} />}
      {active === "match" && <AutoMatchPanel canManage={canManage} />}
      {active === "unlink" && canManage && <BulkUnlinkPanel />}
    </div>
  );
}

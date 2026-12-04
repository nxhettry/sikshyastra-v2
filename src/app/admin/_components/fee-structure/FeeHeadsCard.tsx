"use client";

import { memo, useCallback, useState } from "react";
import { Check, Loader2, Pencil, Plus, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useCreateFeeHead, useFeeHeads, useUpdateFeeHead } from "@/hooks/useFeeHeads";
import type { FeeHead } from "@/service/accounting/api";

const MAX_LABEL = 60;

interface RowProps {
  head: FeeHead;
  canManage: boolean;
}

const FeeHeadRow = memo(function FeeHeadRow({ head, canManage }: RowProps) {
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(head.label);
  const update = useUpdateFeeHead();
  const { mutate } = update;

  const startEdit = useCallback(() => {
    setLabel(head.label);
    setEditing(true);
  }, [head.label]);
  const cancel = useCallback(() => setEditing(false), []);
  const saveLabel = useCallback(() => {
    const trimmed = label.trim();
    if (!trimmed || trimmed === head.label) return setEditing(false);
    mutate({ id: head.id, label: trimmed }, { onSuccess: () => setEditing(false) });
  }, [mutate, head.id, head.label, label]);
  const toggleActive = useCallback(
    (isActive: boolean) => mutate({ id: head.id, isActive }),
    [mutate, head.id],
  );

  return (
    <tr className="border-t border-gray-100 dark:border-gray-700">
      <td className="px-3 py-2 text-sm">
        {editing ? (
          <div className="flex items-center gap-1">
            <Input
              value={label}
              maxLength={MAX_LABEL}
              onChange={(e) => setLabel(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && saveLabel()}
              className="h-8 text-sm"
              autoFocus
            />
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={saveLabel} disabled={update.isPending}>
              <Check className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={cancel}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <span className={head.isActive ? "text-gray-800 dark:text-gray-200" : "text-gray-400 line-through"}>
            {head.label}
          </span>
        )}
      </td>
      <td className="px-3 py-2 font-mono text-xs text-gray-500">{head.key}</td>
      <td className="px-3 py-2">
        <Badge variant="outline" className="text-[10px]">
          {head.isSystem ? "System" : "Custom"}
        </Badge>
      </td>
      <td className="px-3 py-2">
        <Switch
          checked={head.isActive}
          onCheckedChange={toggleActive}
          disabled={!canManage || head.isSystem || update.isPending}
        />
      </td>
      <td className="px-3 py-2 text-right">
        {canManage && !editing && (
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={startEdit}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        )}
      </td>
    </tr>
  );
});

const AddFeeHead = memo(function AddFeeHead() {
  const [label, setLabel] = useState("");
  const create = useCreateFeeHead();
  const { mutate } = create;

  const submit = useCallback(() => {
    const trimmed = label.trim();
    if (trimmed) mutate({ label: trimmed }, { onSuccess: () => setLabel("") });
  }, [mutate, label]);

  return (
    <div className="flex gap-2">
      <Input
        value={label}
        maxLength={MAX_LABEL}
        placeholder="New fee head, e.g. Lab Fee"
        onChange={(e) => setLabel(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        className="h-9 max-w-xs"
      />
      <Button size="sm" onClick={submit} disabled={!label.trim() || create.isPending} className="gap-1">
        {create.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
        Add
      </Button>
    </div>
  );
});

export function FeeHeadsCard({ canManage }: { canManage: boolean }) {
  const { data: heads = [], isLoading } = useFeeHeads();

  return (
    <div className="space-y-3">
      <div>
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">Fee heads</h4>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          The fee types used in fee rules, charges and scholarships. Inactive heads stay on
          past records but can&apos;t be picked for new ones.
        </p>
      </div>
      {canManage && <AddFeeHead />}
      {isLoading ? (
        <p className="flex items-center gap-1 text-xs text-gray-400">
          <Loader2 className="h-3 w-3 animate-spin" /> Loading…
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-100 dark:border-gray-700">
          <table className="w-full">
            <thead className="bg-gray-50 text-left text-xs text-gray-500 dark:bg-gray-900">
              <tr>
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Key</th>
                <th className="px-3 py-2 font-medium">Type</th>
                <th className="px-3 py-2 font-medium">Active</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {heads.map((head) => (
                <FeeHeadRow key={head.id} head={head} canManage={canManage} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

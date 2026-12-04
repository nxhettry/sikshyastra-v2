import { memo, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FormFieldProps {
  id?: string;
  label: string;
  error?: string;
  hint?: string;
  locked?: boolean;
  wide?: boolean;
  children: ReactNode;
}

export const FormField = memo(function FormField({
  id,
  label,
  error,
  hint,
  locked,
  wide,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1", wide && "md:col-span-2")}>
      <div className="flex items-center gap-2">
        <Label htmlFor={id}>{label}</Label>
        {locked && (
          <Badge variant="secondary" className="text-xs">
            Locked
          </Badge>
        )}
      </div>
      {children}
      {hint && !error && <p className="text-xs text-gray-500">{hint}</p>}
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
});

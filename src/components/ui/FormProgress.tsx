"use client";
import { Progress } from "@/components/ui/progress";

interface FormProgressProps {
  totalSteps: number;
  completedSteps: number;
}

/** Compact progress bar that sticks just below the fixed top nav (h-16). */
export function FormProgress({ totalSteps, completedSteps }: FormProgressProps) {
  const progress = totalSteps > 0 ? Math.min(100, (completedSteps / totalSteps) * 100) : 0;

  return (
    <div className="sticky top-16 z-30 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Progress value={progress} className="h-1.5 flex-1" />
        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
          {completedSteps} of {totalSteps} sections
        </span>
      </div>
    </div>
  );
}

"use client";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { toast } from "sonner";
import { fieldClass } from "@/components/ui/Field";

export function ClientCommentForm({ action }: { action: (formData: FormData) => Promise<void> }) {
  const [value, setValue] = useState("");
  return (
    <form action={action} className="space-y-2" onSubmit={() => { setValue(""); toast.success("Comment posted"); }}>
      <textarea name="content" value={value} onChange={(e) => setValue(e.target.value)} className={`${fieldClass} h-24`} required placeholder="Write a comment" />
      <div className="flex justify-end">
        <Button size="sm">Comment</Button>
      </div>
    </form>
  );
}


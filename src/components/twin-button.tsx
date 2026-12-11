"use client";
import { openTwin } from "@/components/twin";
import { ACCENT } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { MessageCircle } from "lucide-react";

export default function TwinButton({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <button
      type="button"
      onClick={() => openTwin()}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg font-medium transition-opacity hover:opacity-90",
        size === "lg" ? "h-10 px-5 text-sm border bg-background hover:bg-muted" : `h-9 px-4 text-sm ${ACCENT.solid}`
      )}
    >
      <MessageCircle className="size-4" /> Interview my digital twin
    </button>
  );
}

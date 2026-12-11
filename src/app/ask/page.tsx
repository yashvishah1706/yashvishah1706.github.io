import TwinChat from "@/components/twin-chat";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Interview my digital twin" };

export default function Ask() {
  return <TwinChat />;
}

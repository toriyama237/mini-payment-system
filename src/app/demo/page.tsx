import type { Metadata } from "next";
import { DemoPage } from "@/components/demo-page";

export const metadata: Metadata = { title: "Scenarios | Mini Payment System" };

export default function Demo() {
  return <DemoPage />;
}

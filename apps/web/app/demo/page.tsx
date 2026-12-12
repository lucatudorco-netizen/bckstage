import type { Metadata } from "next";
import { DemoPlayer } from "@/components/demo/DemoPlayer";

// Guided demo with 6teenmolly's data (plan/18-guide-demo-mode.md). Calls no API.
export const metadata: Metadata = { title: "Backstage · Demo" };

export default function DemoPage() {
  return <DemoPlayer />;
}

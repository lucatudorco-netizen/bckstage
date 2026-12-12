import { DevScenarios } from "./scenarios";

// Developer page (P0): jump into a ready-made state. Only works while DEMO_MODE is on.
export default function DevPage() {
  return (
    <main className="mx-auto max-w-[480px] px-4 py-8">
      <h1 className="text-xl font-semibold">Dev scenarios</h1>
      <p className="mt-1 text-sm text-muted-foreground">Each button resets a demo artist into that state and signs you in as them.</p>
      <DevScenarios />
    </main>
  );
}

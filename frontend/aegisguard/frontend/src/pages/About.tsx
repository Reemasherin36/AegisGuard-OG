import Card from "../components/app/Card";

const steps = ["Intent", "Classifier", "RAG", "LLM draft", "Verifier", "Repair loop", "Risk score", "Gateway policy", "Approval", "Simulated network"];

export default function About() {
  return (
    <div className="max-w-3xl space-y-4">
      <Card title="Architecture">
        <p className="mb-3 text-sm">The language model only proposes. IntentGuard verifies every draft configuration; the AegisAgent gateway checks every tool call and records a hash-chained receipt. Fail-closed.</p>
        <ol className="flex flex-wrap gap-2 text-xs">{steps.map((s, i) => (
          <li key={s} className="rounded-full border border-border px-3 py-1 font-mono">{i + 1}. {s}</li>))}</ol>
      </Card>
      <Card title="Limitations">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Runs on a simulated network (Batfish example snapshot). It never controls real devices.</li>
          <li>The "unsafe" training configurations are fault-injected copies of real ones.</li>
          <li>The rule-based verifier is a stand-in when Batfish is not running.</li>
        </ul>
      </Card>
    </div>
  );
}

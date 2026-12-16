import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateInsight, type InsightInput } from "@/lib/hazards/ai.functions";

export function AiInsights({ evidence, disabled }: { evidence: InsightInput; disabled: boolean }) {
  const run = useServerFn(generateInsight);
  const [question, setQuestion] = useState("");
  const [text, setText] = useState(""),
    [error, setError] = useState<string | null>(null),
    [busy, setBusy] = useState(false);
  const signature = JSON.stringify(evidence);
  const [lastSignature, setLastSignature] = useState("");
  useEffect(() => {
    setError(null);
  }, [signature]);
  const request = async () => {
    setBusy(true);
    setError(null);
    setText("");
    try {
      const r = await run({ data: { ...evidence, question } });
      setText(r.text);
      setError(r.error);
      setLastSignature(signature);
    } catch {
      setError(
        "AI analysis could not complete. Your question is retained; no generated insights have been substituted.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="border-t border-border pt-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Sparkles className="size-4 text-primary" />
        AI Intelligence
      </h2>
      <p className="my-2 text-xs text-muted-foreground">
        Evidence-bound interpretation of the displayed observations. Not a validated forecast or
        official warning.
      </p>
      <label className="sr-only" htmlFor="insight-question">
        Question about the displayed disaster data
      </label>
      <textarea
        id="insight-question"
        maxLength={400}
        rows={2}
        placeholder="What changed in the selected region?"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        className="mb-2 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-xs"
      />
      <Button size="sm" disabled={busy || disabled} onClick={request}>
        {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
        {busy ? "Analyzing observations…" : "Generate intelligence"}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {error}
        </p>
      )}
      {text && (
        <div className="mt-3 space-y-2 text-xs leading-relaxed">
          {lastSignature !== signature && (
            <p className="text-primary">
              Filters changed. This summary reflects the previous selection; generate a new
              analysis.
            </p>
          )}
          {text
            .split("\n")
            .filter(Boolean)
            .map((line, i) =>
              /^#{1,6}\s/.test(line) ? (
                <h3 key={i} className="pt-2 font-semibold">
                  {line.replace(/^#{1,6}\s/, "").replaceAll("**", "")}
                </h3>
              ) : (
                <p key={i}>{line.replaceAll("**", "")}</p>
              ),
            )}
        </div>
      )}
    </section>
  );
}

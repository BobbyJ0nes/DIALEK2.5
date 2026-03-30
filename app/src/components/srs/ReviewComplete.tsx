import { CheckCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

export function ReviewComplete() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] px-8 py-12 text-center">
      <div className="mb-6 text-green-500">
        <CheckCircle className="h-12 w-12" strokeWidth={1.5} />
      </div>

      <h2 className="font-mono text-lg uppercase tracking-wide text-foreground mb-2">
        All caught up
      </h2>

      <p className="text-sm text-muted-foreground max-w-sm mb-8">
        You've completed all your due reviews. Next review session will be ready tomorrow.
      </p>

      <div className="flex gap-4">
        <button
          onClick={() => navigate("/conversation")}
          className="border border-border bg-card hover:bg-muted/50 px-6 py-2.5 font-mono text-xs uppercase tracking-wide transition-colors"
        >
          Start Conversation
        </button>
        <button
          onClick={() => navigate("/progress")}
          className="border border-foreground bg-foreground text-background hover:bg-foreground/90 px-6 py-2.5 font-mono text-xs uppercase tracking-wide transition-colors"
        >
          View Progress
        </button>
      </div>
    </div>
  );
}

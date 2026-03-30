import { MessageBubble } from "./MessageBubble";
import type { ConversationMessage, MessageAnalysis, Highlight } from "@/lib/types";

interface ConversationListProps {
  messages: ConversationMessage[];
  analysisMap: Map<number, MessageAnalysis>;
  onHighlightClick: (highlight: Highlight) => void;
  hoveredHighlightId: string | null;
  onHighlightHover: (id: string | null) => void;
}

export function ConversationList({
  messages,
  analysisMap,
  onHighlightClick,
  hoveredHighlightId,
  onHighlightHover,
}: ConversationListProps) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="divide-y divide-border px-8 py-4">
        {messages.map((message, index) => (
          <MessageBubble
            key={index}
            role={message.role}
            content={message.content}
            analysis={analysisMap.get(index)}
            onHighlightClick={onHighlightClick}
            hoveredHighlightId={hoveredHighlightId}
            onHighlightHover={onHighlightHover}
          />
        ))}
      </div>
    </div>
  );
}

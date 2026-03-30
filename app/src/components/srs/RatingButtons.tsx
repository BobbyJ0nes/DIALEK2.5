import type { Rating } from "@/lib/types";
import { cn } from "@/lib/utils";

interface RatingButtonsProps {
  onRate: (rating: Rating) => void;
}

const ratings: { value: Rating; label: string; color: string }[] = [
  { value: 1, label: "Again", color: "border-red-400 hover:bg-red-50 text-red-700" },
  { value: 2, label: "Hard", color: "border-amber-400 hover:bg-amber-50 text-amber-700" },
  { value: 3, label: "Good", color: "border-green-400 hover:bg-green-50 text-green-700" },
  { value: 4, label: "Easy", color: "border-blue-400 hover:bg-blue-50 text-blue-700" },
];

export function RatingButtons({ onRate }: RatingButtonsProps) {
  return (
    <div className="flex items-center justify-center gap-3 px-8 py-6">
      {ratings.map((r) => (
        <button
          key={r.value}
          onClick={() => onRate(r.value)}
          className={cn(
            "flex-1 max-w-[120px] border-2 py-3 font-mono text-sm uppercase tracking-wide transition-all",
            r.color
          )}
          data-testid={`rating-${r.label.toLowerCase()}`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

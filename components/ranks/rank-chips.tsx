import { Award } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { rankLevelLabel, rankTone } from "@/lib/ranks-ui";
import type { MemberRank } from "@/lib/queries/classmates";

export function RankChips({
  ranks,
  emptyLabel = "ยังไม่ได้รับยศพิเศษ",
  className,
}: {
  ranks: Pick<MemberRank, "id" | "name" | "rank_level" | "effective_from">[];
  emptyLabel?: string;
  className?: string;
}) {
  if (ranks.length === 0) {
    return <p className={`text-xs text-muted ${className ?? ""}`}>{emptyLabel}</p>;
  }

  return (
    <div className={`flex flex-wrap gap-1.5 ${className ?? ""}`}>
      {ranks.map((rank) => (
        <Badge
          key={`${rank.id}-${rank.effective_from}`}
          tone={rankTone(rank.rank_level)}
          title={`Rank Level ${rank.rank_level} · ${rankLevelLabel(rank.rank_level)}`}
        >
          <Award className="size-3" />
          {rank.name}
        </Badge>
      ))}
    </div>
  );
}

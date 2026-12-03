import { ShieldCheck, RotateCcw, Award } from "lucide-react";

export default function TrustBadges() {
  return (
    <div className="flex flex-wrap gap-4 text-xs text-gray-600">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-[color:var(--accent)]" />
        <span>Certified purity</span>
      </div>

      <div className="flex items-center gap-2">
        <Award className="w-4 h-4 text-[color:var(--accent)]" />
        <span>BIS Hallmarked</span>
      </div>

      <div className="flex items-center gap-2">
        <RotateCcw className="w-4 h-4 text-[color:var(--accent)]" />
        <span>Easy returns</span>
      </div>
    </div>
  );
}

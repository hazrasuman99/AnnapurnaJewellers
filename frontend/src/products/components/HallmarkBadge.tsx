interface Props {
  huid: string;
  purityName: string;
}

export default function HallmarkBadge({ huid, purityName }: Props) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
      <svg
        className="h-3.5 w-3.5 text-amber-600"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      BIS Hallmarked · {purityName} · HUID: {huid}
    </div>
  );
}

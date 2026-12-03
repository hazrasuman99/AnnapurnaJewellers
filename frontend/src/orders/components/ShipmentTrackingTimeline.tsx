import { useEffect, useState } from "react";
import { getOrderTracking, type ShipmentTracking } from "../../services/trackingApi";

interface Props {
  orderId: string;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ShipmentTrackingTimeline({ orderId }: Props) {
  const [tracking, setTracking] = useState<ShipmentTracking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    getOrderTracking(orderId)
      .then(setTracking)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-5 animate-pulse">
        <div className="h-4 w-40 bg-gray-100 rounded mb-4" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-10 bg-gray-100 rounded mb-2" />
        ))}
      </div>
    );
  }

  if (error || !tracking) return null;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">Shipment Tracking</h2>
        {tracking.trackingUrl && (
          <a
            href={tracking.trackingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-amber-700 hover:underline"
          >
            Track on {tracking.providerName} →
          </a>
        )}
      </div>

      {/* AWB + ETA */}
      <div className="mb-4 rounded-lg bg-gray-50 px-4 py-3 text-xs text-gray-600 flex flex-wrap gap-4">
        <div>
          <span className="text-gray-400">AWB </span>
          <span className="font-mono font-medium text-gray-800">{tracking.awbCode}</span>
        </div>
        <div>
          <span className="text-gray-400">Via </span>
          <span className="font-medium text-gray-800">{tracking.providerName}</span>
        </div>
        {tracking.estimatedDelivery && (
          <div>
            <span className="text-gray-400">ETA </span>
            <span className="font-medium text-gray-800">
              {new Date(tracking.estimatedDelivery).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "long",
              })}
            </span>
          </div>
        )}
      </div>

      {/* Current status pill */}
      <div className="mb-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-medium text-blue-800">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-500 inline-block animate-pulse" />
          {tracking.currentStatus}
        </span>
      </div>

      {/* Timeline */}
      {tracking.events.length > 0 && (
        <ol className="relative ml-2 border-l border-gray-200 space-y-0">
          {tracking.events.map((ev, idx) => (
            <li key={idx} className="ml-5 pb-5 last:pb-0">
              <span
                className={`absolute -left-[9px] flex h-4.5 w-4.5 items-center justify-center rounded-full ring-4 ring-white ${
                  idx === 0
                    ? "bg-blue-600"
                    : "bg-gray-300"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-white" />
              </span>
              <div className="pl-1">
                <p className="text-xs font-semibold text-gray-800">{ev.status}</p>
                <p className="text-xs text-gray-500">{ev.location}</p>
                {ev.description && (
                  <p className="text-xs text-gray-500 italic">{ev.description}</p>
                )}
                <p className="text-xs text-gray-400 mt-0.5">{formatDate(ev.occurredAt)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

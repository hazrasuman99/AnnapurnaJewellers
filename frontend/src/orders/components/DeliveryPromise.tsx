type Props = {
  from: string;
  to: string;
  basis: string;
};

export default function DeliveryPromise({ from, to, basis }: Props) {
  return (
    <div className="mt-6 rounded-lg border p-4 text-sm">
      <p className="text-gray-500">Expected delivery</p>
      <p className="font-medium">
        {from} – {to}
      </p>
      <p className="text-xs text-gray-400 mt-1">
        ({basis.replace(/([A-Z])/g, " $1").trim()})
      </p>
    </div>
  );
}

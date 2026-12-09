interface VariantDiamond {
  id: string;
  shape: string;
  caratWeight: number;
  cut: string;
  colour: string;
  clarity: string;
  certificateNumber?: string;
  pieces: number;
}

interface Props {
  diamonds: VariantDiamond[];
}

export default function DiamondSpecTable({ diamonds }: Props) {
  if (!diamonds || diamonds.length === 0) return null;

  return (
    <div className="mt-6">
      <h3 className="text-sm font-semibold text-gray-800 mb-2 uppercase tracking-wide">
        Diamond Details
      </h3>
      <div className="overflow-x-auto rounded-lg border border-gray-100">
        <table className="min-w-full text-sm">
          <thead className="bg-amber-50 text-gray-600 text-xs uppercase">
            <tr>
              {["Shape", "Carat", "Cut", "Colour", "Clarity", "Pcs", "Certificate"].map((h) => (
                <th key={h} className="px-3 py-2 text-left font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {diamonds.map((d) => (
              <tr key={d.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-3 py-2 capitalize">{d.shape}</td>
                <td className="px-3 py-2">{d.caratWeight.toFixed(2)}</td>
                <td className="px-3 py-2">{d.cut}</td>
                <td className="px-3 py-2">{d.colour}</td>
                <td className="px-3 py-2">{d.clarity}</td>
                <td className="px-3 py-2">{d.pieces}</td>
                <td className="px-3 py-2 text-xs text-gray-500">
                  {d.certificateNumber || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

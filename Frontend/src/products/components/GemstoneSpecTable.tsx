interface VariantGemstone {
  id: string;
  stoneType: string;
  caratWeight: number;
  colour: string;
  quality: string;
  pieces: number;
}

interface Props {
  gemstones: VariantGemstone[];
}

export default function GemstoneSpecTable({ gemstones }: Props) {
  if (!gemstones || gemstones.length === 0) return null;

  return (
    <div className="mt-6">
      <h3 className="text-sm font-semibold text-gray-800 mb-2 uppercase tracking-wide">
        Gemstone Details
      </h3>
      <div className="overflow-x-auto rounded-lg border border-gray-100">
        <table className="min-w-full text-sm">
          <thead className="bg-green-50 text-gray-600 text-xs uppercase">
            <tr>
              {["Stone", "Carat", "Colour", "Quality", "Pcs"].map((h) => (
                <th key={h} className="px-3 py-2 text-left font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {gemstones.map((g) => (
              <tr key={g.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-3 py-2 capitalize">{g.stoneType}</td>
                <td className="px-3 py-2">{g.caratWeight.toFixed(2)}</td>
                <td className="px-3 py-2">{g.colour}</td>
                <td className="px-3 py-2">{g.quality}</td>
                <td className="px-3 py-2">{g.pieces}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

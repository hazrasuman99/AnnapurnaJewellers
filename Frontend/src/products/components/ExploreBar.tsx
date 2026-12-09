type ExploreBarProps = {
  selectedOccasion: string | null;
  selectedStyle: string | null;
  selectedMetal: string | null;
  sortOption: string;

  onOccasionChange: (value: string | null) => void;
  onStyleChange: (value: string | null) => void;
  onMetalChange: (value: string | null) => void;
  onSortChange: (value: string) => void;
};

const OCCASIONS = ["Wedding", "Daily Wear", "Gifting", "Festive"];
const STYLES = ["Minimal", "Timeless", "Statement", "Bold"];
export const METALS = ["Gold", "Diamond", "Silver"];

export default function ExploreBar({
  selectedOccasion,
  selectedStyle,
  selectedMetal,
  sortOption,
  onOccasionChange,
  onStyleChange,
  onMetalChange,
  onSortChange,
}: ExploreBarProps) {
  return (
    <section className="border-b bg-white">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
        {/* Shop by metal */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-gray-500 min-w-fit">Shop by metal:</span>
          {METALS.map((metal) => {
            const active = selectedMetal === metal;
            return (
              <button
                key={metal}
                onClick={() => onMetalChange(active ? null : metal)}
                aria-pressed={active}
                className={`px-4 py-1.5 rounded-full text-sm transition-all
                  ${active ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
              >
                {metal}
              </button>
            );
          })}
        </div>

        {/* Explore by Occasion */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-gray-500 min-w-fit">
            Explore by occasion:
          </span>

          {OCCASIONS.map((occasion) => {
            const active = selectedOccasion === occasion;
            return (
              <button
                key={occasion}
                onClick={() => onOccasionChange(active ? null : occasion)}
                className={`px-4 py-1.5 rounded-full text-sm transition-all
                  ${
                    active
                      ? "bg-gray-900 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
              >
                {occasion}
              </button>
            );
          })}
        </div>

        {/* Explore by Style + Sort */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* Styles */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-gray-500 min-w-fit">
              Choose a style:
            </span>

            {STYLES.map((style) => {
              const active = selectedStyle === style;
              return (
                <button
                  key={style}
                  onClick={() => onStyleChange(active ? null : style)}
                  className={`px-4 py-1.5 rounded-full text-sm transition-all
                    ${
                      active
                        ? "bg-gray-900 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                >
                  {style}
                </button>
              );
            })}
          </div>

          {/* Sort */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Sort by:</span>

            <select
              value={sortOption}
              onChange={(e) => onSortChange(e.target.value)}
              className="border rounded-md px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-gray-300"
            >
              <option value="most-loved">Most Loved</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>
    </section>
  );
}

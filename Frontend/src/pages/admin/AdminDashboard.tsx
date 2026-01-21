import { useState } from "react";
import MarketRateModal from "../../components/admin/MarketRateModal";
import CreateProductModal from "../../components/admin/CreateProductModal";

export default function AdminDashboard() {
  const [showMarketRate, setShowMarketRate] = useState(false);
  const [showCreateProduct, setShowCreateProduct] = useState(false);

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-yellow-700 mb-6">
        Admin Dashboard
      </h1>

      <div className="grid grid-cols-2 gap-6">
        {/* Market Rates */}
        <button
          onClick={() => setShowMarketRate(true)}
          className="p-6 border rounded-lg shadow hover:bg-gray-50 text-left"
        >
          <h2 className="text-xl font-semibold mb-2">Market Rates</h2>
          <p className="text-sm text-gray-600">
            Update gold, silver & diamond prices
          </p>
        </button>

        {/* Add Product */}
        <button
          onClick={() => setShowCreateProduct(true)}
          className="p-6 border rounded-lg shadow hover:bg-gray-50 text-left"
        >
          <h2 className="text-xl font-semibold mb-2">Add Product</h2>
          <p className="text-sm text-gray-600">
            Create product with variants & images
          </p>
        </button>
      </div>

      {/* Modals */}
      <MarketRateModal
        open={showMarketRate}
        onClose={() => setShowMarketRate(false)}
      />

      <CreateProductModal
        open={showCreateProduct}
        onClose={() => setShowCreateProduct(false)}
      />
    </div>
  );
}

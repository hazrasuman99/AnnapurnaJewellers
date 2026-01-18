const Products = () => {
  return (
    <div className="p-4">
      <h2 className="text-2xl font-semibold mb-4 text-yellow-700">Our Collection</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="border p-4 rounded shadow hover:shadow-md transition">
            <img src="/images/gold1.jpg" alt="Jewellery" className="mb-2 w-full" />
            <h3 className="font-semibold">Gold Ring</h3>
            <p className="text-yellow-700">₹ 18,999</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Products;

console.log("✅ Products component loaded");
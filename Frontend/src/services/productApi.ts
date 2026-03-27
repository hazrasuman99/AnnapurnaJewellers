const API_BASE = "http://localhost:5001"; // ProductService

export async function getProducts() {
  const res = await fetch(`${API_BASE}/api/products`);
  if (!res.ok) throw new Error("Failed to load products");
  return res.json();
}

export async function getProductDetails(productId: string) {
  const res = await fetch(`${API_BASE}/api/products/${productId}`);
  if (!res.ok) throw new Error("Failed to load product");
  return res.json();
}

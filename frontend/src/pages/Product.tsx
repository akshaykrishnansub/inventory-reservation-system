
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";


interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  totalStock: number;
  reservedStock: number;
}

const Products = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [quantities, setQuantities] = useState<{ [key: string]: number }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch("/api/product", {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch products");
        }

        setProducts(data.products);
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const handleQuantityChange = (productId: string, quantity: number) => {
    setQuantities((prev) => ({
        ...prev,
        [productId]: Math.max(0, Math.min(quantity, products.find(p => p._id === productId)?.totalStock! - products.find(p => p._id === productId)!.reservedStock)),
    }));
};

  const handleReserve = async () => {
    const selectedItems = products
    .filter((product) => quantities[product._id] > 0)
    .map((product) => ({
        productId: product._id,
        quantity: quantities[product._id],
    }));

    if (selectedItems.length === 0) {
        setError("Please select at least one product");
        return;
    }
    setError("");
    setSubmitting(true);
    try {
        const response = await fetch("/api/reservations", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Idempotency-Key": crypto.randomUUID(),
            },
            credentials: "include",
            body: JSON.stringify({ items: selectedItems }),
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || "Reservation failed");
        }
        navigate(`/reservations/${data.reservation._id}`);
    } catch (err) {
        if (err instanceof Error) {
            setError(err.message);
        }
    } finally {
        setSubmitting(false);
    }
};

  if (loading) {
    return <p className="p-6">Loading products...</p>;
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <h1 className="text-2xl font-bold mb-6">Products</h1>

      {error && <p className="text-red-600 mb-4">{error}</p>}

      {products.length === 0 ? (
        <p>No products available.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => {
              const availableStock =
                product.totalStock - product.reservedStock;

              return (
                <div
                  key={product._id}
                  className="bg-white p-5 rounded-lg shadow"
                >
                  <h2 className="text-xl font-semibold mb-2">
                    {product.name}
                  </h2>

                  <p className="text-gray-600 mb-3">
                    {product.description}
                  </p>

                  <p className="mb-1">Price: ₹{product.price}</p>

                  <p className="mb-3">
                    Available Stock: {availableStock}
                  </p>

                  <label className="block mb-1">Quantity</label>

                  <input
                    type="number"
                    min="0"
                    max={availableStock}
                    step="1"
                    value={quantities[product._id] ?? 0}
                    onChange={(e) =>
                      handleQuantityChange(
                        product._id,
                        Number(e.target.value)
                      )
                    }
                    disabled={availableStock === 0}
                    className="w-full border rounded px-3 py-2"
                  />
                </div>
              );
            })}
          </div>

          <button
          onClick={handleReserve}
          disabled={submitting}
          className="mt-6 bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Reserving..." : "Reserve Selected Products"}
            </button>
        </>
      )}
    </div>
  );
};

export default Products;

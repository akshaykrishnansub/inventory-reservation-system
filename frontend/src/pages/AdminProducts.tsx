
import { useEffect, useState } from "react";

interface Product {
    _id: string;
    name: string;
    description: string;
    price: number;
    totalStock: number;
    reservedStock: number;
}

const API_URL = "/api/product";

const AdminProducts = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [price, setPrice] = useState("");
    const [totalStock, setTotalStock] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [editName, setEditName] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editPrice, setEditPrice] = useState("");
    const [stockValue, setStockValue] = useState("");

    const handleEditProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingProduct) return;
        setError("");
        setMessage("");
        try {
            const response = await fetch(`${API_URL}/${editingProduct._id}`, {
                method: "PUT",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: editName,
                    description: editDescription,
                    price: Number(editPrice)
                })
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "Failed to update product");
            }
            setMessage(data.message);
            setEditingProduct(null);
            await fetchProducts();
        } catch (err) {
            if (err instanceof Error) setError(err.message);
        }
    };

    const handleUpdateStock = async (productId: string) => {
        setError("");
        setMessage("");
        try {
            const response = await fetch(`${API_URL}/${productId}/stock`, {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    totalStock: Number(stockValue)
                })
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "Failed to update stock");
            }
            setMessage(data.message);
            setStockValue("");
            await fetchProducts();
        } catch (err) {
            if (err instanceof Error) setError(err.message);
        }
    };

    const handleDeleteProduct = async (productId: string) => {
        if (!window.confirm("Are you sure you want to delete this product?")) {
            return;
        }
        setError("");
        setMessage("");
        try {
            const response = await fetch(`${API_URL}/${productId}`, {
                method: "DELETE",
                credentials: "include"
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "Failed to delete product");
            }
            setMessage(data.message);
            await fetchProducts();
        } catch (err) {
            if (err instanceof Error) setError(err.message);
        }
    };

    const fetchProducts = async () => {
        try {
            const response = await fetch(API_URL, {
                credentials: "include"
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch products");
            }

            setProducts(data.products);
        } catch (err) {
            if (err instanceof Error) setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const handleCreateProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setMessage("");

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    description,
                    price: Number(price),
                    totalStock: Number(totalStock)
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to create product");
            }

            setMessage(data.message);
            setName("");
            setDescription("");
            setPrice("");
            setTotalStock("");
            await fetchProducts();
        } catch (err) {
            if (err instanceof Error) setError(err.message);
        }
    };

    if (loading) return <p className="p-6">Loading products...</p>;

    return (
        <div className="min-h-screen bg-gray-100 p-6">
            <h1 className="text-2xl font-bold mb-6">Manage Products</h1>

            <form onSubmit={handleCreateProduct} className="bg-white p-6 rounded-lg shadow mb-8">
                <h2 className="text-xl font-semibold mb-4">Add Product</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input
                        className="border p-2 rounded"
                        placeholder="Product name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                    <input
                        className="border p-2 rounded"
                        placeholder="Description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        required
                    />
                    <input
                        className="border p-2 rounded"
                        type="number"
                        placeholder="Price"
                        min="0"
                        step="any"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        required
                    />
                    <input
                        className="border p-2 rounded"
                        type="number"
                        placeholder="Total stock"
                        min="0"
                        step="1"
                        value={totalStock}
                        onChange={(e) => setTotalStock(e.target.value)}
                        required
                    />
                </div>

                <button className="mt-4 bg-blue-600 text-white px-5 py-2 rounded">
                    Add Product
                </button>
            </form>

            {error && <p className="text-red-600 mb-4">{error}</p>}

            {editingProduct && (
                <form
                    onSubmit={handleEditProduct}
                    className="bg-white p-6 rounded-lg shadow mb-8"
                >
                    <h2 className="text-xl font-semibold mb-4">Edit Product</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                            className="border p-2 rounded"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            required
                        />

                        <input
                            className="border p-2 rounded"
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            required
                        />

                        <input
                            className="border p-2 rounded"
                            type="number"
                            min="0"
                            step="any"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            required
                        />
                    </div>

                    <button className="mt-4 bg-blue-600 text-white px-5 py-2 rounded">
                        Save Changes
                    </button>

                    <button
                        type="button"
                        onClick={() => setEditingProduct(null)}
                        className="mt-4 ml-3 border px-5 py-2 rounded"
                    >
                        Cancel
                    </button>
                </form>
            )}
            {message && <p className="text-green-600 mb-4">{message}</p>}

            <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-xl font-semibold mb-4">Products</h2>

                {products.length === 0 ? (
                    <p>No products found.</p>
                ) : (
                    <div className="space-y-4">
                        {products.map((product) => (
                            <div key={product._id} className="border rounded p-4">
                                <h3 className="font-semibold">{product.name}</h3>
                                <p>{product.description}</p>
                                <p>Price: ₹{product.price}</p>
                                <p>Total Stock: {product.totalStock}</p>
                                <p>Reserved Stock: {product.reservedStock}</p>
                                <p>Available Stock: {product.totalStock - product.reservedStock}</p>
                                <div className="flex flex-wrap gap-3 mt-4">
                                    <button 
                                    onClick={() => {
                                    setEditingProduct(product);
                                    setEditName(product.name);
                                    setEditDescription(product.description);
                                    setEditPrice(String(product.price));
                                    }}
                                    className="bg-blue-600 text-white px-4 py-2 rounded"
                                    >
                                    Edit
                                    </button>
                                    <input
                                    type="number"
                                    min={product.reservedStock}
                                    step="1"
                                    placeholder="New total stock"
                                    value={stockValue}
                                    onChange={(e) => setStockValue(e.target.value)}
                                    className="border p-2 rounded w-40"
                                    />
                                    <button
                                    onClick={() => handleUpdateStock(product._id)}
                                    disabled={stockValue === ""}
                                    className="bg-green-600 text-white px-4 py-2 rounded disabled:opacity-50"
                                    >
                                    Update Stock
                                    </button>
                                    <button
                                    onClick={() => handleDeleteProduct(product._id)}
                                    className="bg-red-600 text-white px-4 py-2 rounded"
                                    >
                                    Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    
                )}
            </div>
        </div>
    );
};

export default AdminProducts;

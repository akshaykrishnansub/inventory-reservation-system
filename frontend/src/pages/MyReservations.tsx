
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

interface ReservationItem {
  productId: {
    _id: string;
    name: string;
    price: number;
  } | null;
  quantity: number;
}

interface Reservation {
  _id: string;
  items: ReservationItem[];
  status: "PENDING" | "CANCELLED" | "EXPIRED";
  expiresAt: string;
  createdAt: string;
}

const MyReservations = () => {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState("");

  const fetchReservations = async () => {
    try {
      const response = await fetch(
        "/api/reservations/my-reservations",
        {
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch reservations");
      }

      setReservations(data.reservations);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  const handleCancel = async (reservationId: string) => {
    setError("");
    setCancellingId(reservationId);

    try {
      const response = await fetch(
        `/api/reservations/${reservationId}/cancel`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to cancel reservation");
      }

      setReservations((prev) =>
        prev.map((reservation) =>
          reservation._id === reservationId
            ? { ...reservation, status: "CANCELLED" }
            : reservation
        )
      );
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setCancellingId("");
    }
  };

  if (loading) {
    return <p className="p-6">Loading reservations...</p>;
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <h1 className="text-2xl font-bold mb-6">My Reservations</h1>

      {error && <p className="text-red-600 mb-4">{error}</p>}

      {reservations.length === 0 ? (
        <p>No reservations found.</p>
      ) : (
        <div className="space-y-6">
          {reservations.map((reservation) => (
            <div
              key={reservation._id}
              className="bg-white p-5 rounded-lg shadow"
            >
              <Link
                to={`/reservations/${reservation._id}`}
                className="block rounded hover:bg-gray-50 transition cursor-pointer"
              >
                <h2 className="font-semibold mb-2">
                  Reservation ID: {reservation._id}
                </h2>

                <p className="mb-2">
                  Status: {reservation.status}
                </p>

                <p className="mb-2">
                  Created:{" "}
                  {new Date(reservation.createdAt).toLocaleString()}
                </p>

                {reservation.status === "PENDING" && (
                  <p className="mb-3">
                    Expires:{" "}
                    {new Date(reservation.expiresAt).toLocaleString()}
                  </p>
                )}

                <h3 className="font-semibold mb-2">Items</h3>

                {reservation.items.map((item, index) => (
                  <div key={index} className="border-b py-2">
                    <p>
                      {item.productId?.name || "Product not available"}
                    </p>
                    <p>
                      Price: ₹{item.productId?.price ?? "N/A"}
                    </p>
                    <p>Quantity: {item.quantity}</p>
                  </div>
                ))}

                <p className="mt-3 text-blue-600 font-medium">
                  View Reservation Details →
                </p>
              </Link>

              {reservation.status === "PENDING" && (
                <button
                  onClick={() => handleCancel(reservation._id)}
                  disabled={cancellingId === reservation._id}
                  className="mt-4 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50"
                >
                  {cancellingId === reservation._id
                    ? "Cancelling..."
                    : "Cancel Reservation"}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyReservations;

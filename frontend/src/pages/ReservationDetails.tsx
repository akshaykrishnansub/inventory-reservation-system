
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

interface ReservationItem {
  productId: {
    _id: string;
    name: string;
    price: number;
  }|null;
  quantity: number;
}

interface Reservation {
  _id: string;
  items: ReservationItem[];
  status: "PENDING" | "CANCELLED" | "EXPIRED";
  expiresAt: string;
  createdAt: string;
}

const ReservationDetails = () => {
  const { reservationId } = useParams();
  const navigate = useNavigate();

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const fetchReservation = async () => {
      try {
        const response = await fetch(
          `/api/reservations/${reservationId}`,
          {
            credentials: "include",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch reservation");
        }

        setReservation(data.reservation);
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchReservation();
  }, [reservationId]);

  useEffect(() => {
    if (!reservation || reservation.status !== "PENDING") {
      setTimeLeft("");
      return;
    }

    const updateCountdown = () => {
      const remaining = new Date(reservation.expiresAt).getTime() - Date.now();

      if (remaining <= 0) {
        setTimeLeft("Expired");
        return;
      }

      const minutes = Math.floor(remaining / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);

      setTimeLeft(`${minutes}:${String(seconds).padStart(2, "0")}`);
    };

    updateCountdown();

    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [reservation]);

  const handleCancel = async () => {
    if (!reservation) return;

    setError("");
    setCancelling(true);

    try {
      const response = await fetch(
        `/api/reservations/${reservation._id}/cancel`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to cancel reservation");
      }

      setReservation({
        ...reservation,
        status: "CANCELLED",
      });
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return <p className="p-6">Loading reservation...</p>;
  }

  if (error && !reservation) {
    return <p className="p-6 text-red-600">{error}</p>;
  }

  if (!reservation) {
    return <p className="p-6">Reservation not found.</p>;
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <h1 className="text-2xl font-bold mb-6">Reservation Details</h1>

      {error && <p className="text-red-600 mb-4">{error}</p>}

      <div className="bg-white p-6 rounded-lg shadow">
        <p className="mb-2">
          <strong>Reservation ID:</strong> {reservation._id}
        </p>

        <p className="mb-2">
          <strong>Status:</strong> {reservation.status}
        </p>

        <p className="mb-2">
          <strong>Created:</strong>{" "}
          {new Date(reservation.createdAt).toLocaleString()}
        </p>

        {reservation.status === "PENDING" && (
          <p className="mb-4">
            <p className="font-bold">Time remaining:</p> {timeLeft}
          </p>
        )}

        <h2 className="text-lg font-semibold mt-4 mb-3">Reserved Products</h2>

        {reservation.items.map((item, index) => (
          <div key={index} className="border-b py-3">
            <p>{item.productId?.name|| "Product no longer available"}</p>
            <p>Price: ₹{item.productId?.price??"N/A"}</p>
            <p>Quantity: {item.quantity}</p>
            <p>Subtotal: ₹{item.productId?item.productId.price * item.quantity:"N/A"}</p>
          </div>
        ))}

        {reservation.status === "PENDING" && (
          <button
            onClick={handleCancel}
            disabled={cancelling}
            className="mt-5 bg-red-600 text-white px-5 py-2 rounded hover:bg-red-700 disabled:opacity-50"
          >
            {cancelling ? "Cancelling..." : "Cancel Reservation"}
          </button>
        )}

        <button
          onClick={() => navigate("/reservations")}
          className="mt-5 ml-3 bg-gray-600 text-white px-5 py-2 rounded hover:bg-gray-700"
        >
          Back to Reservations
        </button>
      </div>
    </div>
  );
};

export default ReservationDetails;

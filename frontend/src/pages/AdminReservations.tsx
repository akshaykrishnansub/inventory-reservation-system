
import { useEffect, useState } from "react";

interface ReservationItem {
    productId: string;
    quantity: number;
}

interface Reservation {
    _id: string;
    userId: string;
    items: ReservationItem[];
    status: "PENDING" | "CANCELLED" | "EXPIRED";
    expiresAt: string;
    createdAt: string;
}

const API_URL = "/api/reservations";

const AdminReservations = () => {
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchReservations = async () => {
        try {
            const response = await fetch(API_URL, {
                credentials: "include"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch reservations");
            }

            setReservations(data.reservations);
        } catch (err) {
            if (err instanceof Error) setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReservations();
    }, []);

    if (loading) return <p className="p-6">Loading reservations...</p>;

    if (error) return <p className="p-6 text-red-600">{error}</p>;

    return (
        <div className="min-h-screen bg-gray-100 p-6">
            <h1 className="text-2xl font-bold mb-6">Manage Reservations</h1>

            {reservations.length === 0 ? (
                <p>No reservations found.</p>
            ) : (
                <div className="space-y-4">
                    {reservations.map((reservation) => (
                        <div key={reservation._id} className="bg-white p-5 rounded-lg shadow">
                            <h2 className="font-semibold mb-2">
                                Reservation ID: {reservation._id}
                            </h2>

                            <p>Customer ID: {reservation.userId}</p>

                            <p className="mt-2 font-medium">Items:</p>

                            {reservation.items.map((item, index) => (
                                <p key={index}>
                                    Product ID: {item.productId} | Quantity: {item.quantity}
                                </p>
                            ))}

                            <p className="mt-2">
                                Status: <span className="font-semibold">{reservation.status}</span>
                            </p>

                            <p>
                                Created: {new Date(reservation.createdAt).toLocaleString()}
                            </p>

                            <p>
                                Expires: {new Date(reservation.expiresAt).toLocaleString()}
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AdminReservations;


import { useEffect, useState } from "react";

interface DashboardData {
  totalProducts: number;
  totalReservations: number;
  pendingReservations: number;
  totalCustomers: number;
}

const AdminDashboard = () => {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await fetch(
          "/api/reservations/admin/dashboard",
          {
            credentials: "include",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch dashboard");
        }

        setDashboard(data);
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) {
    return <p className="p-6">Loading dashboard...</p>;
  }

  if (error) {
    return <p className="p-6 text-red-600">{error}</p>;
  }

  if (!dashboard) {
    return <p className="p-6">Dashboard data unavailable.</p>;
  }

  const stats = [
    { title: "Total Products", value: dashboard.totalProducts },
    { title: "Total Reservations", value: dashboard.totalReservations },
    { title: "Pending Reservations", value: dashboard.pendingReservations },
    { title: "Total Customers", value: dashboard.totalCustomers },
  ];

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="bg-white p-6 rounded-lg shadow"
          >
            <h2 className="text-gray-600 mb-2">{stat.title}</h2>
            <p className="text-3xl font-bold">{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;

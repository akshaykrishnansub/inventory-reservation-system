
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

const App = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/login");
    }
  };

  // Login and Register pages do not need a sidebar
  if (!user) {
    return <Outlet />;
  }

  const navigationItems =
    user.role === "ADMIN"
      ? [
          { name: "Dashboard", path: "/admin" },
          { name: "Products", path: "/admin/products" },
          { name: "Reservations", path: "/admin/reservations" },
        ]
      : [
          { name: "Products", path: "/products" },
          { name: "My Reservations", path: "/reservations" },
        ];

  return (
    <div className="min-h-screen bg-gray-100 md:flex">

      {/* Sidebar */}
      <aside className="w-full bg-gray-900 p-5 text-white md:min-h-screen md:w-64">

        <h1 className="mb-2 text-2xl font-bold">
          Inventory System
        </h1>

        <p className="mb-6 text-sm text-gray-400">
          {user.role === "ADMIN" ? "Administrator" : "Customer"}
        </p>

        <nav className="flex flex-wrap gap-2 md:flex-col">
          {navigationItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end
              className={({ isActive }) =>
                `rounded-lg px-4 py-3 transition ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-gray-300 hover:bg-gray-800 hover:text-white"
                }`
              }
            >
              {item.name}
            </NavLink>
          ))}
        </nav>

        <button
          onClick={handleLogout}
          className="mt-6 w-full rounded-lg bg-red-600 px-4 py-3 text-left text-white transition hover:bg-red-700"
        >
          Logout
        </button>

      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <Outlet />
      </main>

    </div>
  );
};

export default App;
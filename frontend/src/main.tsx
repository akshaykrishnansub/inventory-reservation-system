
import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import "./index.css";
import Products from "./pages/Product";
import MyReservations from "./pages/MyReservations";
import ReservationDetails from "./pages/ReservationDetails";
import AdminDashboard from "./pages/AdminDashboard";
import AdminProducts from "./pages/AdminProducts";
import AdminReservations from "./pages/AdminReservations";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        path: "login",
        element: <Login />,
      },
      {
        path: "register",
        element: <Register />,
      },
      {
        element: <ProtectedRoute allowedRoles={["CUSTOMER"]} />,
        children: [
          {
            path: "products",
            element: <Products/>,
          },
          {
            path: "reservations",
            element: <MyReservations />,
          },
          {
            path:"reservations/:reservationId",
            element:<ReservationDetails />
          }
        ],
      },
      {
        element: <ProtectedRoute allowedRoles={["ADMIN"]} />,
        children: [
          {
            path: "admin",
            element: <AdminDashboard />,
          },
          {
            path: "admin/products",
            element: <AdminProducts />,
          },
          {
            path: "admin/reservations",
            element: <AdminReservations />,
          },
        ],
      },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>
);

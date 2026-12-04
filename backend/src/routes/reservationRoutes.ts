import { Router } from "express";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { checkRole } from "../middleware/rbac.middleware.js";
import { cancelPendingReservationController, createReservationController, getAdminDashboardController, getAllReservationsController, getMyReservationsController, getReservationByIdController } from "../controllers/reservationController.js";

const router=Router();

router.post("/",authenticateToken,checkRole("CUSTOMER"),createReservationController);
router.get("/my-reservations",authenticateToken,checkRole("CUSTOMER"),getMyReservationsController);
router.patch("/:reservationId/cancel",authenticateToken,checkRole("CUSTOMER"),cancelPendingReservationController);

router.get("/:reservationId",authenticateToken,checkRole("CUSTOMER","ADMIN"),getReservationByIdController);

router.get("/",authenticateToken,checkRole("ADMIN"),getAllReservationsController);
router.get(
    "/admin/dashboard",
    authenticateToken,
    checkRole("ADMIN"),
    getAdminDashboardController
);

export default router;
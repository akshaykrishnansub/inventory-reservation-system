
import type { AuthRequest } from "../middleware/auth.middleware.js";
import type { Response } from "express";
import {
    cancelPendingReservation,
    createReservation,
    findReservationIdempotencyKey,
    getAllReservations,
    getReservationById,
    getReservationDetails,
    getUserReservation,
    releaseReservedStock,
    reserveProductStock
} from "../services/reservationService.js";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import Reservation from "../models/Reservation.js";
import User from "../models/User.js";

export const getMyReservationsController = async (req: AuthRequest, res: Response) => {
    if (!req.user) {
        return res.status(401).json({ message: "Authentication Required" });
    }

    try {
        const reservations = await getUserReservation(req.user.id);
        return res.status(200).json({ reservations });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

export const getAllReservationsController = async (req: AuthRequest, res: Response) => {
    if (!req.user) {
        return res.status(401).json({ message: "Authentication Required" });
    }

    try {
        const reservations = await getAllReservations();
        return res.status(200).json({ reservations });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

export const getReservationByIdController = async (req: AuthRequest, res: Response) => {
    if (!req.user) {
        return res.status(401).json({ message: "Authentication Required" });
    }

    try {
        const { reservationId } = req.params;
        const reservation = await getReservationDetails(reservationId as string);

        if (!reservation) {
            return res.status(404).json({ message: "Reservation not found" });
        }

        if (
            req.user.role === "CUSTOMER" &&
            reservation.userId.toString() !== req.user.id
        ) {
            return res.status(403).json({ message: "Access Denied" });
        }

        return res.status(200).json({ reservation });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

export const cancelPendingReservationController = async (req: AuthRequest, res: Response) => {
    if (!req.user) {
        return res.status(401).json({ message: "Authentication Required" });
    }

    const session = await mongoose.startSession();

    try {
        const { reservationId } = req.params;
        const reservation = await getReservationById(reservationId as string);

        if (!reservation) {
            return res.status(404).json({ message: "Reservation not found" });
        }

        if (req.user.role === "CUSTOMER" && reservation.userId.toString() !== req.user.id) {
            return res.status(403).json({ message: "Access Denied" });
        }

        if (reservation.status !== "PENDING") {
            return res.status(400).json({ message: "Only pending reservations can be cancelled" });
        }

        await session.startTransaction();

        const cancelledReservation = await cancelPendingReservation(
            reservationId as string,
            session
        );

        if (!cancelledReservation) {
            throw new Error("Reservation could not be cancelled");
        }

        for (const item of reservation.items) {
            const result = await releaseReservedStock(
                item.productId.toString(),
                item.quantity,
                session
            );

            if (result.modifiedCount === 0) {
                throw new Error("Failed to restore reserved stock");
            }
        }

        await session.commitTransaction();

        return res.status(200).json({
            message: "Reservation cancelled successfully",
            reservation: cancelledReservation
        });
    } catch (err) {
        if (session.inTransaction()) {
            await session.abortTransaction();
        }

        console.error(err);
        return res.status(500).json({ message: "Internal Server Error" });
    } finally {
        await session.endSession();
    }
};

export const createReservationController = async (req: AuthRequest, res: Response) => {
    if (!req.user) {
        return res.status(401).json({ message: "Authentication Required" });
    }

    const { items } = req.body;
    const idempotencyKey = req.headers["idempotency-key"] as string;

    if (!idempotencyKey) {
        return res.status(400).json({ message: "Idempotency Key is required" });
    }

    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: "Reservation items are required" });
    }

    for (const item of items) {
        if (!item.productId || !Number.isInteger(item.quantity) || item.quantity < 1) {
            return res.status(400).json({ message: "Invalid reservation items" });
        }
    }

    const session = await mongoose.startSession();

    try {
        const existingReservation = await findReservationIdempotencyKey(
            req.user.id,
            idempotencyKey
        );

        if (existingReservation) {
            return res.status(200).json({ reservation: existingReservation });
        }

        const reservation = await session.withTransaction(async () => {
            for (const item of items) {
                const product = await reserveProductStock(
                    item.productId,
                    item.quantity,
                    session
                );

                if (!product) {
                    throw new Error("Insufficient Stock");
                }
            }

            return createReservation(
                {
                    userId: req.user!.id,
                    items,
                    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
                    idempotencyKey
                },
                session
            );
        });

        return res.status(201).json({
            message: "Reservation created successfully",
            reservation
        });
    } catch (err) {
        if (session.inTransaction()) {
            await session.abortTransaction();
        }

        if (err instanceof Error && err.message === "Insufficient Stock") {
            return res.status(409).json({ message: "Insufficient Stock" });
        }

        if (
            err &&
            typeof err === "object" &&
            "code" in err &&
            err.code === 11000
        ) {
            const existingReservation = await findReservationIdempotencyKey(
                req.user.id,
                idempotencyKey
            );

            if (existingReservation) {
                return res.status(200).json({ reservation: existingReservation });
            }
        }

        console.error(err);
        return res.status(500).json({ message: "Internal Server Error" });
    } finally {
        await session.endSession();
    }
};

export const getAdminDashboardController = async (req: AuthRequest, res: Response) => {
    if (!req.user) {
        return res.status(401).json({ message: "Authentication Required" });
    }

    try {
        const totalProducts = await Product.countDocuments();
        const totalReservations = await Reservation.countDocuments();
        const pendingReservations = await Reservation.countDocuments({ status: "PENDING" });
        const totalCustomers = await User.countDocuments({ role: "CUSTOMER" });

        return res.status(200).json({
            totalProducts,
            totalReservations,
            pendingReservations,
            totalCustomers
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Internal Server Error" });
    }
};

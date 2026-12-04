import mongoose from "mongoose";
import Reservation from "../src/models/Reservation.js";
import { processExpiredReservations } from "../src/services/reservationExpiry.js";


import {
    beforeAll,
    afterAll,
    describe,
    it,
    expect
} from "vitest";

import request from "supertest";
import "dotenv/config";

const BASE_URL = "http://localhost:5000";

const admin = request.agent(BASE_URL);
const customer = request.agent(BASE_URL);
const anotherCustomer = request.agent(BASE_URL);

const uniqueId = Date.now();

let productA: any;
let productB: any;
let reservationId = "";

const createProduct = async (
    name: string,
    stock: number
) => {
    const response = await admin
        .post("/api/product")
        .send({
            name,
            description: "Reservation API test product",
            price: 100,
            totalStock: stock
        });

    expect(response.status).toBe(201);

    return response.body.product;
};

const createReservation = async (
    items: { productId: string; quantity: number }[],
    key: string
) => {
    return await customer
        .post("/api/reservations")
        .set("Idempotency-Key", key)
        .send({ items });
};

describe("Reservation API Tests", () => {

    beforeAll(async () => {
        await mongoose.connect(process.env.MONGODB_URI!);
        const adminLogin = await admin
            .post("/api/auth/login")
            .send({
                email: process.env.TEST_ADMIN_EMAIL,
                password: process.env.TEST_ADMIN_PASSWORD
            });

        expect(adminLogin.status).toBe(200);

        const email = `reservation_test_${uniqueId}@example.com`;

        const registration = await request(BASE_URL)
            .post("/api/auth/register")
            .send({
                name: "Reservation Test Customer",
                email,
                password: "Test@123"
            });

        expect(registration.status).toBe(201);

        const customerLogin = await customer
            .post("/api/auth/login")
            .send({
                email,
                password: "Test@123"
            });

        expect(customerLogin.status).toBe(200);

        const anotherEmail = `reservation_other_${uniqueId}@example.com`;

        await request(BASE_URL)
            .post("/api/auth/register")
            .send({
                name: "Another Customer",
                email: anotherEmail,
                password: "Test@123"
            });

        const anotherLogin = await anotherCustomer
            .post("/api/auth/login")
            .send({
                email: anotherEmail,
                password: "Test@123"
            });

        expect(anotherLogin.status).toBe(200);

        productA = await createProduct(
            `Reservation Test A ${uniqueId}`,
            10
        );

        productB = await createProduct(
            `Reservation Test B ${uniqueId}`,
            5
        );
    });

    it("should reject reservation without idempotency key", async () => {
        const response = await customer
            .post("/api/reservations")
            .send({
                items: [
                    {
                        productId: productA._id,
                        quantity: 1
                    }
                ]
            });

        expect(response.status).toBe(400);
    });

    it("should reject empty reservation items", async () => {
        const response = await createReservation(
            [],
            `empty_${uniqueId}`
        );

        expect(response.status).toBe(400);
    });

    it("should reject invalid reservation quantity", async () => {
        const response = await createReservation(
            [
                {
                    productId: productA._id,
                    quantity: 0
                }
            ],
            `invalid_${uniqueId}`
        );

        expect(response.status).toBe(400);
    });

    it("should create a reservation and reserve stock", async () => {
        const response = await createReservation(
            [
                {
                    productId: productA._id,
                    quantity: 3
                }
            ],
            `create_${uniqueId}`
        );

        expect(response.status).toBe(201);

        reservationId = response.body.reservation._id;

        const productResponse = await admin.get(
            `/api/product/${productA._id}`
        );

        expect(productResponse.body.product.reservedStock).toBe(3);
    });

    it("should return existing reservation for repeated idempotency key", async () => {
        const response = await createReservation(
            [
                {
                    productId: productA._id,
                    quantity: 3
                }
            ],
            `create_${uniqueId}`
        );

        expect(response.status).toBe(200);
        expect(response.body.reservation._id).toBe(reservationId);

        const productResponse = await admin.get(
            `/api/product/${productA._id}`
        );

        expect(productResponse.body.product.reservedStock).toBe(3);
    });

    it("should create a multi-product reservation", async () => {
        const response = await createReservation(
            [
                {
                    productId: productA._id,
                    quantity: 2
                },
                {
                    productId: productB._id,
                    quantity: 2
                }
            ],
            `multi_${uniqueId}`
        );

        expect(response.status).toBe(201);

        const productResponseA = await admin.get(
            `/api/product/${productA._id}`
        );

        const productResponseB = await admin.get(
            `/api/product/${productB._id}`
        );

        expect(productResponseA.body.product.reservedStock).toBe(5);
        expect(productResponseB.body.product.reservedStock).toBe(2);
    });

    it("should roll back all stock changes when one product has insufficient stock", async () => {
        const productC = await createProduct(
            `Reservation Test C ${uniqueId}`,
            0
        );

        const response = await createReservation(
            [
                {
                    productId: productA._id,
                    quantity: 2
                },
                {
                    productId: productC._id,
                    quantity: 1
                }
            ],
            `rollback_${uniqueId}`
        );

        expect(response.status).not.toBe(201);

        const productResponseA = await admin.get(
            `/api/product/${productA._id}`
        );

        const productResponseC = await admin.get(
            `/api/product/${productC._id}`
        );

        expect(productResponseA.body.product.reservedStock).toBe(5);
        expect(productResponseC.body.product.reservedStock).toBe(0);
    });

    it("should return only the customer's reservations", async () => {
        const response = await customer.get(
            "/api/reservations/my-reservations"
        );

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body.reservations)).toBe(true);

        expect(
            response.body.reservations.some(
                (reservation: any) =>
                    reservation._id === reservationId
            )
        ).toBe(true);
    });

    it("should allow customer to access their own reservation", async () => {
        const response = await customer.get(
            `/api/reservations/${reservationId}`
        );

        expect(response.status).toBe(200);
        expect(response.body.reservation._id).toBe(reservationId);
    });

    it("should prevent another customer from accessing the reservation", async () => {
        const response = await anotherCustomer.get(
            `/api/reservations/${reservationId}`
        );

        expect(response.status).toBe(403);
    });

    it("should cancel reservation and restore stock", async () => {
        const response = await customer.patch(
            `/api/reservations/${reservationId}/cancel`
        );

        expect(response.status).toBe(200);

        const productResponse = await admin.get(
            `/api/product/${productA._id}`
        );

        expect(productResponse.body.product.reservedStock).toBe(2);
    });

    it("should reject cancellation of an already cancelled reservation", async () => {
        const response = await customer.patch(
            `/api/reservations/${reservationId}/cancel`
        );

        expect(response.status).toBe(400);
    });

    it("should allow admin to view all reservations", async () => {
        const response = await admin.get("/api/reservations");

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body.reservations)).toBe(true);
    });

    it("should reject customer access to all reservations", async () => {
        const response = await customer.get("/api/reservations");

        expect(response.status).toBe(403);
    });

    it("should allow admin to access dashboard statistics", async () => {
        const response = await admin.get(
            "/api/reservations/admin/dashboard"
        );

        expect(response.status).toBe(200);
        expect(response.body.totalProducts).toBeDefined();
        expect(response.body.totalReservations).toBeDefined();
        expect(response.body.pendingReservations).toBeDefined();
        expect(response.body.totalCustomers).toBeDefined();
    });

    it("should expire pending reservation and restore stock", async () => {
    const product = await createProduct(
        `Expiry Test Product ${uniqueId}`,
        5
    );

    const response = await createReservation(
        [
            {
                productId: product._id,
                quantity: 2
            }
        ],
        `expiry_${uniqueId}`
    );

    expect(response.status).toBe(201);

    const expiryReservationId = response.body.reservation._id;

    await Reservation.findByIdAndUpdate(expiryReservationId, {
        $set: {
            expiresAt: new Date(Date.now() - 60 * 1000)
        }
    });

    await processExpiredReservations();

    const updatedReservation = await Reservation.findById(
        expiryReservationId
    );

    expect(updatedReservation?.status).toBe("EXPIRED");

    const productResponse = await admin.get(
        `/api/product/${product._id}`
    );

    expect(productResponse.body.product.reservedStock).toBe(0);
});

it("should prevent over-reservation during concurrent requests", async () => {
    const product = await createProduct(
        `Concurrency Test Product ${uniqueId}`,
        5
    );

    const requests = Array.from({ length: 10 }, (_, index) =>
        createReservation(
            [
                {
                    productId: product._id,
                    quantity: 1
                }
            ],
            `concurrent_${uniqueId}_${index}`
        )
    );

    const responses = await Promise.all(requests);

    const successfulReservations = responses.filter(
        response => response.status === 201
    );

    expect(successfulReservations.length).toBe(5);

    const productResponse = await admin.get(
        `/api/product/${product._id}`
    );

    expect(productResponse.body.product.reservedStock).toBe(5);
});
});

afterAll(async () => {
    await mongoose.disconnect();
});
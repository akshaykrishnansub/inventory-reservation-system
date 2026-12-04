
import { beforeAll, afterAll, describe, it, expect } from "vitest";
import request from "supertest";
import "dotenv/config";

const BASE_URL = "http://localhost:5000";

const admin = request.agent(BASE_URL);
const customer = request.agent(BASE_URL);

let productId = "";

const productData = {
    name: `Test Product ${Date.now()}`,
    description: "Product created for API testing",
    price: 250,
    totalStock: 20
};

describe("Product API Tests", () => {

    beforeAll(async () => {
        // Admin login
        const adminLogin = await admin
            .post("/api/auth/login")
            .send({
                email: process.env.TEST_ADMIN_EMAIL,
                password: process.env.TEST_ADMIN_PASSWORD
            });

        expect(adminLogin.status).toBe(200);

        // Register and login customer
        const email = `product_test_${Date.now()}@example.com`;

        await request(BASE_URL)
            .post("/api/auth/register")
            .send({
                name: "Product Test Customer",
                email,
                password: "Test@123"
            });

        const customerLogin = await customer
            .post("/api/auth/login")
            .send({
                email,
                password: "Test@123"
            });

        expect(customerLogin.status).toBe(200);
    });

    it("should allow admin to create a product", async () => {
        const response = await admin
            .post("/api/product")
            .send(productData);

        expect(response.status).toBe(201);
        expect(response.body.product.name).toBe(productData.name);

        productId = response.body.product._id;
    });

    it("should reject product creation by customer", async () => {
        const response = await customer
            .post("/api/product")
            .send(productData);

        expect(response.status).toBe(403);
    });

    it("should return all products", async () => {
        const response = await customer.get("/api/product");

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body.products)).toBe(true);
    });

    it("should return product by ID", async () => {
        const response = await admin.get(`/api/product/${productId}`);

        expect(response.status).toBe(200);
        expect(response.body.product._id).toBe(productId);
    });

    it("should return 404 for a non-existing product", async () => {
        const response = await admin.get(
            "/api/product/000000000000000000000000"
        );

        expect(response.status).toBe(404);
    });

    it("should update product details", async () => {
        const response = await admin
            .put(`/api/product/${productId}`)
            .send({
                name: "Updated Test Product",
                price: 300
            });

        expect(response.status).toBe(200);
        expect(response.body.product.name).toBe("Updated Test Product");
        expect(response.body.product.price).toBe(300);
    });

    it("should reject invalid product price", async () => {
        const response = await admin
            .put(`/api/product/${productId}`)
            .send({
                price: -100
            });

        expect(response.status).toBe(400);
    });

    it("should update product stock", async () => {
        const response = await admin
            .patch(`/api/product/${productId}/stock`)
            .send({
                totalStock: 30
            });

        expect(response.status).toBe(200);
        expect(response.body.product.totalStock).toBe(30);
    });

    it("should reject invalid stock values", async () => {
        const response = await admin
            .patch(`/api/product/${productId}/stock`)
            .send({
                totalStock: -5
            });

        expect(response.status).toBe(400);
    });

    it("should reject product deletion by customer", async () => {
        const response = await customer.delete(
            `/api/product/${productId}`
        );

        expect(response.status).toBe(403);
    });

    it("should allow admin to delete product", async () => {
        const response = await admin.delete(
            `/api/product/${productId}`
        );

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Product deleted successfully");
    });

    afterAll(async () => {
        if (productId) {
            await admin.delete(`/api/product/${productId}`);
        }
    });

});

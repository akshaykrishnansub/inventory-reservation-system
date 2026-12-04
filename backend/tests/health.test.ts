import { describe, it, expect } from "vitest";
import request from "supertest";

const BASE_URL = "http://localhost:5000";

describe("API Health Check", () => {
    it("should return API running message", async () => {
        const response = await request(BASE_URL).get("/");

        expect(response.status).toBe(200);
        expect(response.body.message).toBe(
            "Inventory Reservation System API is running"
        );
    });
});
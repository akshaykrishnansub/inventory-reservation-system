
import { describe, it, expect } from "vitest";
import request from "supertest";

const BASE_URL = "http://localhost:5000";

const generateEmail = () =>
    `test_${Date.now()}_${Math.random().toString(36).slice(2)}@example.com`;

const registerUser = async (email: string) => {
    return await request(BASE_URL)
        .post("/api/auth/register")
        .send({
            name: "Test Customer",
            email,
            password: "Test@123"
        });
};

describe("Authentication API Tests", () => {

    it("should register a new customer", async () => {
        const email = generateEmail();

        const response = await registerUser(email);

        expect(response.status).toBe(201);
        expect(response.body.message).toBe("User Registered Successfully");
        expect(response.body.user.role).toBe("CUSTOMER");
    });

    it("should reject registration when fields are missing", async () => {
        const response = await request(BASE_URL)
            .post("/api/auth/register")
            .send({
                name: "Test Customer"
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("All fields are required");
    });

    it("should reject duplicate email registration", async () => {
        const email = generateEmail();

        await registerUser(email);

        const response = await registerUser(email);

        expect(response.status).toBe(409);
        expect(response.body.message).toBe("User already exists");
    });

    it("should login with valid credentials", async () => {
        const email = generateEmail();

        await registerUser(email);

        const response = await request(BASE_URL)
            .post("/api/auth/login")
            .send({
                email,
                password: "Test@123"
            });

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Login Successful");
        expect(response.body.user.role).toBe("CUSTOMER");
        expect(response.headers["set-cookie"]).toBeDefined();
    });

    it("should reject invalid login credentials", async () => {
        const email = generateEmail();

        await registerUser(email);

        const response = await request(BASE_URL)
            .post("/api/auth/login")
            .send({
                email,
                password: "WrongPassword"
            });

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Invalid email or password");
    });

    it("should reject access to current user without authentication", async () => {
        const response = await request(BASE_URL)
            .get("/api/auth/me");

        expect(response.status).toBe(401);
    });

    it("should return current user after login", async () => {
        const email = generateEmail();

        await registerUser(email);

        const agent = request.agent(BASE_URL);

        await agent
            .post("/api/auth/login")
            .send({
                email,
                password: "Test@123"
            });

        const response = await agent.get("/api/auth/me");

        expect(response.status).toBe(200);
        expect(response.body.user.email).toBe(email);
    });

    it("should logout successfully and invalidate the session cookie", async () => {
        const email = generateEmail();

        await registerUser(email);

        const agent = request.agent(BASE_URL);

        await agent
            .post("/api/auth/login")
            .send({
                email,
                password: "Test@123"
            });

        const logoutResponse = await agent.post("/api/auth/logout");

        expect(logoutResponse.status).toBe(200);
        expect(logoutResponse.body.message).toBe("Logout Successful");

        const meResponse = await agent.get("/api/auth/me");

        expect(meResponse.status).toBe(401);
    });

});

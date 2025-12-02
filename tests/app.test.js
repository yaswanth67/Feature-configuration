const request = require("supertest");

// Mock the database module
jest.mock("../db", () => ({
  pool: {
    query: jest.fn(),
  },
}));

const { pool } = require("../db");

// Import the app after mocking
const app = require("../app"); // Adjust path if needed

describe("Feature Configuration API", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("POST /features", () => {
    it("should return 400 if shopId or features is missing", async () => {
      const res = await request(app).post("/features").send({});
      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: "shopId and features (JSON object) are required",
      });
    });

    it("should create a new shop configuration", async () => {
      pool.query.mockResolvedValueOnce();
      const payload = { shopId: "shop123", features: { darkMode: true } };

      const res = await request(app).post("/features").send(payload);

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        message: "Shop configuration created",
        ...payload,
      });
      expect(pool.query).toHaveBeenCalledWith(
        "INSERT INTO shop_features (shop_id, features) VALUES (?, ?)",
        ["shop123", JSON.stringify(payload.features)]
      );
    });

    it("should return 409 if shop ID already exists", async () => {
      pool.query.mockRejectedValueOnce({ code: "ER_DUP_ENTRY" });
      const payload = { shopId: "shop123", features: { darkMode: true } };

      const res = await request(app).post("/features").send(payload);

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: "Shop ID already exists" });
    });

    it("should return 500 for other DB errors", async () => {
      pool.query.mockRejectedValueOnce(new Error("DB error"));
      const payload = { shopId: "shop123", features: { darkMode: true } };

      const res = await request(app).post("/features").send(payload);

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ error: "Failed to create configuration" });
    });
  });

  describe("PUT /features/:shopId", () => {
    it("should return 400 if features is missing", async () => {
      const res = await request(app).put("/features/shop123").send({});
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: "features (JSON object) is required" });
    });

    it("should update existing shop configuration", async () => {
      pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
      const payload = { features: { darkMode: false } };

      const res = await request(app).put("/features/shop123").send(payload);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        message: "Shop configuration updated",
        shopId: "shop123",
        features: payload.features,
      });
    });

    it("should return 404 if shop not found", async () => {
      pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);
      const payload = { features: { darkMode: false } };

      const res = await request(app).put("/features/shop123").send(payload);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: "Shop ID not found" });
    });

    it("should return 500 on DB error", async () => {
      pool.query.mockRejectedValueOnce(new Error("DB error"));
      const payload = { features: { darkMode: false } };

      const res = await request(app).put("/features/shop123").send(payload);

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ error: "Failed to update configuration" });
    });
  });

  describe("GET /features/:shopId", () => {
    it("should return shop features", async () => {
      const features = { darkMode: true };
      pool.query.mockResolvedValueOnce([[{ features }]]);

      const res = await request(app).get("/features/shop123");

      expect(res.status).toBe(200);
      expect(res.body).toEqual(features);
    });

    it("should return 404 if shop not found", async () => {
      pool.query.mockResolvedValueOnce([[]]);

      const res = await request(app).get("/features/shop123");

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: "Shop not found" });
    });

    it("should return 500 on DB error", async () => {
      pool.query.mockRejectedValueOnce(new Error("DB error"));

      const res = await request(app).get("/features/shop123");

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ error: "Failed to fetch features" });
    });
  });

  describe("GET /", () => {
    it("should return running message", async () => {
      const res = await request(app).get("/");
      expect(res.status).toBe(200);
      expect(res.text).toBe("Feature Configuration API is running.");
    });
  });
});

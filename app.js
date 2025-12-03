const express = require("express");
const { pool } = require("./db");

const app = express();
// This port must match what docker-compose expects
const PORT = process.env.PORT || 8080;

app.use(express.json());

// API Endpoints

// Create a new shop's configuration
app.post("/features", async (req, res) => {
  const { shopId, features } = req.body;
    console.log("Recevied post request for the feature update");
  if (!shopId || !features) {
        console.log("INVALID REQUEST");
    return res
      .status(400)
      .json({ error: "shopId and features (JSON object) are required" });
  }

  try {
    await pool.query(
      "INSERT INTO shop_features (shop_id, features) VALUES (?, ?)",
      [shopId, JSON.stringify(features)]
    );
    res
      .status(201)
      .json({ message: "Shop configuration created", shopId, features });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      console.log("SHOP ID ALREADY EXISTS")
      return res.status(409).json({ error: "Shop ID already exists" });
    }
    res.status(500).json({ error: "Failed to create configuration" });
  }
});

// Update an existing shop's feature JSON
app.put("/features/:shopId", async (req, res) => {
  const { shopId } = req.params;
  const { features } = req.body;
  console.log("Recevied Put request for the feature update");

  if (!features) {
    return res
      .status(400)
      .json({ error: "features (JSON object) is required" });
  }

  try {
    const [result] = await pool.query(
      "UPDATE shop_features SET features = ? WHERE shop_id = ?",
      [JSON.stringify(features), shopId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Shop ID not found" });
    }
    res.json({ message: "Shop configuration updated", shopId, features });
  } catch (error) {
    res.status(500).json({ error: "Failed to update configuration" });
  }
});

// Get features for a specific shop
app.get("/features/:shopId", async (req, res) => {
  const { shopId } = req.params;
  try {
    const [rows] = await pool.query(
      "SELECT features FROM shop_features WHERE shop_id = ?",
      [shopId]
    );
    if (rows.length === 0) {
      console.log("SHOP NOT FOUND")
      res.status(404).json({ error: "Shop not found" });
    } else {
      res.json(rows[0].features);
    }
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch features" });
  }
});

app.get("/", (req, res) => {
  res.send("Feature Configuration API is running.");
});

// Start Server
async function startServer() {
  app.listen(PORT, () => {
    console.log(`[Feature-API] Server started on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer();
}
module.exports = app;

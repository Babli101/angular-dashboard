import express from "express";
import Lead from "../models/lead.js";

const router = express.Router();

// ✅ Get all leads
router.get("/", async (req, res) => {
  try {
    const leads = await Lead.find().sort({ createdAt: -1 });
    res.json(leads);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;

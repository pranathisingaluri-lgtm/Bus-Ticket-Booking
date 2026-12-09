
import express from "express";
import Bus from "../models/bus.js";

const router = express.Router();

// GET ALL BUSES
router.get("/", async (req, res) => {
  try {
    const buses = await Bus.find();

    res.status(200).json({
      message: "Buses fetched successfully",
      buses
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ADD A NEW BUS
router.post("/", async (req, res) => {
  try {
    const bus = new Bus(req.body);

    await bus.save();

    res.status(201).json({
      message: "Bus added successfully",
      bus
    });

  } catch (error) {
    res.status(500).json({
      message: "Error adding bus",
      error: error.message
    });
  }
});

// GET BUS BY ID
router.get("/:id", async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.id);

    if (!bus) {
      return res.status(404).json({
        message: "Bus not found"
      });
    }

    res.status(200).json({
      message: "Bus fetched successfully",
      bus
    });

  } catch (error) {
    res.status(500).json({
      message: "Error fetching bus",
      error: error.message
    });
  }
});
export default router;



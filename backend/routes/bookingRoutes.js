
import express from "express";
import Booking from "../models/booking.js";
import Bus from "../models/bus.js";
import { verifyToken } from "../middleware/auth.js";

const router = express.Router();

// 1. Create a booking
router.post("/", verifyToken, async (req, res) => {
  try {
    const { busId, passengerName, seats } = req.body;

    if (!busId || !passengerName || !Number.isInteger(seats) || seats < 1) {
      return res.status(400).json({
        message: "Valid busId, passengerName and seats are required"
      });
    }

    // Reduce seats only if enough seats are available
    const bus = await Bus.findOneAndUpdate(
      { _id: busId, availableSeats: { $gte: seats } },
      { $inc: { availableSeats: -seats } },
      { new: true }
    );

    if (!bus) {
      return res.status(400).json({
        message: "Bus not found or not enough seats available"
      });
    }

    try {
      const booking = await Booking.create({
        userId: req.user.id,
        busId,
        passengerName,
        seats,
        totalAmount: bus.price * seats
      });

      return res.status(201).json({
        message: "Booking successful",
        booking
      });
    } catch (error) {
      // Restore seats if booking creation fails
      await Bus.updateOne(
        { _id: busId },
        { $inc: { availableSeats: seats } }
      );
      throw error;
    }
  } catch (error) {
    res.status(500).json({
      message: "Booking failed",
      error: error.message
    });
  }
});

// 2. Get bookings of the logged-in user
router.get("/my-bookings", verifyToken, async (req, res) => {
  try {
    const bookings = await Booking.find({
      userId: req.user.id
    }).populate("busId");

    res.status(200).json({
      message: "Your bookings fetched successfully",
      bookings
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not fetch bookings",
      error: error.message
    });
  }
});

// 3. Cancel a booking
router.patch("/:id/cancel", verifyToken, async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      userId: req.user.id,
      status: "Confirmed"
    });

    if (!booking) {
      return res.status(404).json({
        message: "Active booking not found"
      });
    }

    const bus = await Bus.findByIdAndUpdate(
      booking.busId,
      { $inc: { availableSeats: booking.seats } },
      { new: true }
    );

    if (!bus) {
      return res.status(404).json({
        message: "Bus not found"
      });
    }

    booking.status = "Cancelled";
    await booking.save();

    res.status(200).json({
      message: "Booking cancelled successfully",
      booking
    });
  } catch (error) {
    res.status(500).json({
      message: "Cancellation failed",
      error: error.message
    });
  }
});

export default router;

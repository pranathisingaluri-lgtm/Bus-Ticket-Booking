
import mongoose from "mongoose";

const busSchema = new mongoose.Schema({
  busName: {
    type: String,
    required: true
  },
  busNumber: {
    type: String,
    required: true,
    unique: true
  },
  source: {
    type: String,
    required: true
  },
  destination: {
    type: String,
    required: true
  },
  departureTime: {
    type: String,
    required: true
  },
  arrivalTime: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  availableSeats: {
    type: Number,
    required: true
  }
}, { timestamps: true });

const Bus = mongoose.model("Bus", busSchema);

export default Bus;

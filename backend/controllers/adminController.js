import validator from "validator";
import bcrypt from "bcrypt";
import { v2 as cloudinary } from "cloudinary";
import doctorModel from "../models/doctorModel.js";
import jwt from "jsonwebtoken";
import appointmentModel from "../models/appointmentModel.js";
import { unlink } from "node:fs/promises";

// POST /api/admin/add-doctor (authAdmin + multer single 'image')
const addDoctor = async (req, res) => {
  const imageFile = req.file;
  try {
    const { name, email, password, speciality, degree, experience, about, fees, address } = req.body;
    if (!name || !email || !password || !speciality || !degree || !experience || !about || fees === undefined || !address || !imageFile) {
      return res.status(400).json({ success: false, message: "Missing details" });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const numericFees = Number(fees);
    if (!validator.isEmail(normalizedEmail)) {
      return res.status(400).json({ success: false, message: "Invalid email" });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
    }
    if (!Number.isFinite(numericFees) || numericFees < 0) {
      return res.status(400).json({ success: false, message: "Fees must be a non-negative number" });
    }
    let parsedAddress;
    try {
      parsedAddress = JSON.parse(address);
    } catch {
      return res.status(400).json({ success: false, message: "Invalid address" });
    }
    const existingDoctor = await doctorModel.findOne({ email: normalizedEmail });
    if (existingDoctor) {
      return res.status(409).json({ success: false, message: "A doctor with this email already exists" });
    }

    const hashed = await bcrypt.hash(password, await bcrypt.genSalt(10));
    const upload = await cloudinary.uploader.upload(imageFile.path, { resource_type: "image" });

    await doctorModel.create({
      name,
      email: normalizedEmail,
      password: hashed,
      image: upload.secure_url,
      speciality,
      degree,
      experience,
      about,
      fees: numericFees,
      address: parsedAddress,
      date: Date.now(),
    });
    return res.status(201).json({ success: true, message: "Doctor added" });
  } catch (e) {
    console.error("Error adding doctor:", e);
    return res.status(500).json({ success: false, message: "Unable to add doctor" });
  } finally {
    if (imageFile?.path) {
      try {
        await unlink(imageFile.path);
      } catch (error) {
        if (error.code !== "ENOENT") console.error("Unable to remove uploaded doctor image:", error);
      }
    }
  }
};

// POST /api/admin/login
const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (
      typeof email === "string" &&
      typeof password === "string" &&
      process.env.ADMIN_EMAIL &&
      process.env.ADMIN_PASSWORD &&
      process.env.JWT_SECRET &&
      email.trim().toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase() &&
      password === process.env.ADMIN_PASSWORD
    ) {
      const token = jwt.sign(
        { role: "admin", email: process.env.ADMIN_EMAIL },
        process.env.JWT_SECRET,
        { expiresIn: "7d" },
      );
      return res.json({ success: true, token });
    }
    return res.status(401).json({ success: false, message: "Invalid credentials" });
  } catch (e) {
    console.error("Admin login error:", e);
    return res.status(500).json({ success: false, message: "Unable to log in" });
  }
};

// GET /api/admin/all-doctors / all-appointments
const allDoctors = async (req, res) => {
  try {
    const doctors = await doctorModel.find({}).select("-password -slots_booked");
    return res.json({ success: true, doctors });
  } catch (e) {
    console.error("Unable to fetch doctors:", e);
    return res.status(500).json({ success: false, message: "Unable to fetch doctors" });
  }
};

const allAppointments = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({}).sort({ date: -1 });
    return res.json({ success: true, appointments });
  } catch (e) {
    console.error("Unable to fetch appointments:", e);
    return res.status(500).json({ success: false, message: "Unable to fetch appointments" });
  }
};

// POST /api/admin/change-availability - toggle doctor available
const changeAvailability = async (req, res) => {
  try {
    const { docId } = req.body;
    if (typeof docId !== "string" || !validator.isMongoId(docId)) {
      return res.status(400).json({ success: false, message: "Invalid doctor ID" });
    }
    const doc = await doctorModel.findById(docId);
    if (!doc) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }
    doc.available = !doc.available;
    await doc.save();
    return res.json({ success: true, message: "Availability changed", available: doc.available });
  } catch (e) {
    console.error("Unable to change doctor availability:", e);
    return res.status(500).json({ success: false, message: "Unable to change availability" });
  }
};

// POST /api/admin/cancel-appointment - video 12:14:57
const cancelAppointmentAdmin = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    if (typeof appointmentId !== "string" || !validator.isMongoId(appointmentId)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID" });
    }
    const appointment = await appointmentModel.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }
    if (!appointment.cancelled) {
      await doctorModel.updateOne(
        { _id: appointment.docId },
        { $pull: { [`slots_booked.${appointment.slotDate}`]: appointment.slotTime } },
      );
      appointment.cancelled = true;
      await appointment.save();
    }
    return res.json({ success: true, message: "Appointment cancelled" });
  } catch (e) {
    console.error("Unable to cancel appointment:", e);
    return res.status(500).json({ success: false, message: "Unable to cancel appointment" });
  }
};

// GET /api/admin/dashboard
const adminDashboard = async (req, res) => {
  try {
    const doctors = await doctorModel.find({});
    const appointments = await appointmentModel.find({});
    // unique patients by user email/id
    const patients = [...new Set(appointments.map((a) => a.userId))].length;
    const dashData = {
      doctors: doctors.length,
      appointments: appointments.length,
      patients,
      latestAppointments: [...appointments].sort((a, b) => b.date - a.date).slice(0, 5),
    };
    return res.json({ success: true, dashData });
  } catch (e) {
    console.error("Unable to load admin dashboard:", e);
    return res.status(500).json({ success: false, message: "Unable to load dashboard" });
  }
};

export {
  addDoctor,
  loginAdmin,
  allDoctors,
  allAppointments,
  changeAvailability,
  cancelAppointmentAdmin,
  adminDashboard,
};

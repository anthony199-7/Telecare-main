import validator from "validator";
import bcrypt from "bcrypt";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";
import jwt from "jsonwebtoken";
import { v2 as cloudinary } from "cloudinary";
import { unlink } from "node:fs/promises";

// POST /api/user/register
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.json({ success: false, message: "Missing details" });
    }
    if (!validator.isEmail(email)) {
      return res.json({ success: false, message: "Enter a valid email" });
    }
    if (password.length < 8) {
      return res.json({ success: false, message: "Password must be 8+ chars" });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const exists = await userModel.findOne({ email: normalizedEmail });
    if (exists) return res.json({ success: false, message: "User already exists" });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);
    const user = await userModel.create({ name, email: normalizedEmail, password: hashed });
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    res.json({ success: true, token });
  } catch (e) {
    res.json({ success: false, message: e.message });
  }
};

// POST /api/user/login
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }
    const user = await userModel.findOne({ email: email.trim().toLowerCase() }).select("+password");
    if (!user) return res.json({ success: false, message: "User does not exist" });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.json({ success: false, message: "Invalid credentials" });
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    res.json({ success: true, token });
  } catch (e) {
    res.json({ success: false, message: e.message });
  }
};

// GET /api/user/get-profile
const getProfile = async (req, res) => {
  try {
    const user = await userModel.findById(req.userId).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.json({ success: true, userData: user });
  } catch (e) {
    res.json({ success: false, message: e.message });
  }
};

// POST /api/user/update-profile
const updateProfile = async (req, res) => {
  const imageFile = req.file;
  try {
    const { name, email, phone, address, dob, gender } = req.body;
    if (!req.userId || !name || !email || !phone || !dob || !gender || !address) {
      return res.status(400).json({ success: false, message: "Missing details" });
    }
    if (!validator.isEmail(email)) {
      return res.status(400).json({ success: false, message: "Invalid email" });
    }
    let parsedAddress;
    try {
      parsedAddress = typeof address === "string" ? JSON.parse(address) : address;
    } catch {
      return res.status(400).json({ success: false, message: "Invalid address" });
    }
    if (!parsedAddress || typeof parsedAddress !== "object" || Array.isArray(parsedAddress)) {
      return res.status(400).json({ success: false, message: "Invalid address" });
    }

    const currentUser = await userModel.findById(req.userId).select("imagePublicId");
    if (!currentUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await userModel.findOne({
      email: normalizedEmail,
      _id: { $ne: req.userId },
    });
    if (existingUser) {
      return res.status(409).json({ success: false, message: "Email is already in use" });
    }

    const updateData = {
      name,
      email: normalizedEmail,
      phone,
      address: parsedAddress,
      dob,
      gender,
    };
    if (imageFile) {
      const upload = await cloudinary.uploader.upload(imageFile.path, {
        resource_type: "image",
        folder: "telecare_profiles",
      });
      updateData.image = upload.secure_url;
      updateData.imagePublicId = upload.public_id;
    }
    const updatedUser = await userModel.findByIdAndUpdate(req.userId, updateData, {
      new: true,
      runValidators: true,
    }).select("-password");
    if (!updatedUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    if (
      imageFile &&
      currentUser.imagePublicId &&
      currentUser.imagePublicId !== updatedUser.imagePublicId
    ) {
      try {
        await cloudinary.uploader.destroy(currentUser.imagePublicId);
      } catch (error) {
        console.error("Unable to remove previous user profile image:", error);
      }
    }
    return res.json({
      success: true,
      message: "Profile updated",
      userData: updatedUser,
    });
  } catch (e) {
    console.error("Unable to update user profile:", e);
    return res.status(500).json({ success: false, message: "Unable to update profile" });
  } finally {
    if (imageFile?.path) {
      try {
        await unlink(imageFile.path);
      } catch (error) {
        if (error.code !== "ENOENT") console.error("Unable to remove uploaded profile image:", error);
      }
    }
  }
};

// POST /api/user/book-appointment
const bookAppointment = async (req, res) => {
  const { docId, slotDate, slotTime } = req.body;
  const userId = req.userId;

  if (
    !userId ||
    typeof docId !== "string" ||
    !validator.isMongoId(docId) ||
    typeof slotDate !== "string" ||
    !/^\d{1,2}_\d{1,2}_\d{4}$/.test(slotDate) ||
    typeof slotTime !== "string" ||
    !slotTime.trim() ||
    slotTime.trim() !== slotTime ||
    slotTime.length > 32
  ) {
    return res.status(400).json({ success: false, message: "Invalid appointment details" });
  }

  const [day, month, year] = slotDate.split("_").map(Number);
  const requestedDate = new Date(year, month - 1, day);
  if (
    requestedDate.getFullYear() !== year ||
    requestedDate.getMonth() !== month - 1 ||
    requestedDate.getDate() !== day
  ) {
    return res.status(400).json({ success: false, message: "Invalid appointment date" });
  }

  try {
    const doc = await doctorModel.findById(docId).select("-password -slots_booked");
    if (!doc) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    if (!doc.available) {
      return res.status(409).json({ success: false, message: "Doctor not available" });
    }

    const user = await userModel.findById(userId).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const slotPath = `slots_booked.${slotDate}`;
    const reservedDoctor = await doctorModel.findOneAndUpdate(
      {
        _id: docId,
        available: true,
        [slotPath]: { $ne: slotTime },
      },
      { $addToSet: { [slotPath]: slotTime } },
      { new: true },
    );
    if (!reservedDoctor) {
      return res.status(409).json({ success: false, message: "Slot not available" });
    }

    try {
      await appointmentModel.create({
        userId,
        docId,
        slotDate,
        slotTime,
        userData: user,
        docData: doc,
        amount: doc.fees,
        date: Date.now(),
      });
    } catch (error) {
      await doctorModel.updateOne({ _id: docId }, { $pull: { [slotPath]: slotTime } });
      throw error;
    }

    return res.status(201).json({ success: true, message: "Appointment booked" });
  } catch (error) {
    console.error("Error booking appointment:", error);
    return res.status(500).json({ success: false, message: "Unable to book appointment" });
  }
};

// GET /api/user/appointments
const listAppointment = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({ userId: req.userId });
    return res.json({ success: true, appointments });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/user/cancel-appointment
const cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    if (typeof appointmentId !== "string" || !validator.isMongoId(appointmentId)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID" });
    }

    const appointment = await appointmentModel.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }
    if (appointment.userId !== req.userId) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    if (appointment.cancelled) {
      return res.status(409).json({ success: false, message: "Appointment already cancelled" });
    }

    const { docId, slotDate, slotTime } = appointment;
    const slotPath = `slots_booked.${slotDate}`;
    const doctor = await doctorModel.findByIdAndUpdate(
      docId,
      { $pull: { [slotPath]: slotTime } },
      { new: true },
    );
    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    appointment.cancelled = true;
    await appointment.save();
    return res.json({ success: true, message: "Appointment cancelled" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  bookAppointment,
  listAppointment,
  cancelAppointment,
};

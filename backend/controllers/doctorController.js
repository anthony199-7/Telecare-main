import validator from "validator";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { v2 as cloudinary } from "cloudinary";
import { unlink } from "node:fs/promises";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";

const loginDoctor = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }
    const doctor = await doctorModel.findOne({ email: email.trim().toLowerCase() });
    if (!doctor || !(await bcrypt.compare(password, doctor.password))) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: doctor._id.toString(), role: "doctor" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );
    return res.json({ success: true, token });
  } catch (error) {
    console.error("Doctor login error:", error);
    return res.status(500).json({ success: false, message: "Unable to log in" });
  }
};

const doctorAppointments = async (req, res) => {
  try {
    const appointments = await appointmentModel
      .find({ docId: req.doctorId })
      .sort({ date: -1 });
    return res.json({ success: true, appointments });
  } catch (error) {
    console.error("Unable to fetch doctor appointments:", error);
    return res.status(500).json({ success: false, message: "Unable to fetch appointments" });
  }
};

const doctorList = async (req, res) => {
  try {
    const doctors = await doctorModel.find({}).select("-password -email");
    return res.json({ success: true, doctors });
  } catch (error) {
    console.error("Unable to fetch doctors:", error);
    return res.status(500).json({ success: false, message: "Unable to fetch doctors" });
  }
};

const getDoctorById = async (req, res) => {
  try {
    if (!validator.isMongoId(req.params.docId)) {
      return res.status(400).json({ success: false, message: "Invalid doctor ID" });
    }
    const doctor = await doctorModel.findById(req.params.docId).select("-password");
    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }
    return res.json({ success: true, doctor });
  } catch (error) {
    console.error("Unable to fetch doctor:", error);
    return res.status(500).json({ success: false, message: "Unable to fetch doctor" });
  }
};

const completeAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    if (typeof appointmentId !== "string" || !validator.isMongoId(appointmentId)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID" });
    }
    const appointment = await appointmentModel.findOneAndUpdate(
      {
        _id: appointmentId,
        docId: req.doctorId,
        cancelled: false,
        isCompleted: false,
      },
      { isCompleted: true },
      { new: true },
    );
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found or already closed" });
    }
    return res.json({ success: true, message: "Appointment completed" });
  } catch (error) {
    console.error("Unable to complete appointment:", error);
    return res.status(500).json({ success: false, message: "Unable to complete appointment" });
  }
};

const cancelAppointmentDoctor = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    if (typeof appointmentId !== "string" || !validator.isMongoId(appointmentId)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID" });
    }
    const appointment = await appointmentModel.findOneAndUpdate(
      {
        _id: appointmentId,
        docId: req.doctorId,
        cancelled: false,
        isCompleted: false,
      },
      { cancelled: true },
      { new: true },
    );
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found or already closed" });
    }

    await doctorModel.updateOne(
      { _id: req.doctorId },
      {
        $pull: {
          [`slots_booked.${appointment.slotDate}`]: appointment.slotTime,
        },
      },
    );
    return res.json({ success: true, message: "Appointment cancelled" });
  } catch (error) {
    console.error("Unable to cancel appointment:", error);
    return res.status(500).json({ success: false, message: "Unable to cancel appointment" });
  }
};

const doctorDashboard = async (req, res) => {
  try {
    const appointments = await appointmentModel
      .find({ docId: req.doctorId })
      .sort({ date: -1 });
    const activeAppointments = appointments.filter((appointment) => !appointment.cancelled);
    const patients = new Set(appointments.map((appointment) => appointment.userId));
    const totalRevenue = activeAppointments.reduce(
      (total, appointment) =>
        appointment.payment || appointment.isCompleted ? total + appointment.amount : total,
      0,
    );
    const stats = {
      totalAppointments: appointments.length,
      completedAppointments: appointments.filter((appointment) => appointment.isCompleted).length,
      cancelledAppointments: appointments.filter((appointment) => appointment.cancelled).length,
      paidAppointments: appointments.filter((appointment) => appointment.payment && !appointment.cancelled).length,
      totalRevenue,
    };
    const dashData = {
      earnings: totalRevenue,
      appointments: appointments.length,
      patients: patients.size,
      latestAppointments: appointments.slice(0, 5),
    };
    return res.json({ success: true, stats, dashData });
  } catch (error) {
    console.error("Unable to load doctor dashboard:", error);
    return res.status(500).json({ success: false, message: "Unable to load dashboard" });
  }
};

const doctorProfile = async (req, res) => {
  try {
    const doctor = await doctorModel.findById(req.doctorId).select("-password");
    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }
    return res.json({ success: true, doctor, profileData: doctor });
  } catch (error) {
    console.error("Unable to load doctor profile:", error);
    return res.status(500).json({ success: false, message: "Unable to load profile" });
  }
};

const updateDoctorProfile = async (req, res) => {
  const imageFile = req.file;
  try {
    const { name, speciality, degree, experience, fees, address, available, about } = req.body;
    const updateData = {};
    for (const [field, value] of Object.entries({ name, speciality, degree, experience, about })) {
      if (value !== undefined) {
        if (typeof value !== "string" || !value.trim()) {
          return res.status(400).json({ success: false, message: `Invalid ${field}` });
        }
        updateData[field] = value.trim();
      }
    }
    if (fees !== undefined) {
      const numericFees = Number(fees);
      if (!Number.isFinite(numericFees) || numericFees < 0) {
        return res.status(400).json({ success: false, message: "Invalid fees" });
      }
      updateData.fees = numericFees;
    }
    if (address !== undefined) {
      try {
        updateData.address = typeof address === "string" ? JSON.parse(address) : address;
      } catch {
        return res.status(400).json({ success: false, message: "Invalid address" });
      }
      if (!updateData.address || typeof updateData.address !== "object" || Array.isArray(updateData.address)) {
        return res.status(400).json({ success: false, message: "Invalid address" });
      }
    }
    if (available !== undefined) {
      if (available !== true && available !== false && available !== "true" && available !== "false") {
        return res.status(400).json({ success: false, message: "Invalid availability" });
      }
      updateData.available = available === true || available === "true";
    }
    if (imageFile) {
      const upload = await cloudinary.uploader.upload(imageFile.path, {
        resource_type: "image",
        folder: "telecare_doctors",
      });
      updateData.image = upload.secure_url;
    }
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ success: false, message: "No profile changes provided" });
    }

    const doctor = await doctorModel.findByIdAndUpdate(req.doctorId, updateData, {
      new: true,
      runValidators: true,
    }).select("-password");
    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }
    return res.json({ success: true, message: "Profile updated", doctor });
  } catch (error) {
    console.error("Unable to update doctor profile:", error);
    return res.status(500).json({ success: false, message: "Unable to update profile" });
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

const changeDoctorAvailability = async (req, res) => {
  try {
    const doctor = await doctorModel.findById(req.doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }
    doctor.available = !doctor.available;
    await doctor.save();
    return res.json({
      success: true,
      message: "Availability updated",
      available: doctor.available,
    });
  } catch (error) {
    console.error("Unable to change doctor availability:", error);
    return res.status(500).json({ success: false, message: "Unable to change availability" });
  }
};

export {
  loginDoctor,
  doctorAppointments,
  doctorList,
  getDoctorById,
  completeAppointment,
  cancelAppointmentDoctor,
  doctorDashboard,
  doctorProfile,
  updateDoctorProfile,
  changeDoctorAvailability,
};

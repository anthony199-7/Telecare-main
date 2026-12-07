import express from "express";
import {
  cancelAppointmentDoctor,
  changeDoctorAvailability,
  completeAppointment,
  doctorAppointments,
  doctorDashboard,
  doctorList,
  doctorProfile,
  getDoctorById,
  loginDoctor,
  updateDoctorProfile,
} from "../controllers/doctorController.js";
import authDoctor from "../middlewares/authDoctor.js";
import upload from "../middlewares/multer.js";

const doctorRouter = express.Router();
doctorRouter.post("/login", loginDoctor);
doctorRouter.get("/list", doctorList);
doctorRouter.get("/profile", authDoctor, doctorProfile);
doctorRouter.get("/appointments", authDoctor, doctorAppointments);
doctorRouter.get("/dashboard", authDoctor, doctorDashboard);
doctorRouter.post("/complete-appointment", authDoctor, completeAppointment);
doctorRouter.post("/cancel-appointment", authDoctor, cancelAppointmentDoctor);
doctorRouter.post("/change-availability", authDoctor, changeDoctorAvailability);
doctorRouter.post(
  "/update-profile",
  authDoctor,
  upload.single("image"),
  updateDoctorProfile,
);
doctorRouter.get("/:docId", getDoctorById);
export default doctorRouter;
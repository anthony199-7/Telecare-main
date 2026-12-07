import jwt from "jsonwebtoken";
import doctorModel from "../models/doctorModel.js";

const authDoctor = async (req, res, next) => {
  try {
    const token =
      req.headers.dtoken ||
      req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (!token) {
      return res.status(401).json({ success: false, message: "Not authorized" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (
      !decoded.id ||
      (decoded.role !== undefined && decoded.role !== "doctor") ||
      !(await doctorModel.exists({ _id: decoded.id }))
    ) {
      return res.status(401).json({ success: false, message: "Not authorized" });
    }

    req.doctorId = decoded.id;
    return next();
  } catch {
    return res.status(401).json({ success: false, message: "Not authorized" });
  }
};

export default authDoctor;

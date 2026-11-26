import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

export const requireAuth = async (req, res, next) => {
  const token = req.cookies?.["jwt-netflix"];
  if (!token) {
    return res.status(401).json({ success: false, message: "Authentication required." });
  }
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }
    throw error;
  }

  if (typeof payload === "string" || typeof payload.userId !== "string") {
    return res.status(401).json({ success: false, message: "Authentication required." });
  }

  const user = await User.findById(payload.userId);
  if (!user) {
    return res.status(401).json({ success: false, message: "Authentication required." });
  }

  req.user = user;
  return next();
};

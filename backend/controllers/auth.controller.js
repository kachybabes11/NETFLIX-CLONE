import jwt from "jsonwebtoken";
import User, { PROFILE_PICTURES } from "../models/user.model.js";
import { generateTokenAndSetCookie } from "../utils/generateToken.js";

const COOKIE_NAME = "jwt-netflix";
const isSecureCookie = () => process.env.NODE_ENV !== "development";

const getPublicUser = (user) => ({
  id: user._id,
  email: user.email,
  profilePic: user.profilePic
});

export const signUp = async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({
      success: false,
      message: "Email and password are required."
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      success: false,
      message: "Provide a valid email and a password between 8 and 72 bytes."
    });
  }

  try {
    const profilePic =
      PROFILE_PICTURES[Math.floor(Math.random() * PROFILE_PICTURES.length)];
    const user = await User.create({ email: normalizedEmail, password, profilePic });
    generateTokenAndSetCookie(user._id, res);
    return res.status(201).json({
      success: true,
      user: getPublicUser(user)
    });
  } catch (error) {
    if (error?.code === 11000 && error?.keyPattern?.email) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    throw error;
  }
};

export const signIn = async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({
      success: false,
      message: "Email and password are required."
    });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() })
    .select("+password");
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({
      success: false,
      message: "Invalid credentials."
    });
  }

  generateTokenAndSetCookie(user._id, res);
  return res.status(200).json({
    success: true,
    user: getPublicUser(user)
  });
};

export const signOut = (_req, res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: "strict",
    secure: isSecureCookie(),
    path: "/"
  });
  return res.status(200).json({ success: true });
};

export const getMe = async (req, res) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required."
    });
  }

  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        success: false,
        message: "Authentication required."
      });
    }
    throw error;
  }

  if (typeof payload === "string" || typeof payload.userId !== "string") {
    return res.status(401).json({
      success: false,
      message: "Authentication required."
    });
  }

  const user = await User.findById(payload.userId);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required."
    });
  }

  return res.status(200).json({
    success: true,
    user: getPublicUser(user)
  });
};

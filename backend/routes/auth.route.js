import express from "express";
import { getMe, signIn, signOut, signUp } from "../controllers/auth.controller.js";

const router = express.Router();

router.post("/signup", signUp);
router.post("/signin", signIn);
router.post("/logout", signOut);
router.get("/me", getMe)

export default router
import express from "express";
import { register, login, logout, getMe } from "../controller/auth.controller.js";
import { isAuthenticated } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/logout", logout);
router.post("/logout", logout);
router.get("/me", isAuthenticated, getMe);

export default router;

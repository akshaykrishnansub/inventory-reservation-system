import { Router } from "express";
import { register,login, getCurrentUser, logout } from "../controllers/authController.js";
import { authenticateToken } from "../middleware/auth.middleware.js";

const router=Router();

router.post('/register',register);
router.post('/login',login);
router.get("/me",authenticateToken,getCurrentUser);
router.post("/logout",authenticateToken,logout);

export default router;
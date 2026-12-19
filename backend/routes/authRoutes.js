const express = require("express");
const rateLimit = require("express-rate-limit");

const {
  signup,
  login,
  logout,
  demoLogin
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");

const demoLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,                  // ek IP se 20 requests
  message: { message: "Too many requests, please try again later" },
});

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", protect, logout);
router.post("/demo", demoLimiter, demoLogin);

router.get("/protected", protect, (req, res) => {
  res.status(200).json({
    message: "You are authenticated",
    userId: req.userId,
  });
});

module.exports = router;
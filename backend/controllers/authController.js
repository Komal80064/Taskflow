const bcrypt = require("bcryptjs");
const User = require("../models/user");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const Task = require("../models/task");       
const Project = require("../models/project"); // same

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};


const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    // Create JWT after successful signup
    const token = jwt.sign(
      {
        userId: user._id,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      },
    );

    // Store JWT in httpOnly cookie
    res
      .cookie("token", token, cookieOptions)
      .status(201)
      .json({
        message: "Account created successfully",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
      });
  } catch (error) {
    console.error("Signup error:", error);

    res.status(500).json({
      message: "Failed to register user",
    });
  }
};

const fmt = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10); // YYYY-MM-DD
};

const seedDemoData = async (userId) => {
  // Pehle purana demo data hatao (pichle recruiter ka kiya hua)
  await Task.deleteMany({ userId });
  await Project.deleteMany({ userId });

  const [website, resume, learning] = await Project.insertMany([
    { userId, name: "Website Redesign", description: "Redesign the company landing page" },
    { userId, name: "Job Search", description: "Resume, applications and interview prep" },
    { userId, name: "Learn React", description: "Hooks, routing and state management" },
  ]);

  const t = (title, projectId, priority, dueOffset, status = "Pending") => ({
    userId,
    title,
    projectId,
    priority,
    dueDate: fmt(dueOffset),
    status,
    reminderSent: true, // demo user ko push reminders nahi bhejne
  });

  await Task.insertMany([
    // Website Redesign
    t("Design homepage layout", website._id, "High", -2, "Completed"),
    t("Build responsive navbar", website._id, "Medium", 0, "Completed"),
    t("Write landing page copy", website._id, "Medium", 1),
    t("Test on mobile devices", website._id, "High", 3),

    // Job Search
    t("Update resume", resume._id, "High", -1, "Completed"),
    t("Apply to 5 internships", resume._id, "High", 0),
    t("Practice DSA problems", resume._id, "Medium", 2),
    t("Prepare for mock interview", resume._id, "Low", 5),

    // Learn React
    t("Finish useEffect tutorial", learning._id, "Medium", -3, "Completed"),
    t("Build a small todo app", learning._id, "Medium", 4),

    // Bina project wale
    t("Reply to emails", null, "Low", 0),
    t("Plan weekly goals", null, "Medium", 1),
  ]);
};

const DEMO_EMAIL = "demo@taskflow.com";

const demoLogin = async (req, res) => {
  try {
    let user = await User.findOne({ email: DEMO_EMAIL });

    if (!user) {
      const randomPassword = crypto.randomBytes(24).toString("hex");
      const hashedPassword = await bcrypt.hash(randomPassword, 10);

      user = await User.create({
        name: "Demo User",
        email: DEMO_EMAIL,
        password: hashedPassword,
      });
    }

    // Har demo login par data fresh ho jayega
    await seedDemoData(user._id);

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    res
      .cookie("token", token, cookieOptions)
      .status(200)
      .json({
        message: "Demo login successful",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
      });
  } catch (error) {
    console.error("Demo login error:", error);

    res.status(500).json({
      message: "Failed to login as demo user",
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password,
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        userId: user._id,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      },
    );

    res
      .cookie("token", token, cookieOptions)
      .status(200)
      .json({
        message: "Login successful",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
      });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Failed to login",
    });
  }
};

const logout = (req, res) => {
  res
    .clearCookie("token", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
    })
    .status(200)
    .json({
      message: "Logout successful",
    });
};

module.exports = {
  signup,
  login,
  logout,
  demoLogin
};


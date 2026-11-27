const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const asyncHandler = require("../utils/asyncHandler");
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ success: false, message: "Name, email and password are required" });
  if (password.length < 8) return res.status(400).json({ success: false, message: "Password must contain at least 8 characters" });
  const normalizedEmail = email.toLowerCase().trim();
  if (await User.findOne({ email: normalizedEmail })) return res.status(409).json({ success: false, message: "Email already registered" });
  const user = await User.create({ name, email: normalizedEmail, password: await bcrypt.hash(password, 12) });
  res.status(201).json({ success: true, message: "User registered successfully", user: { id: user._id, name: user.name, email: user.email } });
});
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ success: false, message: "Email and password are required" });
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ success: false, message: "Invalid email or password" });
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
  res.json({ success: true, message: "Login successful", token, user: { id: user._id, name: user.name, email: user.email } });
});
module.exports = { register, login };

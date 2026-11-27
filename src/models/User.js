const mongoose = require("mongoose");
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  storageUsed: { type: Number, default: 0, min: 0 },
  storageQuota: { type: Number, default: () => Number(process.env.USER_STORAGE_QUOTA || 20971520) }
}, { timestamps: true });
module.exports = mongoose.model("User", userSchema);

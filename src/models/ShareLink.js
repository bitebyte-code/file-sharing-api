const mongoose = require("mongoose");
const shareSchema = new mongoose.Schema({
  file: { type: mongoose.Schema.Types.ObjectId, ref: "File", required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  token: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: true },
  passwordHash: { type: String, default: null },
  revoked: { type: Boolean, default: false }
}, { timestamps: true });
module.exports = mongoose.model("ShareLink", shareSchema);

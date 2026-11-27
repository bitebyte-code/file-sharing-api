const ShareLink = require("../models/ShareLink");
const File = require("../models/File");
const bcrypt = require("bcryptjs");
const tokenService = require("../services/token.service");
const storage = require("../services/storage.service");
const asyncHandler = require("../utils/asyncHandler");

const createShare = asyncHandler(async (req, res) => {
  const { expiresIn = "1d", password } = req.body || {};
  const allowedExpiry = ["1m", "5m", "15m", "1h", "6h", "12h", "1d", "7d", "30d"];
  if (!allowedExpiry.includes(expiresIn)) return res.status(400).json({ success: false, message: "Invalid expiry. Allowed values: " + allowedExpiry.join(", ") });
  const file = await File.findOne({ _id: req.params.fileId, owner: req.user.id, deleted: false });
  if (!file) return res.status(404).json({ success: false, message: "File not found" });
  const token = tokenService.createShareToken({ fileId: file._id.toString(), ownerId: req.user.id }, expiresIn);
  const decoded = tokenService.verifyShareToken(token);
  const passwordHash = password ? await bcrypt.hash(password, 10) : null;
  const share = await ShareLink.create({ file: file._id, owner: req.user.id, token, expiresAt: new Date(decoded.exp * 1000), passwordHash });
  res.status(201).json({ success: true, message: "Share link created", share: { id: share._id, token, expiresAt: share.expiresAt, protected: Boolean(passwordHash), url: `${req.protocol}://${req.get("host")}/api/shares/${token}` } });
});
async function findValidShare(token) {
  const share = await ShareLink.findOne({ token, revoked: false }).populate("file");
  if (!share || !share.file || share.file.deleted) return { error: "Share link not found", status: 404 };
  if (share.expiresAt <= new Date()) return { error: "Share link expired", status: 410 };
  try { tokenService.verifyShareToken(share.token); } catch { return { error: "Share link expired or invalid", status: 410 }; }
  return { share };
}
const getSharedFile = asyncHandler(async (req, res) => {
  const result = await findValidShare(req.params.token);
  if (result.error) return res.status(result.status).json({ success: false, message: result.error });
  const { share } = result;
  res.json({ success: true, protected: Boolean(share.passwordHash), file: { name: share.file.originalName, size: share.file.size, mimeType: share.file.mimeType }, downloadUrl: `${req.protocol}://${req.get("host")}/api/shares/${share.token}/download` });
});
const downloadSharedFile = asyncHandler(async (req, res) => {
  const result = await findValidShare(req.params.token);
  if (result.error) return res.status(result.status).json({ success: false, message: result.error });
  const { share } = result;
  if (share.passwordHash) {
    const password = req.body && req.body.password;
    if (!password) return res.status(401).json({ success: false, message: "Password required" });
    if (!(await bcrypt.compare(password, share.passwordHash))) return res.status(401).json({ success: false, message: "Incorrect password" });
  }
  const file = share.file;
  const stream = await storage.getFileStream(file);
  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("Content-Length", file.size);
  res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(file.originalName)}`);
  stream.on("error", (error) => res.destroy(error));
  stream.pipe(res);
});
const revokeShare = asyncHandler(async (req, res) => {
  const share = await ShareLink.findOne({ _id: req.params.shareId, owner: req.user.id });
  if (!share) return res.status(404).json({ success: false, message: "Share link not found" });
  share.revoked = true; await share.save();
  res.json({ success: true, message: "Share link revoked" });
});
const getMyShares = asyncHandler(async (req, res) => {
  const shares = await ShareLink.find({ owner: req.user.id }).populate("file", "originalName size mimeType").sort({ createdAt: -1 });
  res.json({ success: true, count: shares.length, shares });
});
module.exports = { createShare, getSharedFile, downloadSharedFile, revokeShare, getMyShares };

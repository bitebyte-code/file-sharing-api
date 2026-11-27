const File = require("../models/File");
const User = require("../models/User");
const ShareLink = require("../models/ShareLink");
const storage = require("../services/storage.service");
const asyncHandler = require("../utils/asyncHandler");

const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: "Please upload a file" });
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  if (user.storageUsed + req.file.size > user.storageQuota) {
    await require("fs").promises.unlink(req.file.path).catch(() => {});
    return res.status(413).json({ success: false, message: "Storage quota exceeded", quota: { used: user.storageUsed, limit: user.storageQuota } });
  }
  let stored;
  try { stored = await storage.saveFile(req.file); }
  catch (err) { await require("fs").promises.unlink(req.file.path).catch(() => {}); throw err; }
  try {
    const file = await File.create({
      owner: user._id, originalName: req.file.originalname, storedName: stored.storedName,
      mimeType: req.file.mimetype, size: req.file.size, storagePath: stored.storagePath,
      storageProvider: stored.storageProvider
    });
    user.storageUsed += req.file.size;
    await user.save();
    res.status(201).json({ success: true, message: "File uploaded successfully", file });
  } catch (err) {
    await storage.deleteStoredFile({ ...stored });
    throw err;
  }
});
const getMyFiles = asyncHandler(async (req, res) => {
  const files = await File.find({ owner: req.user.id, deleted: false }).sort({ createdAt: -1 });
  res.json({ success: true, count: files.length, files });
});
const getFileDetails = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user.id, deleted: false });
  if (!file) return res.status(404).json({ success: false, message: "File not found" });
  res.json({ success: true, file });
});
const streamDownload = async (file, res) => {
  const stream = await storage.getFileStream(file);
  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("Content-Length", file.size);
  res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(file.originalName)}`);
  stream.on("error", (error) => res.destroy(error));
  stream.pipe(res);
};
const downloadFile = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user.id, deleted: false });
  if (!file) return res.status(404).json({ success: false, message: "File not found" });
  await streamDownload(file, res);
});
const deleteFile = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user.id, deleted: false });
  if (!file) return res.status(404).json({ success: false, message: "File not found" });
  file.deleted = true; file.deletedAt = new Date(); await file.save();
  await User.findByIdAndUpdate(file.owner, { $inc: { storageUsed: -file.size } });
  await ShareLink.updateMany({ file: file._id }, { revoked: true });
  res.json({ success: true, message: "File marked for deletion; cleanup will remove it" });
});
const getStorageUsage = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  res.json({ success: true, storage: { used: user.storageUsed, quota: user.storageQuota, available: Math.max(0, user.storageQuota - user.storageUsed), usedPercentage: user.storageQuota ? Math.round(user.storageUsed / user.storageQuota * 100) : 0 } });
});
module.exports = { uploadFile, getMyFiles, getFileDetails, downloadFile, deleteFile, getStorageUsage, streamDownload };

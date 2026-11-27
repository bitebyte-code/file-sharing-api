const cron = require("node-cron");
const ShareLink = require("../models/ShareLink");
const File = require("../models/File");
const storage = require("./storage.service");
async function cleanup() {
  const expired = await ShareLink.deleteMany({ expiresAt: { $lte: new Date() } });
  console.log(`Expired links removed: ${expired.deletedCount}`);
  const pending = await File.find({ deleted: true });
  for (const file of pending) {
    try {
      await storage.deleteStoredFile(file);
      await ShareLink.deleteMany({ file: file._id });
      await File.deleteOne({ _id: file._id });
    } catch (error) {
      console.error(`Cleanup failed for ${file._id}: ${error.message}`);
    }
  }
  console.log(`Soft-deleted files cleaned: ${pending.length}`);
}
function startCleanupJob() {
  cron.schedule("0 * * * *", () => cleanup().catch(err => console.error("Cleanup job error", err)));
  console.log("Cleanup scheduled hourly");
}
module.exports = { startCleanupJob, cleanup };

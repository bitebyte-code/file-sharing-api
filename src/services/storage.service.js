const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const { pipeline } = require("stream/promises");
const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const root = path.join(__dirname, "../../uploads/files");
fs.mkdirSync(root, { recursive: true });
const driver = (process.env.STORAGE_DRIVER || "local").toLowerCase();
const s3 = driver === "s3" ? new S3Client({
  region: process.env.S3_REGION || "us-east-1",
  endpoint: process.env.S3_ENDPOINT || undefined,
  forcePathStyle: Boolean(process.env.S3_ENDPOINT),
  credentials: process.env.S3_ACCESS_KEY && process.env.S3_SECRET_KEY ? {
    accessKeyId: process.env.S3_ACCESS_KEY, secretAccessKey: process.env.S3_SECRET_KEY
  } : undefined
}) : null;
async function saveFile(upload) {
  const storedName = randomUUID();
  if (driver === "s3") {
    await s3.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: storedName, Body: fs.createReadStream(upload.path), ContentType: upload.mimetype }));
    await fs.promises.unlink(upload.path);
    return { storedName, storagePath: storedName, storageProvider: "s3" };
  }
  const destination = path.join(root, storedName);
  await pipeline(fs.createReadStream(upload.path), fs.createWriteStream(destination));
  await fs.promises.unlink(upload.path);
  return { storedName, storagePath: destination, storageProvider: "local" };
}
async function getFileStream(file) {
  if (file.storageProvider === "s3") {
    const result = await s3.send(new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: file.storagePath }));
    return result.Body;
  }
  return fs.createReadStream(file.storagePath);
}
async function deleteStoredFile(file) {
  if (file.storageProvider === "s3") {
    await s3.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: file.storagePath }));
  } else if (fs.existsSync(file.storagePath)) {
    await fs.promises.unlink(file.storagePath);
  }
}
module.exports = { saveFile, getFileStream, deleteStoredFile };

const jwt = require("jsonwebtoken");
const createShareToken = (payload, expiresIn) => jwt.sign(payload, process.env.SHARE_SECRET, { expiresIn });
const verifyShareToken = (token) => jwt.verify(token, process.env.SHARE_SECRET);
module.exports = { createShareToken, verifyShareToken };

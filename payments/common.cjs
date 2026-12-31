const { randomBytes, createHash } = require("node:crypto");
const random = () => randomBytes(32).toString("base64url");
const hash = (value) => createHash("sha256").update(value).digest("hex");
const failure = (status, message) =>
  Object.assign(new Error(message), { status });
module.exports = { random, hash, failure };

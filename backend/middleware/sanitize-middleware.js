const { filterXSS } = require("xss");

/**
 * Defence-in-depth input sanitisation for request bodies:
 *  - drops keys starting with "$" or containing "." (NoSQL operator injection)
 *  - strips HTML/script from string values (stored XSS)
 * Password fields are left untouched so hashing sees the exact user input.
 */
const SKIP = new Set(["password", "currentPassword", "newPassword"]);

const xssOptions = { whiteList: {}, stripIgnoreTag: true, stripIgnoreTagBody: ["script", "style"] };

const clean = (value, key) => {
  if (typeof value === "string") return SKIP.has(key) ? value : filterXSS(value, xssOptions);
  if (Array.isArray(value)) return value.map((v) => clean(v, key));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith("$") || k.includes(".")) continue;
      out[k] = clean(v, k);
    }
    return out;
  }
  return value;
};

const sanitizeMiddleware = (req, res, next) => {
  if (req.body && typeof req.body === "object") req.body = clean(req.body);
  next();
};

module.exports = sanitizeMiddleware;
module.exports.clean = clean;

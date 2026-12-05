const AppError = require("./app-error");

/**
 * Converts a request query string into a SAFE MongoDB filter.
 * Only whitelisted fields and comparison operators are accepted, values are cast
 * to the expected type, and free-text values are regex-escaped. This prevents
 * NoSQL operator injection (e.g. ?owner[ne]=x, ?title[where]=...) and ReDoS.
 */
const OPERATORS = ["gt", "gte", "lt", "lte", "in", "ne"];

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const castValue = (type, raw) => {
  if (Array.isArray(raw)) raw = raw[0];
  if (raw === undefined || raw === null || raw === "") return undefined;
  if (typeof raw === "object") throw new AppError("Invalid filter value", 400);
  switch (type) {
    case "number": {
      const n = Number(raw);
      if (Number.isNaN(n)) throw new AppError(`Invalid number: ${raw}`, 400);
      return n;
    }
    case "date": {
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) throw new AppError(`Invalid date: ${raw}`, 400);
      return d;
    }
    default:
      return String(raw).slice(0, 100);
  }
};

/**
 * @param {object} query   req.query
 * @param {object} schema  { field: { type: 'text'|'exact'|'number'|'date' } }
 */
const buildFilter = (query, schema) => {
  const filter = {};

  for (const [field, raw] of Object.entries(query)) {
    const def = schema[field];
    if (!def) continue; // unknown fields (page, limit, sort, ...) are ignored
    const scalarType = def.type === "text" ? "exact" : def.type;

    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const ops = {};
      for (const [op, opRaw] of Object.entries(raw)) {
        if (!OPERATORS.includes(op)) throw new AppError(`Operator "${op}" is not allowed`, 400);
        if (op === "in") {
          ops.$in = String(opRaw)
            .split(",")
            .map((v) => castValue(scalarType, v))
            .filter((v) => v !== undefined);
        } else {
          const v = castValue(scalarType, opRaw);
          if (v !== undefined) ops[`$${op}`] = v;
        }
      }
      if (Object.keys(ops).length) filter[field] = ops;
      continue;
    }

    const value = castValue(scalarType, raw);
    if (value === undefined) continue;
    filter[field] = def.type === "text" ? { $regex: escapeRegex(value), $options: "i" } : value;
  }

  return filter;
};

/** Sort string like "-price,year" restricted to whitelisted fields. */
const buildSort = (sortParam, allowed, fallback = "-createdAt") => {
  if (!sortParam) return fallback;
  const parts = String(sortParam)
    .split(",")
    .map((s) => s.trim())
    .filter((s) => allowed.includes(s.replace(/^-/, "")));
  return parts.length ? parts.join(" ") : fallback;
};

const getPagination = (query, defaultLimit = 10, maxLimit = 100) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

const paginationMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit) || 1,
});

module.exports = { buildFilter, buildSort, getPagination, paginationMeta, escapeRegex };

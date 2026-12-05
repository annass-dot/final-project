/**
 * Minimal in-process background job queue.
 *
 * Request handlers call `enqueue(name, payload)` and return immediately (HTTP 201/202);
 * a worker loop processes jobs one at a time with exponential-backoff retries.
 * Handlers are registered in jobs/handlers.js. For multi-instance scaling this
 * interface can be swapped for BullMQ/Redis without touching callers.
 */
const handlers = new Map();
const pending = [];
const history = []; // last N finished jobs, exposed to admins for observability
let running = false;
let idCounter = 0;

const MAX_ATTEMPTS = 3;
const HISTORY_SIZE = 50;

const register = (name, fn) => handlers.set(name, fn);

const record = (job, state, error) => {
  history.unshift({ id: job.id, name: job.name, state, attempts: job.attempts, error, finishedAt: new Date() });
  history.length = Math.min(history.length, HISTORY_SIZE);
};

const work = async () => {
  if (running) return;
  running = true;
  while (pending.length) {
    const job = pending.shift();
    const handler = handlers.get(job.name);
    if (!handler) {
      record(job, "failed", "No handler registered");
      continue;
    }
    try {
      job.attempts += 1;
      await handler(job.payload);
      record(job, "completed");
    } catch (err) {
      if (job.attempts < MAX_ATTEMPTS) {
        const delay = 2 ** job.attempts * 1000;
        setTimeout(() => {
          pending.push(job);
          work();
        }, delay).unref();
      } else {
        console.error(`[queue] job ${job.name}#${job.id} failed permanently:`, err.message);
        record(job, "failed", err.message);
      }
    }
  }
  running = false;
};

const enqueue = (name, payload = {}) => {
  const job = { id: ++idCounter, name, payload, attempts: 0, createdAt: new Date() };
  if (process.env.NODE_ENV === "test" && !process.env.RUN_JOBS_IN_TEST) {
    record(job, "skipped");
    return job.id;
  }
  pending.push(job);
  setImmediate(work);
  return job.id;
};

const stats = () => ({ pending: pending.length, recent: history.slice(0, 20) });

module.exports = { register, enqueue, stats };

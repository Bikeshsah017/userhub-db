export function send(res, message, data, status = 200, extra = {}) {
  return res.status(status).json({ success: true, message, data, ...extra });
}

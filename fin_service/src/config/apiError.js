export class ApiRequestError extends Error {
  constructor(message, { status = 0, code = "unknown" } = {}) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

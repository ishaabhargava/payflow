// An error we expect and know how to describe to the client.
class AppError extends Error {
    constructor(status, code, message, details) {
      super(message);
      this.name = 'AppError';
      this.status = status;   // HTTP status
      this.code = code;       // stable machine-readable string for the frontend
      this.details = details; // optional, e.g. field-level validation errors
    }
  }
  
  module.exports = AppError;
// Thrown by controllers and services for an expected client error; errorHandler
// turns it into the response, so every error leaves the API through one place.
export default class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

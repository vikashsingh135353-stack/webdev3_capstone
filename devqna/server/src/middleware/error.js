import { HttpError } from '../utils/http.js';

export function notFound() {
  throw new HttpError(404, 'That address does not exist.');
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0];
    return res.status(409).json({ message: `That ${field || 'value'} is already taken.` });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The request body is not valid JSON.' });
  }
  const status = error.status || (['ValidationError', 'CastError'].includes(error.name) ? 400 : 500);
  if (status >= 500) console.error(error);
  res.status(status).json({
    message: status >= 500 ? 'Something went wrong on the server. Try again.' : error.message,
    ...(error.fields && { fields: error.fields }),
  });
}

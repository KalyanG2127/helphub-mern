export function assertDemoDatabaseUri(uri) {
  if (!uri) throw new Error('DEMO_MONGODB_URI is required; the seed never uses MONGODB_URI.');

  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error('DEMO_MONGODB_URI must be a valid MongoDB connection string.');
  }

  if (!['mongodb:', 'mongodb+srv:'].includes(parsed.protocol)) {
    throw new Error('DEMO_MONGODB_URI must use the mongodb or mongodb+srv protocol.');
  }

  if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(parsed.hostname.toLowerCase())) {
    throw new Error('Demo seeding is restricted to a local MongoDB server.');
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
  } catch {
    throw new Error('DEMO_MONGODB_URI contains an invalid database name.');
  }

  if (databaseName !== 'helphub_demo') {
    throw new Error('Demo seeding is restricted to the helphub_demo database.');
  }

  return uri;
}

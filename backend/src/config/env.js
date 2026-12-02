require('dotenv').config();

const required = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'JWT_SECRET'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  // Fail fast: the app cannot work without these.
  throw new Error(`Missing required env vars: ${missing.join(', ')}`);
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  // Comma-separated list of allowed browser origins.
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map((s) => s.trim()),
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  storageBucket: process.env.STORAGE_BUCKET || 'attachments',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 5,
  // Number of reverse proxies in front (nginx in Docker = 1), so rate limiting sees the real client IP.
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
};

env.isProduction = env.nodeEnv === 'production';

module.exports = env;

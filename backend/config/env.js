import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../.env');

dotenv.config({ path: envPath, override: true });

const normalizeEnvValue = (value) => {
  if (typeof value !== 'string') {
    return value;
  }

  return value.trim().replace(/^['"]|['"]$/g, '');
};

export const env = {
  NODE_ENV: normalizeEnvValue(process.env.NODE_ENV) || 'development',
  PORT: normalizeEnvValue(process.env.PORT) || 5000,
  MONGODB_URI: normalizeEnvValue(process.env.MONGODB_URI),
  JWT_SECRET: normalizeEnvValue(process.env.JWT_SECRET) || 'development_jwt_secret_change_me',
  JWT_EXPIRES_IN: normalizeEnvValue(process.env.JWT_EXPIRES_IN) || '7d',
  CLIENT_URL: normalizeEnvValue(process.env.CLIENT_URL),
  GEMINI_API_KEY: normalizeEnvValue(process.env.GEMINI_API_KEY),
  GEMINI_MODEL: normalizeEnvValue(process.env.GEMINI_MODEL) || 'gemini-2.5-flash',
  HAS_CUSTOM_JWT_SECRET: Boolean(normalizeEnvValue(process.env.JWT_SECRET))
};

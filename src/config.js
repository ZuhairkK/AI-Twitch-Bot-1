import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env');

// Ensure .env file exists
if (!fs.existsSync(envPath)) {
  console.error(`ERROR: .env file not found at ${envPath}`);
  process.exit(1);
}

// Load .env file explicitly
const result = dotenv.config({ path: envPath });
if (result.error) {
  console.error('Error loading .env:', result.error);
  process.exit(1);
}

export const config = {
  // Twitch Settings
  twitch: {
    channel: process.env.TWITCH_CHANNEL || '',
    username: process.env.TWITCH_BOT_USERNAME || '',
    oauth: process.env.TWITCH_OAUTH_TOKEN || '',
  },

  // OpenAI Settings
  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo',
  },

  // Moderation Settings
  moderation: {
    enabled: process.env.MODERATION_ENABLED === 'true',
    spamDetection: process.env.SPAM_DETECTION === 'true',
    timeoutDuration: parseInt(process.env.TIMEOUT_DURATION || '300'),
    deleteMessage: process.env.DELETE_MESSAGE === 'true',
  },

  // Logging Settings
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    logsDir: path.join(__dirname, '..', 'logs'),
  },
};

export default config;

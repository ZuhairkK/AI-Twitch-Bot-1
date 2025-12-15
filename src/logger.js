import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Initialize logs directory early
const logsDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Lazy load config to avoid circular dependencies
let config = null;
const getConfig = async () => {
  if (!config) {
    try {
      const configModule = await import('./config.js');
      config = configModule.default || configModule.config;
    } catch (e) {
      // Fallback if config loading fails
      return { logging: { level: 'info' } };
    }
  }
  return config;
};

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const getTimestamp = () => new Date().toISOString();

const logToFile = (level, message) => {
  try {
    const logFile = path.join(logsDir, `bot-${new Date().toISOString().split('T')[0]}.log`);
    const logMessage = `[${getTimestamp()}] [${level.toUpperCase()}] ${message}\n`;
    fs.appendFileSync(logFile, logMessage);
  } catch (e) {
    console.error('Failed to write to log file:', e.message);
  }
};

export const logger = {
  error: (message) => {
    console.error(`[ERROR] ${message}`);
    logToFile('error', message);
  },

  warn: (message) => {
    console.warn(`[WARN] ${message}`);
    logToFile('warn', message);
  },

  info: (message) => {
    console.log(`[INFO] ${message}`);
    logToFile('info', message);
  },

  debug: (message) => {
    console.log(`[DEBUG] ${message}`);
    logToFile('debug', message);
  },
};

export default logger;

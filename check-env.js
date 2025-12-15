import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '.env');

console.log('=== Checking .env file ===\n');
console.log(`Looking for: ${envPath}`);
console.log(`Exists: ${fs.existsSync(envPath)}`);

if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  console.log('\n.env file contents:');
  console.log('---');
  console.log(content);
  console.log('---\n');

  // Check if TWITCH_BOT_USERNAME is there
  if (content.includes('TWITCH_BOT_USERNAME')) {
    console.log('✓ TWITCH_BOT_USERNAME found in file');
  } else {
    console.log('✗ TWITCH_BOT_USERNAME NOT found in file');
  }
}

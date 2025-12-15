import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

console.log('\n=== TWITCH BOT DEBUG ===\n');

// Check environment variables
console.log('1. Checking .env file...');
console.log(`   TWITCH_CHANNEL: ${process.env.TWITCH_CHANNEL}`);
console.log(`   TWITCH_BOT_USERNAME: ${process.env.TWITCH_BOT_USERNAME}`);
console.log(`   TWITCH_OAUTH_TOKEN: ${process.env.TWITCH_OAUTH_TOKEN ? process.env.TWITCH_OAUTH_TOKEN.substring(0, 20) + '...' : 'NOT SET'}`);
console.log(`   OPENAI_API_KEY: ${process.env.OPENAI_API_KEY ? process.env.OPENAI_API_KEY.substring(0, 20) + '...' : 'NOT SET'}`);

// Check if token has oauth: prefix
console.log('\n2. Checking token format...');
const token = process.env.TWITCH_OAUTH_TOKEN;
if (token && token.startsWith('oauth:')) {
  console.log('   ✓ Token has "oauth:" prefix');
} else if (token) {
  console.log('   ✗ Token missing "oauth:" prefix - NEEDS TO BE ADDED');
  console.log(`   Current: ${token}`);
  console.log(`   Should be: oauth:${token}`);
} else {
  console.log('   ✗ Token not set in .env');
}

// Check case sensitivity
console.log('\n3. Checking case sensitivity...');
const channel = process.env.TWITCH_CHANNEL;
const username = process.env.TWITCH_BOT_USERNAME;
console.log(`   Channel: "${channel}" (should be all lowercase)`);
console.log(`   Username: "${username}" (should be all lowercase)`);

if (channel && channel === channel.toLowerCase()) {
  console.log(`   ✓ Channel is lowercase`);
} else {
  console.log(`   ✗ Channel has uppercase letters`);
}

if (username && username === username.toLowerCase()) {
  console.log(`   ✓ Username is lowercase`);
} else {
  console.log(`   ✗ Username has uppercase letters`);
}

// Validate token length
console.log('\n4. Checking token validity...');
const tokenWithoutPrefix = token?.replace('oauth:', '') || '';
if (tokenWithoutPrefix.length > 20) {
  console.log(`   ✓ Token length looks valid (${tokenWithoutPrefix.length} chars)`);
} else {
  console.log(`   ✗ Token too short (${tokenWithoutPrefix.length} chars)`);
}

console.log('\n=== REQUIREMENTS ===');
console.log('Before running npm start:');
console.log('1. streamerlistener must be a MODERATOR on tester_1011');
console.log('2. Token must start with "oauth:"');
console.log('3. Both names must be lowercase');
console.log('4. Token must be a fresh token from https://twitchtokengenerator.com/');
console.log('');

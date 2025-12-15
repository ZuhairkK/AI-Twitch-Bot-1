# AI Twitch Bot 🤖

An intelligent Twitch bot powered by OpenAI that listens to your stream and moderates chat based on what you say. The bot can understand natural language commands from the streamer and execute moderation tasks automatically.

## Features

✨ **AI-Powered Moderation**
- Intelligent message analysis using GPT-4 Turbo
- Detects spam, harassment, hate speech, scams, and adult content
- Learns context and adapts moderation style

🎤 **Voice Command Listening** (NEW!)
- Listens to your VOICE through the stream using Whisper API
- Understands natural language commands while you're talking
- Examples:
  - "timeout that spammer" → Automatically times out the user
  - "ban the person who said xyz" → Bans the specified user
  - "announce everyone follow my social media" → Sends announcement
  - "enable aggressive moderation" → Activates strict moderation

⚡ **Auto-Moderation**
- Spam detection based on message frequency
- Configurable timeout and ban thresholds
- Progressive moderation (warn → timeout → ban)
- Real-time violation tracking

📊 **Chat Monitoring**
- Listens to every message in your live stream
- Logs all actions for review
- Tracks user violations and patterns
- Provides statistics and reports

🛠️ **Customizable Settings**
- Enable/disable moderation modes
- Adjust timeout durations
- Configure AI model and analysis intensity
- Set custom moderation rules

## Prerequisites

- Node.js 16+ 
- npm or yarn
- FFmpeg (for voice listening) - https://ffmpeg.org/download.html
- Twitch account with moderator access to your channel
- OpenAI API key (for GPT-4 access)

## Installation

1. **Clone the repository:**
```bash
git clone <your-repo-url>
cd AI-Twitch-Bot
```

2. **Install dependencies:**
```bash
npm install
```

3. **Set up environment variables:**
```bash
cp .env.example .env
```

4. **Configure your .env file:**
```env
# Your Twitch channel name (the streamer's username)
TWITCH_CHANNEL=your_channel_name

# Bot account username
TWITCH_BOT_USERNAME=your_bot_username

# Get this from Twitch Developer Console
# https://twitchtokengenerator.com/
TWITCH_OAUTH_TOKEN=oauth:xxxxxxxxxxxxxxxxxxxxx

# Get from OpenAI API: https://platform.openai.com/api-keys
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxx

# Model to use (gpt-4-turbo or gpt-4)
OPENAI_MODEL=gpt-4-turbo

# Moderation settings
MODERATION_ENABLED=true
SPAM_DETECTION=true
TIMEOUT_DURATION=300
DELETE_MESSAGE=true
LOG_LEVEL=info
```

## Setup Instructions

### 1. Install FFmpeg (Required for Voice Listening)

**Windows (Chocolatey):**
```bash
choco install ffmpeg
```

**Windows (Manual):** Download from https://ffmpeg.org/download.html

**macOS:**
```bash
brew install ffmpeg
```

**Linux:**
```bash
sudo apt-get install ffmpeg
```

Verify: `ffmpeg -version`

### 2. Create a Twitch Bot Account
- Create a new Twitch account for your bot (e.g., `YourNameBot`)
- Make it a moderator on your main channel

### 2. Get Twitch OAuth Token
- Visit https://twitchtokengenerator.com/
- Select scopes: `chat:read`, `chat:edit`, `moderation:read`, `moderation:write`
- Generate token and copy to `.env`

### 3. Get OpenAI API Key
- Sign up at https://platform.openai.com
- Go to API keys section
- Create new secret key
- Add to `.env` file

### 4. Get Twitch Channel ID
- Your channel name is your Twitch username
- The bot will join `#your_channel_name`

## Usage

### Start the Bot
```bash
npm start
```

### Development Mode (with auto-reload)
```bash
npm run dev
```

### Example Streamer Commands

The bot will automatically detect and execute these natural language commands:

**Spoken Commands (while you're streaming):**
```
📢 Moderation Commands (voice)
"timeout that user who is spamming"
"ban that person" 
"kick out the trolls"
"moderate the chat more aggressively"

📣 Announcements (voice)
"announce follow my Twitter @yourname"
"tell everyone about the Discord"

🛡️ System Commands (voice)
"turn on strict moderation"
"disable moderation for now"
"reset violations for john"
```

### Chat Commands (Prefix: !)
Users can also use prefix commands:
```
!ping                 - Bot responds with "Pong!"
!stats               - Shows user's violation count
!about               - Info about the bot
!help                - Available commands
```

## How It Works

### 1. **Message Reception**
Bot continuously listens to all messages in your chat

### 2. **Streamer Detection**
When YOU (the streamer) send a message, the bot analyzes it for commands

### 3. **AI Analysis**
Uses GPT-4 to understand:
- Is this a command for the bot?
- What action should be taken?
- Who is the target user?
- What's the reason/context?

### 4. **Action Execution**
Bot executes the appropriate action:
- Timeout user
- Ban user
- Send announcement
- Adjust moderation settings

### 5. **Chat Moderation**
For regular users' messages:
- Analyzes content for violations
- Tracks violations per user
- Applies progressive moderation

### 6. **Logging**
All actions logged to `logs/` directory with timestamps

## Configuration

### Moderation Levels

**Aggressive Mode:** Stricter detection of spam and violations
```env
MODERATION_ENABLED=true
SPAM_DETECTION=true
TIMEOUT_DURATION=600  # 10 minutes
```

**Normal Mode:** Balanced moderation
```env
MODERATION_ENABLED=true
SPAM_DETECTION=true
TIMEOUT_DURATION=300  # 5 minutes
```

**Relaxed Mode:** Only catches severe violations
```env
MODERATION_ENABLED=true
SPAM_DETECTION=false
TIMEOUT_DURATION=600
```

### Advanced Settings

Edit `src/config.js` to customize:
- Moderation thresholds
- Timeout/ban durations
- Log levels
- AI model selection

## File Structure

```
bot/
├── src/
│   ├── index.js              # Main bot with voice & chat command handling
│   ├── voiceListener.js      # Voice transcription engine (Whisper API)
│   ├── moderation.js         # Moderation engine
│   ├── config.js             # Configuration management
│   ├── logger.js             # Logging system
│   └── twitchStreamHelper.js # Twitch API helper
├── logs/                     # Bot logs (auto-created)
├── config/                   # Additional configs
├── .env                  # Environment variables (create from .env.example)
├── .env.example          # Example environment file
├── package.json          # Dependencies
└── README.md            # This file
```

## Troubleshooting

### Bot not connecting
- Check `.env` file has correct channel name and OAuth token
- Verify bot account is a moderator on your channel
- Check internet connection

### Commands not working
- Ensure you're logged into Twitch as the streamer account
- Check OpenAI API key is valid
- Review logs in `logs/` directory for error messages

### Moderation too aggressive
- Adjust `SPAM_DETECTION` setting
- Reduce `TIMEOUT_DURATION`
- Lower log level to see more details

### API rate limits
- OpenAI has rate limits - consider using GPT-3.5 instead of GPT-4
- Implement cooldowns between commands

## Logs

Logs are automatically created in the `logs/` directory with format:
```
bot-YYYY-MM-DD.log
```

Example log entries:
```
[2024-12-13T10:30:45.123Z] [INFO] ✓ Bot connected to Twitch channel: yourname
[2024-12-13T10:31:20.456Z] [INFO] 📢 Streamer said: timeout that spammer
[2024-12-13T10:31:21.789Z] [INFO] 🎯 Executing streamer command: timeout
[2024-12-13T10:31:22.012Z] [INFO] Streamer timed out spamuser
```

## Performance Tips

1. **Use GPT-3.5 Turbo for faster responses:**
   ```env
   OPENAI_MODEL=gpt-3.5-turbo
   ```

2. **Implement message caching** for repeated patterns

3. **Add cooldowns** to prevent spam from analysis

4. **Use basic bad words filter** as first pass before AI

## Safety & Ethics

- Bot respects Twitch ToS
- Does not post inappropriate content
- Logs all moderation actions for transparency
- Can be disabled with streamer commands
- Always ask for channel moderator permission

## Support

For issues or questions:
1. Check logs in `logs/` directory
2. Verify `.env` configuration
3. Test with simple commands first
4. Review OpenAI API status
5. See [VOICE_SETUP.md](VOICE_SETUP.md) for voice listening issues

## License

MIT License - See LICENSE file for details

## Contributing

Contributions welcome! Feel free to:
- Add new moderation features
- Improve AI analysis
- Add more command types
- Enhance documentation
- Improve voice detection accuracy

---

**Made with ❤️ for streamers everywhere**

For detailed voice listening setup, see [VOICE_SETUP.md](VOICE_SETUP.md)
#   A I - T w i t c h - B o t - 1  
 
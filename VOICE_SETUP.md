# Voice Listening Setup Guide

This guide will help you set up the AI Twitch Bot with voice listening capabilities using OpenAI's Whisper API.

## How It Works

1. **Stream Audio Capture** - FFmpeg captures the live stream audio
2. **Audio Segmentation** - Audio is split into 10-second chunks
3. **Transcription** - Whisper API transcribes each audio segment
4. **Command Parsing** - GPT-4 analyzes the transcribed text for commands
5. **Execution** - Bot executes the detected commands

## Prerequisites

### Required Software

1. **FFmpeg** - For capturing stream audio
   - Download: https://ffmpeg.org/download.html
   - Windows: Use https://ffmpeg.org/download.html or install via chocolatey
   - Linux: `sudo apt-get install ffmpeg`
   - macOS: `brew install ffmpeg`

2. **Node.js 16+**
   - Already needed for the bot

### Required API Keys

1. **Twitch OAuth Token** - Already configured in `.env`
2. **OpenAI API Key** - Already configured in `.env`
3. Optional: **Twitch API Credentials** - For checking if stream is live

## Installation

### 1. Install FFmpeg

**Windows (Chocolatey):**
```bash
choco install ffmpeg
```

**Windows (Manual):**
- Download from https://ffmpeg.org/download.html
- Extract to a folder
- Add to PATH environment variable

**Linux (Ubuntu/Debian):**
```bash
sudo apt-get update
sudo apt-get install ffmpeg
```

**macOS (Homebrew):**
```bash
brew install ffmpeg
```

**Verify Installation:**
```bash
ffmpeg -version
```

### 2. Update Dependencies

```bash
npm install
```

This will install:
- `fluent-ffmpeg` - Node.js wrapper for FFmpeg
- `openai` - OpenAI Whisper API client

### 3. Configure Environment

Your `.env` file should already have these settings for voice listening:

```env
# Stream Voice Listening (automatic)
# No additional configuration needed - uses existing OPENAI_API_KEY
```

## How to Use

### Start the Bot

```bash
npm start
```

The bot will:
1. Connect to your Twitch chat
2. Start listening to your stream voice
3. Transcribe what you say
4. Execute commands based on your speech

### Voice Commands Examples

Say these naturally while streaming:

**Moderation:**
- "timeout that guy"
- "ban the spammer"
- "moderate the chat more aggressively"
- "enable strict moderation"

**Announcements:**
- "announce everyone follow my Twitter"
- "tell them about my Discord"

**Settings:**
- "disable moderation"
- "enable moderation"
- "clear violations for john"

## How Commands Are Detected

The bot uses AI to understand your natural speech:

1. **Audio Segment** - Every 10 seconds of stream audio is captured
2. **Transcription** - Whisper converts speech to text
3. **AI Analysis** - GPT-4 determines if it's a command and what to do
4. **Execution** - Bot takes action if it's a valid command

### Understanding Example:
- You say: "Hey chat, timeout that guy who won't stop spamming"
- Whisper transcribes: "hey chat timeout that guy who won't stop spamming"
- GPT-4 extracts: `{"action": "timeout", "target": "spammer", ...}`
- Bot executes: Times out the recent spammer

## Troubleshooting

### FFmpeg Not Found

**Error:** `"FFmpeg command not found"`

**Solution:**
1. Install FFmpeg (see installation section)
2. Verify it's in your PATH: `ffmpeg -version`
3. Restart your terminal/IDE

### Audio Not Being Captured

**Possible causes:**
- Stream URL incorrect
- FFmpeg not installed
- Audio format incompatible

**Solutions:**
1. Check logs: `tail -f logs/bot-*.log`
2. Verify FFmpeg installation
3. Ensure stream is live

### Commands Not Being Recognized

**Possible causes:**
- Speech too quiet or unclear
- Transcription incomplete
- Command not in recognized list

**Solutions:**
1. Speak clearly and at normal volume
2. Use natural language
3. Check logs for transcription output
4. Wait for audio segment to complete (up to 10 seconds)

### API Rate Limits

**Error:** `"Rate limit exceeded"`

**Solutions:**
1. Use a cheaper model: `OPENAI_MODEL=gpt-3.5-turbo`
2. Reduce segment duration in `src/voiceListener.js`
3. Implement cooldown between commands
4. Upgrade OpenAI account

## Performance Tips

### Reduce Processing Cost

```env
# Use cheaper model
OPENAI_MODEL=gpt-3.5-turbo

# Reduce transcription frequency
# Edit src/voiceListener.js, line ~40:
this.segmentDuration = 15; // Instead of 10 seconds
```

### Improve Accuracy

```env
# Use better model
OPENAI_MODEL=gpt-4

# Slower but more accurate
# Edit src/voiceListener.js, line ~120:
temperature: 0.1, // Instead of 0.2
```

## Advanced Configuration

### Custom Stream URL

Edit `src/index.js` in the `startVoiceListener()` method:

```javascript
// Replace this:
const streamUrl = `rtmp://live.twitch.tv/app/${config.twitch.channel}`;

// With your custom URL:
const streamUrl = 'your-custom-stream-url';
```

### Audio Segment Duration

Edit `src/voiceListener.js`:

```javascript
this.segmentDuration = 10; // Change to desired duration in seconds
```

Lower = faster response but lower accuracy
Higher = slower response but better accuracy

### Audio Quality

Edit `src/voiceListener.js` in `captureStreamAudio()`:

```javascript
'-ar', '16000', // Sample rate (16000 = good balance)
'-ac', '1',     // 1 = mono, 2 = stereo
```

## Privacy & Logging

All voice commands are logged to `logs/bot-*.log`:

```
[2024-12-13T10:30:45.123Z] [INFO] 🎤 Streamer voice detected: "timeout john"
[2024-12-13T10:30:46.456Z] [INFO] 🎯 Executing voice command: timeout
```

To disable logging:
Edit `.env`:
```env
LOG_LEVEL=warn  # Only show warnings and errors
```

## Testing Voice Commands

### Manual Test (Without Live Stream)

1. Create a test audio file
2. Modify `startVoiceListener()` to use test file
3. Bot will transcribe and process it

Example:
```javascript
// In src/index.js, startVoiceListener():
const streamUrl = 'file:///path/to/test-audio.wav';
```

### Dry Run Mode

To test without actual moderation:
1. Set `MODERATION_ENABLED=false` in `.env`
2. Speak commands - bot will log them but not execute
3. Check logs to see what was detected

## Cost Estimation

**Per 10-second audio segment:**
- Whisper transcription: ~$0.0001
- GPT-4 command parsing: ~$0.005
- **Total per segment: ~$0.0051**

**Per hour of streaming:**
- 360 segments/hour × $0.0051 = **~$1.84/hour**

**Ways to reduce cost:**
- Use GPT-3.5 Turbo: ~$0.30/hour
- Increase segment duration to 20 seconds: ~$0.50/hour
- Use Whisper-only (no command parsing): ~$0.36/hour

## Support & Issues

Check these in order:

1. **Logs** - `logs/bot-*.log` for detailed error messages
2. **FFmpeg** - Is it installed? `ffmpeg -version`
3. **API Keys** - Are they valid in `.env`?
4. **Network** - Can you access Twitch/OpenAI?

## API Reference

### Voice Listener Methods

```javascript
// Start listening
await bot.voiceListener.startListening(streamUrl);

// Stop listening
bot.voiceListener.stopListening();

// Register transcription handler
bot.voiceListener.onTranscription(async (transcript) => {
  console.log('Transcribed:', transcript);
});

// Get last transcription
console.log(bot.voiceListener.lastTranscription);
```

## Next Steps

1. Install FFmpeg
2. Update `.env` with API keys
3. Run `npm install`
4. Start bot: `npm start`
5. Go live and speak commands!

---

**Happy streaming! 🎮🎤**

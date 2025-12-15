import tmi from 'tmi.js';
import OpenAI from 'openai';
import { config } from './config.js';
import { logger } from './logger.js';
import ModerationEngine from './moderation.js';
import VoiceListener from './voiceListener.js';

const openai = new OpenAI({
  apiKey: config.openai.apiKey,
});

class TwitchBot {
  constructor() {
    this.client = null;
    this.moderation = new ModerationEngine();
    this.voiceListener = new VoiceListener();
    this.isConnected = false;
    this.commandPrefix = '!';
    this.userActivity = new Map(); // Track user activity for spam detection
    this.streamerUsername = config.twitch.channel.toLowerCase();
    this.streamerCommands = new Map(); // Track pending streamer commands
  }

  /**
   * Initialize the bot
   */
  async initialize() {
    try {
      // Validate configuration
      if (!config.twitch.channel || !config.twitch.username || !config.twitch.oauth) {
        logger.error('Missing required Twitch configuration. Please check your .env file.');
        throw new Error('Invalid configuration');
      }

      // Create TMI client
      this.client = new tmi.Client({
        options: { debug: false },
        connection: {
          reconnect: true,
          secure: true,
        },
        identity: {
          username: config.twitch.username,
          password: config.twitch.oauth,
        },
        channels: [config.twitch.channel],
      });

      // Set up event handlers
      this.setupEventHandlers();

      // Connect to Twitch
      await this.client.connect();
      this.isConnected = true;
      logger.info(`✓ Bot connected to Twitch channel: ${config.twitch.channel}`);

      // Start voice listener
      await this.startVoiceListener();
    } catch (error) {
      logger.error(`Failed to initialize bot: ${error.message}`);
      throw error;
    }
  }

  /**
   * Start the voice listener for the stream
   * @private
   */
  async startVoiceListener() {
    try {
      // Voice listening disabled for now - requires proper stream URL
      logger.info('ℹ️  Voice listener disabled (requires ffmpeg and proper stream URL)');
      logger.info('Bot will continue with chat moderation only');
      return;
      
      // TODO: Enable when we have proper stream URL from Twitch API
      // logger.info('Starting voice listener...');
      // this.voiceListener.onTranscription(async (transcript) => {
      //   await this.handleStreamerVoiceCommand(transcript);
      // });
      // const streamUrl = `rtmp://live.twitch.tv/app/${config.twitch.channel}`;
      // await this.voiceListener.startListening(streamUrl);
      // logger.info('✓ Voice listener started');
    } catch (error) {
      logger.warn(`Voice listener failed to start: ${error.message}`);
    }
  }

  /**
   * Set up event handlers
   * @private
   */
  setupEventHandlers() {
    // Connection event
    this.client.on('connected', (address, port) => {
      logger.info(`Connected to ${address}:${port}`);
    });

    // Chat message event
    this.client.on('message', (channel, userstate, message, self) => {
      // Ignore messages from the bot itself
      if (self) return;

      this.handleMessage(channel, userstate, message);
    });

    // Error event
    this.client.on('messageSent', (message) => {
      logger.debug(`Message sent: ${message}`);
    });

    // Disconnection event
    this.client.on('disconnected', (reason) => {
      this.isConnected = false;
      logger.warn(`Disconnected from Twitch: ${reason}`);
    });
  }

  /**
   * Handle incoming messages
   * @private
   */
  async handleMessage(channel, userstate, message) {
    const username = userstate.username;
    const displayName = userstate['display-name'] || username;

    logger.debug(`[${displayName}] ${message}`);

    // Check if the message is from the streamer
    if (username === this.streamerUsername) {
      await this.handleStreamerCommand(channel, message);
    }

    // Check for commands
    if (message.startsWith(this.commandPrefix)) {
      this.handleCommand(channel, username, message);
      return;
    }

    // Perform moderation if enabled
    if (config.moderation.enabled) {
      await this.performModeration(channel, username, displayName, message);
    }
  }

  /**
   * Handle commands spoken by the streamer (voice)
   * @private
   */
  async handleStreamerVoiceCommand(voiceTranscript) {
    try {
      logger.info(`🎤 Streamer voice detected: "${voiceTranscript}"`);

      // Use AI to understand what the streamer is asking for
      const command = await this.parseStreamerCommand(voiceTranscript);

      if (!command || !command.action) {
        return; // Not a command for the bot
      }

      const channel = `#${this.streamerUsername}`;
      logger.info(`🎯 Executing voice command: ${command.action}`);

      switch (command.action) {
        case 'moderate':
          await this.handleStreamerModerateCommand(channel, command);
          break;

        case 'timeout':
          await this.handleStreamerTimeoutCommand(channel, command);
          break;

        case 'ban':
          await this.handleStreamerBanCommand(channel, command);
          break;

        case 'announce':
          await this.handleStreamerAnnounceCommand(channel, command);
          break;

        case 'clear_violations':
          await this.handleStreamerClearViolationsCommand(channel, command);
          break;

        case 'enable_moderation':
          await this.handleStreamerToggleModeration(channel, true);
          break;

        case 'disable_moderation':
          await this.handleStreamerToggleModeration(channel, false);
          break;

        default:
          logger.debug(`Unknown streamer action: ${command.action}`);
      }
    } catch (error) {
      logger.error(`Error handling voice command: ${error.message}`);
    }
  }

  /**
   * Handle commands spoken by the streamer (chat)
   * @private
   */
  async handleStreamerCommand(channel, message) {
    try {
      logger.info(`📢 Streamer said in chat: ${message}`);

      // Use AI to understand what the streamer is asking for
      const command = await this.parseStreamerCommand(message);

      if (!command || !command.action) {
        return; // Not a command for the bot
      }

      logger.info(`🎯 Executing streamer command: ${command.action}`);

      switch (command.action) {
        case 'moderate':
          await this.handleStreamerModerateCommand(channel, command);
          break;

        case 'timeout':
          await this.handleStreamerTimeoutCommand(channel, command);
          break;

        case 'ban':
          await this.handleStreamerBanCommand(channel, command);
          break;

        case 'announce':
          await this.handleStreamerAnnounceCommand(channel, command);
          break;

        case 'clear_violations':
          await this.handleStreamerClearViolationsCommand(channel, command);
          break;

        case 'enable_moderation':
          await this.handleStreamerToggleModeration(channel, true);
          break;

        case 'disable_moderation':
          await this.handleStreamerToggleModeration(channel, false);
          break;

        default:
          logger.debug(`Unknown streamer action: ${command.action}`);
      }
    } catch (error) {
      logger.error(`Error handling streamer command: ${error.message}`);
    }
  }

  /**
   * Handle bot commands
   * @private
   */
  handleCommand(channel, username, message) {
    const parts = message.slice(1).split(' ');
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    switch (command) {
      case 'ping':
        this.sendMessage(channel, 'Pong! 🎮');
        break;

      case 'stats':
        const violations = this.moderation.getViolationCount(username);
        this.sendMessage(channel, `@${username} You have ${violations} chat violation(s).`);
        break;

      case 'about':
        this.sendMessage(
          channel,
          'I am an AI-powered Twitch bot that helps moderate chat and enhance your stream experience! 🤖'
        );
        break;

      case 'help':
        this.sendMessage(
          channel,
          'Available commands: !ping, !stats, !about, !help. Moderators can use additional commands.'
        );
        break;

      default:
        logger.debug(`Unknown command: ${command}`);
    }
  }

  /**
   * Perform AI-based moderation
   * @private
   */
  async performModeration(channel, username, displayName, message) {
    try {
      // Spam detection
      if (config.moderation.spamDetection) {
        if (this.isSpam(username, message)) {
          logger.warn(`Spam detected from ${username}`);
          await this.moderateUser(channel, username, 'Spam detected', 'low');
          return;
        }
      }

      // AI moderation
      const analysis = await this.moderation.analyzeMessage(message, username);

      if (analysis.shouldModerate) {
        await this.moderateUser(channel, username, analysis.reason, analysis.severity);
      }
    } catch (error) {
      logger.error(`Moderation error for ${username}: ${error.message}`);
    }
  }

  /**
   * Simple spam detection based on message frequency
   * @private
   */
  isSpam(username, message) {
    const now = Date.now();
    const userActivity = this.userActivity.get(username) || [];

    // Keep only recent activity (last 10 seconds)
    const recentActivity = userActivity.filter((timestamp) => now - timestamp < 10000);

    // If user sent more than 3 messages in 10 seconds, it's spam
    if (recentActivity.length > 3) {
      return true;
    }

    recentActivity.push(now);
    this.userActivity.set(username, recentActivity);
    return false;
  }

  /**
   * Apply moderation action
   * @private
   */
  async moderateUser(channel, username, reason, severity) {
    const action = this.moderation.getModerationAction(username, reason);

    logger.info(`Moderating ${username} (${severity}): ${reason} - Action: ${action.action}`);

    const message = `@${username} ${reason}`;

    switch (action.action) {
      case 'warn':
        this.sendMessage(channel, message);
        break;

      case 'timeout':
        await this.timeout(channel, username, action.duration);
        this.sendMessage(
          channel,
          `@${username} has been timed out for ${action.duration}s. Reason: ${reason}`
        );
        break;

      case 'ban':
        await this.ban(channel, username);
        this.sendMessage(channel, `@${username} has been banned. Reason: ${reason}`);
        break;

      default:
        break;
    }
  }

  /**
   * Send a message to the channel
   */
  async sendMessage(channel, message) {
    try {
      await this.client.say(channel, message);
      logger.debug(`Sent message: ${message}`);
    } catch (error) {
      logger.error(`Failed to send message: ${error.message}`);
    }
  }

  /**
   * Timeout a user
   */
  async timeout(channel, username, duration) {
    try {
      await this.client.timeout(channel, username, duration, `Moderation by AI Bot`);
    } catch (error) {
      logger.error(`Failed to timeout ${username}: ${error.message}`);
    }
  }

  /**
   * Ban a user
   */
  async ban(channel, username) {
    try {
      await this.client.ban(channel, username, `Moderation by AI Bot`);
    } catch (error) {
      logger.error(`Failed to ban ${username}: ${error.message}`);
    }
  }

  /**
   * Disconnect the bot
   */
  async disconnect() {
    try {
      if (this.client && this.isConnected) {
        await this.client.disconnect();
        logger.info('Bot disconnected');
      }

      // Stop voice listener
      if (this.voiceListener && this.voiceListener.isListening) {
        this.voiceListener.stopListening();
      }
    } catch (error) {
      logger.error(`Failed to disconnect: ${error.message}`);
    }
  }

  /**
   * Get bot status
   */
  getStatus() {
    return {
      connected: this.isConnected,
      channel: config.twitch.channel,
      username: config.twitch.username,
      moderationEnabled: config.moderation.enabled,
    };
  }
}

// Main execution
async function main() {
  const bot = new TwitchBot();

  try {
    await bot.initialize();
    logger.info('🤖 AI Twitch Bot is running!');
    logger.info(`Status: ${JSON.stringify(bot.getStatus())}`);

    // Graceful shutdown handling
    process.on('SIGINT', async () => {
      logger.info('Shutting down bot...');
      await bot.disconnect();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      logger.info('Shutting down bot...');
      await bot.disconnect();
      process.exit(0);
    });
  } catch (error) {
    logger.error(`Bot initialization failed: ${error.message}`);
    process.exit(1);
  }
}

main();

export { TwitchBot };

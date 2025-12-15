import OpenAI from 'openai';
import { config } from './config.js';
import { logger } from './logger.js';

const openai = new OpenAI({
  apiKey: config.openai.apiKey,
});

// List of basic toxic keywords to catch (can be supplemented with AI)
const basicBadWords = [
  'spam',
  'scam',
  'hack',
  'bot',
  'click here',
  'follow me',
];

export class ModerationEngine {
  constructor() {
    this.violationCounts = new Map();
    this.userWarnings = new Map();
  }

  /**
   * Check if a message should be moderated using AI
   * @param {string} message - The message to check
   * @param {string} username - The username who sent the message
   * @returns {Promise<{shouldModerate: boolean, reason: string, severity: string}>}
   */
  async analyzeMessage(message, username) {
    try {
      // Quick check for basic bad words first
      const basicViolation = this.checkBasicBadWords(message);
      if (basicViolation) {
        return {
          shouldModerate: true,
          reason: basicViolation,
          severity: 'medium',
        };
      }

      // Use AI for more sophisticated analysis
      const aiAnalysis = await this.analyzeWithAI(message);
      return aiAnalysis;
    } catch (error) {
      logger.error(`Error analyzing message: ${error.message}`);
      return {
        shouldModerate: false,
        reason: 'Analysis error',
        severity: 'none',
      };
    }
  }

  /**
   * Basic keyword filtering
   * @private
   */
  checkBasicBadWords(message) {
    const lowerMessage = message.toLowerCase();
    for (const word of basicBadWords) {
      if (lowerMessage.includes(word)) {
        return `Contains potentially problematic content: "${word}"`;
      }
    }
    return null;
  }

  /**
   * Use OpenAI to analyze message content
   * @private
   */
  async analyzeWithAI(message) {
    try {
      const response = await openai.chat.completions.create({
        model: config.openai.model,
        messages: [
          {
            role: 'system',
            content: `You are a Twitch chat moderator AI. Analyze the following message for violations including:
1. Spam (repeated messages, self-promotion)
2. Harassment or hateful content
3. Adult content
4. Scams or phishing attempts
5. Excessive caps/emotes

Respond with a JSON object: {"violates": boolean, "reason": string, "severity": "low"|"medium"|"high"}`,
          },
          {
            role: 'user',
            content: `Analyze this message: "${message}"`,
          },
        ],
        temperature: 0.3,
      });

      const content = response.choices[0].message.content;
      const parsed = JSON.parse(content);

      return {
        shouldModerate: parsed.violates,
        reason: parsed.reason,
        severity: parsed.severity,
      };
    } catch (error) {
      logger.warn(`AI analysis failed: ${error.message}`);
      return {
        shouldModerate: false,
        reason: 'AI analysis unavailable',
        severity: 'none',
      };
    }
  }

  /**
   * Track violations for a user
   * @param {string} username
   * @param {string} reason
   */
  recordViolation(username, reason) {
    const count = (this.violationCounts.get(username) || 0) + 1;
    this.violationCounts.set(username, count);
    logger.info(`${username} violation #${count}: ${reason}`);
    return count;
  }

  /**
   * Get violation count for a user
   * @param {string} username
   */
  getViolationCount(username) {
    return this.violationCounts.get(username) || 0;
  }

  /**
   * Reset violations for a user
   * @param {string} username
   */
  resetViolations(username) {
    this.violationCounts.delete(username);
  }

  /**
   * Generate a moderation action based on violations
   * @param {string} username
   * @param {string} reason
   * @returns {{action: string, duration: number}}
   */
  getModerationAction(username, reason) {
    const count = this.recordViolation(username, reason);

    if (count === 1) {
      return { action: 'warn', duration: 0 };
    } else if (count === 2) {
      return { action: 'timeout', duration: 300 }; // 5 minutes
    } else if (count >= 3) {
      return { action: 'ban', duration: 0 };
    }

    return { action: 'none', duration: 0 };
  }
}

export default ModerationEngine;

import axios from 'axios';
import { logger } from './logger.js';

/**
 * Helper to get Twitch stream information
 */
export class TwitchStreamHelper {
  constructor(clientId, accessToken) {
    this.clientId = clientId;
    this.accessToken = accessToken;
    this.baseUrl = 'https://api.twitch.tv/helix';
  }

  /**
   * Get stream information for a channel
   */
  async getStreamInfo(channelName) {
    try {
      const response = await axios.get(`${this.baseUrl}/streams`, {
        headers: {
          'Client-ID': this.clientId,
          'Authorization': `Bearer ${this.accessToken}`,
        },
        params: {
          user_login: channelName.toLowerCase(),
        },
      });

      if (response.data.data.length === 0) {
        logger.warn(`Stream not live for ${channelName}`);
        return null;
      }

      return response.data.data[0];
    } catch (error) {
      logger.error(`Failed to get stream info: ${error.message}`);
      return null;
    }
  }

  /**
   * Check if stream is online
   */
  async isStreamLive(channelName) {
    const info = await this.getStreamInfo(channelName);
    return info !== null;
  }

  /**
   * Get user information
   */
  async getUserInfo(username) {
    try {
      const response = await axios.get(`${this.baseUrl}/users`, {
        headers: {
          'Client-ID': this.clientId,
          'Authorization': `Bearer ${this.accessToken}`,
        },
        params: {
          login: username.toLowerCase(),
        },
      });

      if (response.data.data.length === 0) {
        return null;
      }

      return response.data.data[0];
    } catch (error) {
      logger.error(`Failed to get user info: ${error.message}`);
      return null;
    }
  }
}

export default TwitchStreamHelper;

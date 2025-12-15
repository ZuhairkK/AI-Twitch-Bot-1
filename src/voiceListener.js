import { spawn } from 'child_process';
import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import { logger } from './logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const openai = new OpenAI({
  apiKey: config.openai.apiKey,
});

export class VoiceListener {
  constructor() {
    this.isListening = false;
    this.currentProcess = null;
    this.streamUrl = null;
    this.audioBuffer = [];
    this.segmentDuration = 10; // seconds
    this.lastTranscription = '';
    this.transcriptionCallbacks = [];
  }

  /**
   * Start listening to Twitch stream audio
   */
  async startListening(streamUrl) {
    if (this.isListening) {
      logger.warn('Voice listener already running');
      return;
    }

    try {
      this.streamUrl = streamUrl;
      this.isListening = true;
      logger.info(`🎤 Starting voice listener on stream...`);

      // Start capturing audio from the stream
      await this.captureStreamAudio();
    } catch (error) {
      logger.error(`Failed to start voice listener: ${error.message}`);
      this.isListening = false;
      throw error;
    }
  }

  /**
   * Stop listening to stream
   */
  stopListening() {
    if (this.currentProcess) {
      this.currentProcess.kill();
      this.currentProcess = null;
    }
    this.isListening = false;
    logger.info('🎤 Voice listener stopped');
  }

  /**
   * Register callback for transcriptions
   */
  onTranscription(callback) {
    this.transcriptionCallbacks.push(callback);
  }

  /**
   * Capture audio from Twitch stream using ffmpeg
   * @private
   */
  async captureStreamAudio() {
    return new Promise((resolve, reject) => {
      // FFmpeg command to capture audio from RTMP stream
      const ffmpegArgs = [
        '-i', this.streamUrl,
        '-vn', // No video
        '-acodec', 'pcm_s16le', // PCM audio codec
        '-ar', '16000', // 16kHz sample rate (Whisper API standard)
        '-ac', '1', // Mono audio
        '-f', 's16le', // Raw audio format
        'pipe:1' // Output to stdout
      ];

      logger.debug(`Starting ffmpeg with args: ${ffmpegArgs.join(' ')}`);

      this.currentProcess = spawn('ffmpeg', ffmpegArgs, {
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      // Handle errors
      this.currentProcess.stderr.on('data', (data) => {
        const message = data.toString();
        if (message.includes('error') || message.includes('Error')) {
          logger.warn(`FFmpeg: ${message}`);
        }
      });

      // Process audio data
      let chunkBuffer = Buffer.alloc(0);
      const sampleRate = 16000;
      const bytesPerSegment = sampleRate * 2 * this.segmentDuration; // 16-bit = 2 bytes

      this.currentProcess.stdout.on('data', async (chunk) => {
        chunkBuffer = Buffer.concat([chunkBuffer, chunk]);

        // Process complete segments
        while (chunkBuffer.length >= bytesPerSegment) {
          const segment = chunkBuffer.slice(0, bytesPerSegment);
          chunkBuffer = chunkBuffer.slice(bytesPerSegment);

          // Transcribe segment
          await this.transcribeAudioSegment(segment);
        }
      });

      this.currentProcess.on('close', (code) => {
        if (code !== 0 && code !== null) {
          logger.warn(`FFmpeg process exited with code ${code}`);
        }
        if (this.isListening) {
          // Reconnect after a delay
          setTimeout(() => {
            if (this.isListening) {
              this.captureStreamAudio().catch(reject);
            }
          }, 5000);
        }
      });

      this.currentProcess.on('error', (error) => {
        logger.error(`FFmpeg error: ${error.message}`);
        reject(error);
      });
    });
  }

  /**
   * Transcribe an audio segment using Whisper API
   * @private
   */
  async transcribeAudioSegment(audioBuffer) {
    try {
      // Create temporary audio file
      const tempFile = path.join(__dirname, '../logs', `audio_${Date.now()}.wav`);

      // Write WAV header for the raw audio
      const wavBuffer = this.createWavBuffer(audioBuffer);
      fs.writeFileSync(tempFile, wavBuffer);

      // Send to Whisper API
      const transcript = await this.transcribeWithWhisper(tempFile);

      // Clean up temp file
      fs.unlink(tempFile, (err) => {
        if (err) logger.debug(`Could not delete temp file: ${err.message}`);
      });

      if (transcript && transcript.trim()) {
        logger.debug(`🎤 Transcribed: "${transcript}"`);
        this.lastTranscription = transcript;

        // Call all registered callbacks
        for (const callback of this.transcriptionCallbacks) {
          try {
            await callback(transcript);
          } catch (error) {
            logger.error(`Error in transcription callback: ${error.message}`);
          }
        }
      }
    } catch (error) {
      logger.debug(`Transcription error: ${error.message}`);
    }
  }

  /**
   * Create WAV file buffer from raw audio
   * @private
   */
  createWavBuffer(audioData) {
    const sampleRate = 16000;
    const channels = 1;
    const bitsPerSample = 16;

    const subChunk2Size = audioData.length;
    const subChunk1Size = 16;
    const chunkSize = 36 + subChunk2Size;

    const buffer = Buffer.alloc(44 + audioData.length);
    let offset = 0;

    // RIFF header
    buffer.write('RIFF', offset);
    offset += 4;
    buffer.writeUInt32LE(chunkSize, offset);
    offset += 4;
    buffer.write('WAVE', offset);
    offset += 4;

    // fmt sub-chunk
    buffer.write('fmt ', offset);
    offset += 4;
    buffer.writeUInt32LE(subChunk1Size, offset);
    offset += 4;
    buffer.writeUInt16LE(1, offset); // PCM
    offset += 2;
    buffer.writeUInt16LE(channels, offset);
    offset += 2;
    buffer.writeUInt32LE(sampleRate, offset);
    offset += 4;
    buffer.writeUInt32LE(sampleRate * channels * (bitsPerSample / 8), offset);
    offset += 4;
    buffer.writeUInt16LE(channels * (bitsPerSample / 8), offset);
    offset += 2;
    buffer.writeUInt16LE(bitsPerSample, offset);
    offset += 2;

    // data sub-chunk
    buffer.write('data', offset);
    offset += 4;
    buffer.writeUInt32LE(subChunk2Size, offset);
    offset += 4;
    audioData.copy(buffer, offset);

    return buffer;
  }

  /**
   * Send audio to Whisper API for transcription
   * @private
   */
  async transcribeWithWhisper(audioFilePath) {
    try {
      const audioStream = fs.createReadStream(audioFilePath);

      const response = await openai.audio.transcriptions.create({
        file: audioStream,
        model: 'whisper-1',
        language: 'en',
        temperature: 0.2,
      });

      return response.text;
    } catch (error) {
      logger.warn(`Whisper API error: ${error.message}`);
      return '';
    }
  }

  /**
   * Get stream URL from Twitch (requires access token)
   * @private
   */
  async getStreamUrl(channelName, accessToken) {
    try {
      // This would need Twitch API integration to get the actual RTMP URL
      // For now, return a placeholder
      const url = `rtmp://live-fra.twitch.tv/live/${channelName}`;
      logger.debug(`Stream URL: ${url}`);
      return url;
    } catch (error) {
      logger.error(`Failed to get stream URL: ${error.message}`);
      throw error;
    }
  }
}

export default VoiceListener;

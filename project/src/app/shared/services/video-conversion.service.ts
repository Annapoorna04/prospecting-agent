import { Injectable } from '@angular/core';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

@Injectable({
  providedIn: 'root'
})
export class VideoConversionService {
  private ffmpeg: FFmpeg | null = null;
  private isLoaded = false;

  constructor() {}

  /**
   * Initialize FFmpeg instance
   */
  async initializeFFmpeg(): Promise<void> {
    if (this.isLoaded) {
      return;
    }

    try {
      this.ffmpeg = new FFmpeg();
      
      // Load FFmpeg core files
      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
      await this.ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      });

      this.isLoaded = true;
    } catch (error) {
      throw new Error(`Failed to initialize FFmpeg: ${error}`);
    }
  }

  /**
   * Convert WebM video blob to MP4 format with optimized settings
   * @param webmBlob - The WebM video blob to convert
   * @returns Promise<Blob> - The converted MP4 blob
   */
  async convertWebMToMP4(webmBlob: Blob): Promise<Blob> {
    if (!this.ffmpeg || !this.isLoaded) {
      await this.initializeFFmpeg();
    }

    if (!this.ffmpeg) {
      throw new Error('FFmpeg not initialized');
    }

    try {
      const inputFileName = 'input.webm';
      const outputFileName = 'output.mp4';

      // Write the WebM blob to FFmpeg's virtual file system
      await this.ffmpeg.writeFile(inputFileName, await fetchFile(webmBlob));

      // Execute FFmpeg command to convert WebM to MP4 with optimized settings
      await this.ffmpeg.exec([
        '-i', inputFileName,
        '-c:v', 'libx264',           // Use H.264 codec for video
        '-c:a', 'aac',               // Use AAC codec for audio
        '-preset', 'ultrafast',      // Use ultrafast preset for speed
        '-crf', '28',                // Higher CRF for smaller file size
        '-movflags', '+faststart',   // Optimize for web streaming
        '-maxrate', '2M',            // Limit bitrate to 2Mbps
        '-bufsize', '4M',            // Buffer size
        '-y',                        // Overwrite output file
        outputFileName
      ]);

      // Read the converted MP4 file
      const mp4Data = await this.ffmpeg.readFile(outputFileName);
      
      // Clean up files
      await this.ffmpeg.deleteFile(inputFileName);
      await this.ffmpeg.deleteFile(outputFileName);

      // Convert Uint8Array to Blob
      const mp4Blob = new Blob([mp4Data], { type: 'video/mp4' });
      
      return mp4Blob;
    } catch (error) {
      throw new Error(`Failed to convert WebM to MP4: ${error}`);
    }
  }

  /**
   * Convert multiple WebM chunks to a single MP4 blob
   * @param webmChunks - Array of WebM blob chunks
   * @returns Promise<Blob> - The converted MP4 blob
   */
  async convertWebMChunksToMP4(webmChunks: Blob[]): Promise<Blob> {
    if (!webmChunks || webmChunks.length === 0) {
      throw new Error('No WebM chunks provided');
    }

    if (!this.ffmpeg || !this.isLoaded) {
      await this.initializeFFmpeg();
    }

    if (!this.ffmpeg) {
      throw new Error('FFmpeg not initialized');
    }

    try {
      // Combine all chunks into a single blob
      const combinedWebM = new Blob(webmChunks, { type: 'video/webm' });
      
      return await this.convertWebMToMP4(combinedWebM);
    } catch (error) {
      throw new Error(`Failed to convert WebM chunks to MP4: ${error}`);
    }
  }

  /**
   * Pre-initialize FFmpeg for better performance during recording
   * Call this method early in the application lifecycle
   */
  async preInitializeFFmpeg(): Promise<void> {
    try {
      await this.initializeFFmpeg();
    } catch (error) {
      // Log error but don't throw - conversion will be attempted later
      console.warn('Failed to pre-initialize FFmpeg:', error);
    }
  }

  /**
   * Check if FFmpeg is ready for conversion
   */
  isReadyForConversion(): boolean {
    return this.isLoaded && this.ffmpeg !== null;
  }

  /**
   * Get FFmpeg instance (for advanced usage)
   */
  getFFmpegInstance(): FFmpeg | null {
    return this.ffmpeg;
  }

  /**
   * Clean up FFmpeg resources
   */
  async cleanup(): Promise<void> {
    if (this.ffmpeg) {
      try {
        await this.ffmpeg.terminate();
      } catch (error) {
        // Ignore cleanup errors
      }
      this.ffmpeg = null;
      this.isLoaded = false;
    }
  }
}

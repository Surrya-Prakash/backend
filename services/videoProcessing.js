import Video from '../models/Video.js';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from 'ffmpeg-static';
import ffprobePath from 'ffprobe-static';
import { analyzeSensitivity } from './sensitivityAnalysis.js';
import { emitToUser } from './socketService.js';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

ffmpeg.setFfmpegPath(ffmpegPath);
ffmpeg.setFfprobePath(ffprobePath.path);

export const processVideo = async (videoId) => {
  let video;

  try {
    console.log(`🎬 Starting video processing: ${videoId}`);

    video = await Video.findById(videoId);

    if (!video) {
      console.error(`❌ Video not found: ${videoId}`);
      return;
    }

    // Update status to processing
    video.status = 'processing';
    video.processingProgress = 0;
    await video.save();

    emitToUser(video.uploadedBy.toString(), 'processingStarted', {
      videoId: video._id,
      title: video.title,
    });

    // Step 1: Extract metadata
    console.log(`📊 Extracting metadata for: ${video.title}`);
    video.processingProgress = 10;
    await video.save();

    const metadata = await extractVideoMetadata(video.filepath);

    video.duration = metadata.duration;
    video.metadata = {
      resolution: metadata.resolution,
      framerate: metadata.framerate,
      codec: metadata.codec,
      bitrate: metadata.bitrate,
    };
    await video.save();

    video.processingProgress = 30;
    await video.save();

    // Step 2: Sensitivity analysis
    console.log(`🔍 Analyzing sensitivity for: ${video.title}`);
    video.processingProgress = 40;
    await video.save();

    const sensitivityResult = await analyzeSensitivity(video.filepath);

    video.sensitivityResult = {
      ...sensitivityResult,
      analyzedAt: new Date(),
    };
    await video.save();

    video.processingProgress = 80;
    await video.save();

    // Step 3: Move to final location
    console.log(`📦 Moving video to permanent storage: ${video.title}`);
    const videosDir = path.join(__dirname, '../videos');
    await fs.mkdir(videosDir, { recursive: true });

    const newPath = path.join(videosDir, video.filename);
    await fs.rename(video.filepath, newPath);

    video.filepath = newPath;
    await video.save();

    video.processingProgress = 90;
    await video.save();

    // Complete
    video.status = 'completed';
    video.processingProgress = 100;
    video.processedAt = new Date();
    await video.save();

    console.log(`✅ Video processing completed: ${video.title}`);

    emitToUser(video.uploadedBy.toString(), 'processingCompleted', {
      videoId: video._id,
      title: video.title,
      sensitivityResult: video.sensitivityResult,
      status: video.status,
    });

  } catch (error) {
    console.error(`❌ Video processing failed for ${videoId}:`, error);

    if (video) {
      video.status = 'failed';
      await video.save();

      emitToUser(video.uploadedBy.toString(), 'processingFailed', {
        videoId: video._id,
        title: video.title,
        error: error.message,
      });
    }
  }
};

const extractVideoMetadata = (filepath) => {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filepath, (err, metadata) => {
      if (err) {
        reject(err);
        return;
      }

      try {
        const videoStream = metadata.streams.find(s => s.codec_type === 'video');

        if (!videoStream) {
          reject(new Error('No video stream found'));
          return;
        }

        const result = {
          duration: metadata.format.duration || 0,
          resolution: `${videoStream.width}x${videoStream.height}`,
          framerate: eval(videoStream.r_frame_rate) || 0,
          codec: videoStream.codec_name,
          bitrate: metadata.format.bit_rate || 0,
        };

        resolve(result);
      } catch (error) {
        reject(error);
      }
    });
  });
};

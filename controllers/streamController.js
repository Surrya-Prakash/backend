import Video from '../models/Video.js';
import fs from 'fs';

export const streamVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({
        success: false,
        error: 'Video not found'
      });
    }

    // Check organization access
    const orgId = req.user.organization._id || req.user.organization;
    if (video.organization.toString() !== orgId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    const videoPath = video.filepath;
    console.log(`🎥 Streaming request for video: ${video.title} (${video._id})`);
    console.log(`📂 File path: ${videoPath}`);

    if (!fs.existsSync(videoPath)) {
      console.error(`❌ File not found at path: ${videoPath}`);
      return res.status(404).json({
        success: false,
        error: 'Video file not found on server'
      });
    }

    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    console.log(`📊 File size: ${fileSize}, MimeType: ${video.mimetype}, Range: ${range}`);

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(videoPath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': video.mimetype,
      };

      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Content-Type': video.mimetype,
      };
      res.writeHead(200, head);
      fs.createReadStream(videoPath).pipe(res);
    }
  } catch (error) {
    console.error('Streaming error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

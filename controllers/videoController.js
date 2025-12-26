import Video from '../models/Video.js';
import Organization from '../models/Organization.js';
import { processVideo } from '../services/videoProcessing.js';

export const uploadVideo = async (req, res) => {
  try {
    const { title, description } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        error: 'Please upload a video file'
      });
    }

    const orgId = req.user.organization._id || req.user.organization;

    const video = await Video.create({
      title,
      description,
      filename: file.filename,
      filepath: file.path,
      filesize: file.size,
      mimetype: file.mimetype,
      uploadedBy: req.user._id,
      organization: orgId,
      status: 'processing'
    });

    // Update organization stats
    const org = await Organization.findById(orgId);
    org.stats.storageUsed += file.size;
    org.stats.totalVideos += 1;
    await org.save();

    // Start background processing
    processVideo(video._id).catch(err => {
      console.error('❌ Video processing error for', video._id, ':', err);
    });

    res.status(201).json({
      success: true,
      message: 'Video uploaded successfully. Processing started.',
      video: {
        id: video._id,
        title: video.title,
        filename: video.filename,
        status: video.status
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

export const getAllVideos = async (req, res) => {
  try {
    const { status, isSafe, page = 1, limit = 20 } = req.query;

    const orgId = req.user.organization._id || req.user.organization;
    const filter = { organization: orgId };

    if (status) filter.status = status;
    if (isSafe !== undefined) filter['sensitivityResult.isSafe'] = isSafe === 'true';

    const skip = (page - 1) * limit;

    const videos = await Video.find(filter)
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Video.countDocuments(filter);

    res.json({
      success: true,
      videos,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

export const getVideoById = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id)
      .populate('uploadedBy', 'name email')
      .populate('organization', 'name');

    if (!video) {
      return res.status(404).json({
        success: false,
        error: 'Video not found'
      });
    }

    // Check organization access
    const orgId = req.user.organization._id || req.user.organization;
    if (video.organization._id.toString() !== orgId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    res.json({
      success: true,
      video
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

export const deleteVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({
        success: false,
        error: 'Video not found'
      });
    }

    // Check permissions
    const isOwner = video.uploadedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this video'
      });
    }

    await video.deleteOne();

    res.json({
      success: true,
      message: 'Video deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

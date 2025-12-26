import mongoose from 'mongoose';

const VideoSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please provide a video title'],
        trim: true,
        maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
        type: String,
        trim: true,
        maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    filename: {
        type: String,
        required: [true, 'Filename is required'],
    },
    filepath: {
        type: String,
        required: [true, 'Filepath is required'],
    },
    filesize: {
        type: Number,
        required: [true, 'File size is required'],
        min: [0, 'File size cannot be negative'],
    },
    duration: {
        type: Number,
        default: 0,
        min: [0, 'Duration cannot be negative'],
    },
    mimetype: {
        type: String,
        required: [true, 'MIME type is required'],
        enum: {
            values: [
                'video/mp4',
                'video/avi',
                'video/mov',
                'video/mkv',
                'video/webm',
                'video/quicktime',
                'video/x-msvideo',
                'video/x-matroska',
                'application/octet-stream'
            ],
            message: 'Invalid video format',
        },
    },
    uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Uploader information is required'],
        index: true,
    },
    organization: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: [true, 'Organization is required'],
        index: true,
    },
    status: {
        type: String,
        enum: {
            values: ['uploading', 'processing', 'completed', 'failed'],
            message: 'Invalid status',
        },
        default: 'uploading',
        index: true,
    },
    processingProgress: {
        type: Number,
        default: 0,
        min: [0, 'Progress cannot be negative'],
        max: [100, 'Progress cannot exceed 100'],
    },
    sensitivityResult: {
        isSafe: {
            type: Boolean,
            default: null,
            index: true,
        },
        confidence: {
            type: Number,
            min: [0, 'Confidence cannot be negative'],
            max: [1, 'Confidence cannot exceed 1'],
        },
        flags: {
            type: [String],
            default: [],
        },
        analysis: {
            type: String,
            maxlength: [500, 'Analysis cannot exceed 500 characters'],
        },
        analyzedAt: {
            type: Date,
        },
    },
    metadata: {
        resolution: String,
        framerate: Number,
        codec: String,
        bitrate: Number,
    },
    uploadedAt: {
        type: Date,
        default: Date.now,
    },
    processedAt: {
        type: Date,
    },
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});

// Indexes for performance
VideoSchema.index({ organization: 1, status: 1 });
VideoSchema.index({ organization: 1, 'sensitivityResult.isSafe': 1 });
VideoSchema.index({ uploadedBy: 1, createdAt: -1 });

export default mongoose.model('Video', VideoSchema);

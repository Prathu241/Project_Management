import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true },
    priority: { type: String, enum: ['normal', 'important', 'urgent'], default: 'normal' },
    pinned: { type: Boolean, default: false },
    audience: {
      roles: [{ type: String }], // empty = everyone
      batch: { type: ObjectId, ref: 'Batch', default: null },
      teams: [{ type: ObjectId, ref: 'Team' }], // used by guides for their teams
    },
    author: { type: ObjectId, ref: 'User', required: true },
    expiresAt: Date,
  },
  { timestamps: true }
);

export default mongoose.model('Announcement', announcementSchema);

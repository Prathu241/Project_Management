import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;
export const COMMENTABLE = ['task', 'update', 'submission', 'team'];

const commentSchema = new mongoose.Schema(
  {
    entityType: { type: String, enum: COMMENTABLE, required: true },
    entityId: { type: ObjectId, required: true },
    team: { type: ObjectId, ref: 'Team', index: true },
    author: { type: ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, maxlength: 5000 },
  },
  { timestamps: true }
);

commentSchema.index({ entityType: 1, entityId: 1, createdAt: 1 });
export default mongoose.model('Comment', commentSchema);

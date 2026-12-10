import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const activitySchema = new mongoose.Schema(
  {
    actor: { type: ObjectId, ref: 'User', index: true },
    action: { type: String, required: true, index: true }, // e.g. task.created
    message: { type: String, required: true },
    team: { type: ObjectId, ref: 'Team', index: true },
    entityType: String,
    entityId: ObjectId,
    meta: { type: Object, default: {} },
    ip: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activitySchema.index({ createdAt: -1 });
export default mongoose.model('Activity', activitySchema);

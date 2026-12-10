import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const messageSchema = new mongoose.Schema(
  {
    team: { type: ObjectId, ref: 'Team', required: true, index: true },
    user: { type: ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, maxlength: 2000, trim: true },
  },
  { timestamps: true }
);

messageSchema.index({ team: 1, createdAt: -1 });
export default mongoose.model('Message', messageSchema);

import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;
export const KUDOS_EMOJI = ['🙌', '🚀', '🧠', '🛠️', '💡', '🤝', '🔥', '🏆'];

const kudosSchema = new mongoose.Schema(
  {
    from: { type: ObjectId, ref: 'User', required: true, index: true },
    to: { type: ObjectId, ref: 'User', required: true, index: true },
    team: { type: ObjectId, ref: 'Team' },
    emoji: { type: String, enum: KUDOS_EMOJI, default: '🙌' },
    message: { type: String, required: true, maxlength: 280, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('Kudos', kudosSchema);

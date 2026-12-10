import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;
export const PEER_CRITERIA = ['technical', 'communication', 'reliability', 'teamwork'];

const rating = { type: Number, min: 1, max: 5, required: true };

const peerSchema = new mongoose.Schema(
  {
    milestone: { type: ObjectId, ref: 'Milestone', required: true },
    team: { type: ObjectId, ref: 'Team', required: true, index: true },
    reviewer: { type: ObjectId, ref: 'User', required: true },
    reviewee: { type: ObjectId, ref: 'User', required: true },
    ratings: { technical: rating, communication: rating, reliability: rating, teamwork: rating },
    comment: { type: String, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

peerSchema.index({ milestone: 1, reviewer: 1, reviewee: 1 }, { unique: true });
export default mongoose.model('PeerReview', peerSchema);

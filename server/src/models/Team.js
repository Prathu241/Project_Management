import mongoose from 'mongoose';
import crypto from 'node:crypto';

const { ObjectId } = mongoose.Schema.Types;
export const newInviteCode = () => crypto.randomBytes(4).toString('hex').toUpperCase();

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    batch: { type: ObjectId, ref: 'Batch', required: true, index: true },
    lead: { type: ObjectId, ref: 'User', required: true },
    members: [{ type: ObjectId, ref: 'User' }],
    guide: { type: ObjectId, ref: 'User', default: null, index: true },
    problemStatement: { type: ObjectId, ref: 'ProblemStatement', default: null },
    project: {
      title: { type: String, default: '' },
      abstract: { type: String, default: '' },
      readme: { type: String, default: '' },
      techStack: [{ type: String, trim: true }],
      repoUrl: { type: String, default: '' },
      demoUrl: { type: String, default: '' },
    },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'completed'], default: 'pending', index: true },
    statusNote: { type: String, default: '' },
    inviteCode: { type: String, default: newInviteCode },
    locked: { type: Boolean, default: false },
    taskSeq: { type: Number, default: 0 },
    approvedBy: { type: ObjectId, ref: 'User' },
    approvedAt: Date,
  },
  { timestamps: true }
);

teamSchema.methods.hasMember = function hasMember(userId) {
  return this.members.some((m) => String(m._id || m) === String(userId));
};

teamSchema.index({ name: 'text', 'project.title': 'text' });
export default mongoose.model('Team', teamSchema);

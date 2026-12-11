import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const updateSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true, index: true },
    team: { type: ObjectId, ref: 'Team', required: true, index: true },
    date: { type: Date, required: true, index: true }, // the work day (00:00 UTC)
    title: { type: String, required: true, trim: true, maxlength: 140 },
    workDone: { type: String, required: true },
    blockers: { type: String, default: '' },
    nextPlan: { type: String, default: '' },
    hours: { type: Number, min: 0, max: 24, default: 0 },
    mood: { type: String, enum: ['great', 'good', 'okay', 'stuck'], default: 'good' },
    links: [{ type: String, trim: true }],
    tasks: [{ type: ObjectId, ref: 'Task' }],
    status: { type: String, enum: ['submitted', 'reviewed', 'needs_revision'], default: 'submitted', index: true },
    review: {
      by: { type: ObjectId, ref: 'User' },
      feedback: String,
      rating: { type: Number, min: 1, max: 5 },
      at: Date,
    },
    reactions: [{ user: { type: ObjectId, ref: 'User' }, emoji: String }],
  },
  { timestamps: true }
);

export default mongoose.model('WorkUpdate', updateSchema);

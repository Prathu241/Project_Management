import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;
const fileSchema = { originalName: String, filename: String, size: Number, mimetype: String, url: String };

const submissionSchema = new mongoose.Schema(
  {
    milestone: { type: ObjectId, ref: 'Milestone', required: true, index: true },
    team: { type: ObjectId, ref: 'Team', required: true, index: true },
    batch: { type: ObjectId, ref: 'Batch', index: true },
    submittedBy: { type: ObjectId, ref: 'User' },
    version: { type: Number, default: 1 },
    content: { type: String, default: '' },
    links: [{ label: String, url: String }],
    files: [fileSchema],
    contributions: [{ user: { type: ObjectId, ref: 'User' }, percent: Number, note: String }],
    reflection: { type: String, default: '' },
    status: { type: String, enum: ['submitted', 'under_review', 'redo_requested', 'graded'], default: 'submitted', index: true },
    isLate: { type: Boolean, default: false },
    evaluation: {
      scores: [{ criterion: String, score: Number, maxScore: Number, comment: String }],
      total: Number,
      maxTotal: Number,
      feedback: String,
      gradedBy: { type: ObjectId, ref: 'User' },
      gradedAt: Date,
    },
    history: [{ status: String, by: { type: ObjectId, ref: 'User' }, note: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

submissionSchema.index({ milestone: 1, team: 1 }, { unique: true });
export default mongoose.model('Submission', submissionSchema);

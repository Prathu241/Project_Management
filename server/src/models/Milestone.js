import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const milestoneSchema = new mongoose.Schema(
  {
    batch: { type: ObjectId, ref: 'Batch', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    order: { type: Number, default: 1 },
    startDate: Date,
    dueDate: { type: Date, required: true },
    weight: { type: Number, default: 10, min: 0, max: 100 }, // % of final grade
    deliverables: [{ type: String, trim: true }],
    rubric: [
      {
        criterion: { type: String, required: true },
        description: { type: String, default: '' },
        maxScore: { type: Number, required: true, min: 1 },
      },
    ],
    allowLate: { type: Boolean, default: true },
    resultsPublished: { type: Boolean, default: false },
    createdBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

milestoneSchema.virtual('maxScore').get(function maxScore() {
  return (this.rubric || []).reduce((s, r) => s + r.maxScore, 0);
});

export default mongoose.model('Milestone', milestoneSchema);

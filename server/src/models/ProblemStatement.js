import mongoose from 'mongoose';

export const DOMAINS = [
  'Healthcare', 'Education', 'Environment', 'Agriculture', 'Smart Cities', 'Women Safety',
  'Disaster Management', 'FinTech', 'Accessibility', 'Governance', 'Clean Water', 'Energy', 'Other',
];

const psSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    domain: { type: String, enum: DOMAINS, default: 'Other', index: true },
    sdg: { type: String, default: '' },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    tags: [{ type: String, trim: true }],
    expectedOutcome: { type: String, default: '' },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch' },
    maxTeams: { type: Number, default: 3, min: 1 },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

psSchema.index({ title: 'text', description: 'text', tags: 'text' });
export default mongoose.model('ProblemStatement', psSchema);

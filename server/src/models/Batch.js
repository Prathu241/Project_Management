import mongoose from 'mongoose';

const batchSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, default: '' },
    academicYear: { type: String, default: '' },
    startDate: Date,
    endDate: Date,
    minTeamSize: { type: Number, default: 2, min: 1 },
    maxTeamSize: { type: Number, default: 5, min: 1 },
    isActive: { type: Boolean, default: true },
    registrationOpen: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Batch', batchSchema);

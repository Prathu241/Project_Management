import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const focusSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true, index: true },
    team: { type: ObjectId, ref: 'Team', index: true },
    task: { type: ObjectId, ref: 'Task', default: null },
    minutes: { type: Number, required: true, min: 1, max: 240 },
    note: { type: String, maxlength: 200, default: '' },
    startedAt: { type: Date, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('FocusSession', focusSchema);

import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;
export const TASK_STATUSES = ['backlog', 'todo', 'in_progress', 'review', 'done'];

const taskSchema = new mongoose.Schema(
  {
    team: { type: ObjectId, ref: 'Team', required: true, index: true },
    number: { type: Number, required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: '' },
    status: { type: String, enum: TASK_STATUSES, default: 'todo', index: true },
    priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
    labels: [{ type: String, trim: true }],
    assignees: [{ type: ObjectId, ref: 'User' }],
    dueDate: Date,
    estimateHours: { type: Number, min: 0, default: 0 },
    milestone: { type: ObjectId, ref: 'Milestone', default: null },
    order: { type: Number, default: 0 },
    createdBy: { type: ObjectId, ref: 'User' },
    completedAt: Date,
  },
  { timestamps: true }
);

taskSchema.index({ team: 1, number: 1 }, { unique: true });
taskSchema.index({ title: 'text', description: 'text' });
export default mongoose.model('Task', taskSchema);

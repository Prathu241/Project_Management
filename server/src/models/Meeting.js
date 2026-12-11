import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const meetingSchema = new mongoose.Schema(
  {
    team: { type: ObjectId, ref: 'Team', required: true, index: true },
    title: { type: String, required: true, trim: true },
    agenda: { type: String, default: '' },
    scheduledAt: { type: Date, required: true, index: true },
    durationMins: { type: Number, default: 30 },
    mode: { type: String, enum: ['online', 'offline'], default: 'online' },
    location: { type: String, default: '' }, // room or meeting link
    status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' },
    minutes: { type: String, default: '' },
    actionItems: [{ type: String }],
    attendance: [{ user: { type: ObjectId, ref: 'User' }, status: { type: String, enum: ['present', 'absent', 'late', 'excused'] } }],
    createdBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Meeting', meetingSchema);

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ROLES } from '../roles.js';

const COLORS = ['#2f81f7', '#3fb950', '#a371f7', '#f78166', '#d29922', '#db61a2', '#39c5cf', '#ff7b72'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[a-z0-9][a-z0-9-_.]{1,38}$/ },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ROLES, default: 'member', index: true },
    department: { type: String, trim: true, default: '' },
    rollNo: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    bio: { type: String, maxlength: 300, default: '' },
    skills: [{ type: String, trim: true }],
    github: { type: String, trim: true, default: '' },
    linkedin: { type: String, trim: true, default: '' },
    avatarColor: { type: String, default: () => COLORS[Math.floor(Math.random() * COLORS.length)] },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch' },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    maxTeams: { type: Number, default: 4 }, // guides: how many teams they can mentor
    isActive: { type: Boolean, default: true },
    lastLogin: Date,
  },
  { timestamps: true }
);

userSchema.pre('save', async function hash() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.checkPassword = function check(pw) {
  return bcrypt.compare(pw, this.password);
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

userSchema.index({ name: 'text', username: 'text', email: 'text' });

export const PUBLIC_USER = 'name username email role avatarColor department rollNo team batch';
export default mongoose.model('User', userSchema);

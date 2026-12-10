import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'global' },
    siteName: { type: String, default: 'ProjectHub' },
    allowSelfRegistration: { type: Boolean, default: true },
    selfRegisterRoles: { type: [String], default: ['member', 'team_lead'] },
    maintenanceMode: { type: Boolean, default: false },
    banner: { type: String, default: '' },
    updateEditWindowHours: { type: Number, default: 24 },
    showcaseEnabled: { type: Boolean, default: true },
    gamificationEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

settingSchema.statics.get = async function get() {
  return (await this.findById('global')) || this.create({ _id: 'global' });
};

export default mongoose.model('Setting', settingSchema);

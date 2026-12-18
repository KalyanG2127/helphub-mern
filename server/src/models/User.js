import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true, maxlength: 30, default: '' },
  department: { type: String, trim: true, maxlength: 80, default: '' },
  jobTitle: { type: String, trim: true, maxlength: 80, default: '' },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ['user', 'agent', 'admin'], default: 'user' }
}, { timestamps: true });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});
userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};
export default mongoose.model('User', userSchema);

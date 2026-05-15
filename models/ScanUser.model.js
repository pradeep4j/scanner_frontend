import mongoose from 'mongoose';

const scanUserSchema = new mongoose.Schema({
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: { type: String, required: true },
  login: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  status: { type: Boolean, default: true }
}, { timestamps: true });

const ScanUser = mongoose.model('ScanUser', scanUserSchema);
export default ScanUser;

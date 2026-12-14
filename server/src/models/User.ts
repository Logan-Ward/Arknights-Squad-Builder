import { Schema, model, Document } from 'mongoose';

export interface IUser extends Document {
  username: string;
  email: string;
  passwordHash: string;
  // Carried by every session token; raising it revokes all of them.
  tokenVersion: number;
  // Set by POST /api/auth/recover; only a SHA-256 hash of the emailed token
  // is stored, so a leaked database can't be used to reset passwords.
  resetTokenHash?: string;
  resetTokenExpires?: Date;
  createdAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    tokenVersion: { type: Number, default: 0 },
    resetTokenHash: { type: String, index: { sparse: true } },
    resetTokenExpires: { type: Date },
  },
  { timestamps: true },
);

export default model<IUser>('User', userSchema);

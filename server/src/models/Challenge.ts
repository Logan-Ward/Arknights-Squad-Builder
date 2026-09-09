import { Schema, model, Document, Types } from 'mongoose';
import crypto from 'crypto';

export interface IChallengeSlot {
  operatorClass?: string;
  subclass?: string;
  faction?: string;
  rarity?: number;
  rarityMode?: 'exact' | 'atMost';
  requiredGameId?: string;
}

export interface IChallengeConstraints {
  starLimit?: number;
  teamSize?: number;
  faction?: string;
  artist?: string;
  teamRarity?: number;
  teamRarityMode?: 'exact' | 'atMost';
  slots: IChallengeSlot[];
}

export interface IChallenge extends Document {
  shareId: string;
  name: string;
  // Set only via POST /api/challenges/my/sync, from the syncing user's own
  // JWT — never trusted from the request body, same as Squad.userId. A
  // challenge can otherwise be created and edited fully anonymously (see
  // routes/challenges.ts), so this stays optional rather than required.
  userId?: Types.ObjectId;
  stage?: string;
  constraints: IChallengeConstraints;
  createdAt: Date;
  updatedAt: Date;
}

const slotSchema = new Schema<IChallengeSlot>(
  {
    operatorClass: String,
    subclass: String,
    faction: String,
    rarity: { type: Number, min: 1, max: 6 },
    rarityMode: { type: String, enum: ['exact', 'atMost'] },
    requiredGameId: String,
  },
  // A fully unconstrained ("Free") slot has no fields set at all. Mongoose's
  // default `minimize: true` treats that as an empty subdocument and drops it
  // to `null` on save — but only when BOTH this schema and the parent
  // document schema have minimize disabled does the empty `{}` survive.
  { _id: false, minimize: false }
);

const challengeSchema = new Schema<IChallenge>(
  {
    shareId: {
      type: String,
      required: true,
      unique: true,
      default: () => crypto.randomBytes(5).toString('hex'),
    },
    name: { type: String, required: true, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    stage: { type: String, trim: true },
    constraints: {
      starLimit: Number,
      teamSize: Number,
      faction: String,
      artist: String,
      teamRarity: { type: Number, min: 1, max: 6 },
      teamRarityMode: { type: String, enum: ['exact', 'atMost'] },
      slots: { type: [slotSchema], default: [] },
    },
  },
  { timestamps: true, minimize: false }
);

challengeSchema.index({ userId: 1 });

export default model<IChallenge>('Challenge', challengeSchema);


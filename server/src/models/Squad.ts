import { Schema, model, Document, Types } from 'mongoose';

export interface ISquad extends Document {
  name: string;
  operators: string[];
  userId: Types.ObjectId;
  /** A Stage's stageId, not its code, which several stages can share. */
  stage?: string;
  notes?: string;
  challengeId?: string;
  clientId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const squadSchema = new Schema<ISquad>(
  {
    name: { type: String, required: true, trim: true },
    operators: {
      type: [String],
      validate: {
        validator: (ops: string[]) => ops.length <= 12,
        message: 'A squad can have at most 12 operators',
      },
      default: [],
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    stage: { type: String, trim: true },
    notes: { type: String, trim: true },
    challengeId: { type: String, trim: true },
    // Client-generated id (see client/src/lib/localSquads.ts genId()) that lets a
    // browser's local squad be matched to its server copy across syncs, so a
    // per-squad upload can upsert instead of the collection needing a full replace.
    // Optional + sparse-unique: squads written before this field existed have none.
    clientId: { type: String, trim: true },
  },
  { timestamps: true },
);

squadSchema.index({ userId: 1 });
squadSchema.index({ userId: 1, clientId: 1 }, { unique: true, sparse: true });

export default model<ISquad>('Squad', squadSchema);

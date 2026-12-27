import { Schema, model, Document, Types } from 'mongoose';
import { challengeContentSchema, IChallengeContent } from './Challenge';

export interface ISolution extends Document {
  name: string;
  challengeId: string;
  challenge?: IChallengeContent;
  operators: string[];
  userId: Types.ObjectId;
  /** A Stage's stageId, not its code, which several stages can share. */
  stage?: string;
  clientId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const solutionSchema = new Schema<ISolution>(
  {
    name: { type: String, required: true, trim: true },
    challengeId: { type: String, required: true, trim: true },
    // The challenge being solved, since it may have come from someone else's
    // link and exist nowhere in this account.
    challenge: challengeContentSchema,
    operators: {
      type: [String],
      validate: {
        validator: (ops: string[]) => ops.length <= 12,
        message: 'A solution can have at most 12 operators',
      },
      default: [],
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    stage: { type: String, trim: true },
    // Client-generated id, same role as Squad.clientId (see that model's comment):
    // lets a browser's local solution be matched to its server copy for a per-item
    // upsert instead of the collection needing a full replace.
    clientId: { type: String, trim: true },
  },
  // Keeps a challenge's unconstrained slots (see Challenge.ts's slotSchema).
  { timestamps: true, minimize: false },
);

solutionSchema.index({ userId: 1 });
solutionSchema.index({ userId: 1, clientId: 1 }, { unique: true, sparse: true });

export default model<ISolution>('Solution', solutionSchema);

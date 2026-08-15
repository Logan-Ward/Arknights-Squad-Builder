import { Schema, model, Document, Types } from 'mongoose';

export interface ISquad extends Document {
  name: string;
  operators: string[];
  userId: Types.ObjectId;
  stage?: string;
  notes?: string;
  challengeId?: string;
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
  },
  { timestamps: true }
);

squadSchema.index({ userId: 1 });

export default model<ISquad>('Squad', squadSchema);

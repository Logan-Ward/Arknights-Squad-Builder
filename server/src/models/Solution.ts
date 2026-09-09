import { Schema, model, Document, Types } from 'mongoose';

export interface ISolution extends Document {
  name: string;
  challengeId: string;
  operators: string[];
  userId: Types.ObjectId;
  stage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const solutionSchema = new Schema<ISolution>(
  {
    name: { type: String, required: true, trim: true },
    challengeId: { type: String, required: true, trim: true },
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
  },
  { timestamps: true }
);

solutionSchema.index({ userId: 1 });

export default model<ISolution>('Solution', solutionSchema);

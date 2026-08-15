import { Schema, model, Document } from 'mongoose';

export interface IStage extends Document {
  code: string;
  name: string;
  stageId: string;
  apCost: number;
  dangerLevel: string;
  zoneId: string;
}

const stageSchema = new Schema<IStage>({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  stageId: { type: String, required: true },
  apCost: { type: Number, required: true },
  dangerLevel: { type: String, default: '' },
  zoneId: { type: String, default: '' },
});

stageSchema.index({ zoneId: 1 });

export default model<IStage>('Stage', stageSchema);

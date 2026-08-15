import { Schema, model, Document } from 'mongoose';

export type OperatorClass =
  | 'Vanguard'
  | 'Guard'
  | 'Defender'
  | 'Sniper'
  | 'Caster'
  | 'Medic'
  | 'Supporter'
  | 'Specialist';

export interface IOperator extends Document {
  gameId: string;
  name: string;
  operatorClass: OperatorClass;
  subclass: string;
  rarity: 1 | 2 | 3 | 4 | 5 | 6;
  imageUrl: string;
  tags: string[];
  factions: string[];
  artists: string[];
}

const operatorSchema = new Schema<IOperator>({
  gameId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  operatorClass: { type: String, required: true },
  subclass: { type: String, required: true },
  rarity: { type: Number, required: true, min: 1, max: 6 },
  imageUrl: { type: String, default: '' },
  tags: { type: [String], default: [] },
  factions: { type: [String], default: [] },
  artists: { type: [String], default: [] },
});

operatorSchema.index({ operatorClass: 1, rarity: 1 });

export default model<IOperator>('Operator', operatorSchema);

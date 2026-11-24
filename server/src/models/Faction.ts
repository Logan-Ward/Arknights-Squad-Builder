import { Schema, model, Document } from 'mongoose';

/** Display name for a faction code found in `Operator.factions`. */
export interface IFaction extends Document {
  // Not `id`: Mongoose reserves that name for its own document-id getter.
  factionId: string;
  name: string;
}

const factionSchema = new Schema<IFaction>({
  factionId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
});

export default model<IFaction>('Faction', factionSchema);

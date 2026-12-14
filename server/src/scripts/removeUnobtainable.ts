import path from 'path';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Operator from '../models/Operator';

// See the matching comment in src/index.ts: the repo's only .env is at the
// root, not server/.env, so the default cwd-relative path misses it.
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

async function main() {
  await mongoose.connect(
    process.env.MONGO_URI ?? 'mongodb://localhost:27017/arknights-squad-builder',
  );

  const unobtainableIds = [
    'char_504_rguard',
    'char_514_rdfend',
    'char_507_rsnipe',
    'char_506_rmedic',
    'char_505_rcast',
    'char_604_ccast',
    'char_603_csnipe',
    'char_600_cpione',
    'char_601_cguard',
    'char_607_cspec',
    'char_605_cmedic',
    'char_602_cdfend',
    'char_606_csuppo',
    'char_616_pithst',
    'char_513_apionr',
    'char_508_aguard',
    'char_511_asnipe',
    'char_509_acast',
    'char_510_amedic',
    'char_611_acnipe',
    'char_608_acpion',
    'char_612_accast',
    'char_614_acsupo',
    'char_615_acspec',
    'char_613_acmedc',
    'char_610_acfend',
    'char_617_sharp2',
    'char_609_acguad',
  ];

  const { deletedCount } = await Operator.deleteMany({ gameId: { $in: unobtainableIds } });
  console.log(`Removed ${deletedCount} unobtainable operators`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

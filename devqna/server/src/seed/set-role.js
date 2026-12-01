// Usage: npm run set-role -- someone@example.com admin
import { ROLES } from '../config.js';
import { connectDb, disconnectDb } from '../db.js';
import { User } from '../models/index.js';

const [email, role] = process.argv.slice(2);
if (!email || !ROLES.includes(role)) {
  console.error(`Usage: npm run set-role -- <email> <${ROLES.join('|')}>`);
  process.exit(1);
}
await connectDb();
const user = await User.findOneAndUpdate({ email: email.toLowerCase() }, { role }, { returnDocument: 'after' });
console.log(user ? `${user.email} is now ${user.role}.` : `No user found with email ${email}.`);
await disconnectDb();
process.exitCode = user ? 0 : 1;

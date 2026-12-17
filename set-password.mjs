import readline from 'node:readline';
import { setPassword } from './db.mjs';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
rl.question('Choose a password (at least 6 characters, hidden as you type): ', async pw => {
  rl.close();
  console.log();
  if (pw.length < 6) { console.error('That is too short. Nothing was changed.'); process.exit(1); }
  await setPassword(pw);
  console.log('Password saved.');
});
if (process.stdin.isTTY) rl._writeToOutput = () => {};

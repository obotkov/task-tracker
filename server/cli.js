import { db } from './db.js';
import { hashPassword, generatePassword } from './auth.js';

const [command, usernameArg] = process.argv.slice(2);
const username = (usernameArg || 'admin').trim();

function setPassword(existing) {
  const password = generatePassword();
  if (existing) {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(password), existing.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(existing.id);
  } else {
    db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(username, hashPassword(password));
  }
  // Machine-readable lines, parsed by install.sh
  console.log(`USERNAME=${username}`);
  console.log(`PASSWORD=${password}`);
}

const existing = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

switch (command) {
  case 'create-admin':
    if (existing) {
      console.log(`EXISTS=${username}`);
      process.exit(0);
    }
    setPassword(null);
    break;
  case 'reset-password':
    if (!existing) {
      console.error(`User "${username}" not found`);
      process.exit(1);
    }
    setPassword(existing);
    break;
  default:
    console.log('Usage: node server/cli.js <create-admin|reset-password> [username]');
    process.exit(1);
}

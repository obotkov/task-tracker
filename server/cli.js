import { db } from './db.js';
import { hashPassword, generatePassword } from './auth.js';

const [command, usernameArg] = process.argv.slice(2);

// Backup commands don't need a username
if (command === 'backup' || command === 'restore') {
  const backup = await import('./backup.js');
  try {
    if (command === 'backup') {
      const item = await backup.createBackup('manual');
      console.log(`Резервная копия создана: ${backup.backupsDir}/${item.name}`);
    } else {
      if (!usernameArg) throw new Error('Укажите путь к файлу резервной копии');
      const result = await backup.restoreFromFile(usernameArg);
      console.log(`Восстановлено: досок ${result.stats.boards}, карточек ${result.stats.cards}.`);
      console.log(`Копия состояния до восстановления: ${backup.backupsDir}/${result.safety}`);
    }
    process.exit(0);
  } catch (err) {
    console.error(`Ошибка: ${err.message}`);
    process.exit(1);
  }
}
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
    console.log('Usage: node server/cli.js <create-admin|reset-password> [username] | backup | restore <file>');
    process.exit(1);
}

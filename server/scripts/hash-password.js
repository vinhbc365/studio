import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { hashPassword } from '../lib/crypto.js';

async function main() {
  const argPassword = process.argv[2];
  let password = argPassword;

  if (!password) {
    const rl = readline.createInterface({ input, output });
    try {
      password = await rl.question('Nhập mật khẩu quản trị muốn tạo hash: ');
    } finally {
      rl.close();
    }
  }

  if (!password || password.length < 8) {
    console.error('Mật khẩu nên dài tối thiểu 8 ký tự.');
    process.exit(1);
  }

  const hash = hashPassword(password);
  console.log('\nSao chép dòng sau vào tệp .env của bạn:');
  console.log(`ADMIN_PASSWORD_HASH=${hash}`);
}

main();

import { spawn } from 'node:child_process';

/**
 * Khởi chạy đồng thời Backend API (Express) và Frontend Dev Server (Vite)
 * cho trải nghiệm phát triển cục bộ gọn gàng bằng một lệnh `npm run dev`.
 */
const children = [];

function launch(name, command, args) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: process.env,
  });

  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
    shutdown(code || 0);
  });

  children.push(child);
}

let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  children.forEach((child) => {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  });
  process.exit(exitCode);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

launch('api', 'node', ['--watch', 'server/index.js']);
launch('web', 'npx', ['vite', '--port', '5173', '--strictPort']);

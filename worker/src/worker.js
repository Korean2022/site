import { Worker } from 'bullmq';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

const USE_DOCKER = (process.env.USE_DOCKER || 'false').toLowerCase() === 'true';

function runProc(cmd, args, cwd, timeoutMs = 15000) {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { cwd });
    let out = '';
    let err = '';
    const timer = setTimeout(() => {
      p.kill('SIGKILL');
      err += '\n[TIMEOUT]';
    }, timeoutMs);

    p.stdout.on('data', (d) => (out += d.toString()));
    p.stderr.on('data', (d) => (err += d.toString()));
    p.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, out, err });
    });
  });
}

function runDocker(filePath, ext) {
  const hostDir = path.dirname(filePath);
  const base = path.basename(filePath);
  const image = ext === '.js' ? 'node:20-alpine' : 'python:3.12-alpine';
  const cmd = ext === '.js' ? ['node', `/sandbox/${base}`] : ['python', `/sandbox/${base}`];

  const args = [
    'run', '--rm',
    '--network', 'none',
    '--memory', '256m',
    '--cpus', '0.5',
    '--pids-limit', '64',
    '--read-only',
    '-v', `${hostDir}:/sandbox:ro`,
    image,
    ...cmd
  ];

  return runProc('docker', args, process.cwd(), 15000);
}

new Worker(
  'run-jobs',
  async (job) => {
    const filePath = job.data.path;
    const ext = path.extname(filePath).toLowerCase();
    if (!fs.existsSync(filePath)) return { ok: false, error: 'file missing' };

    let r;
    if (ext === '.js') {
      r = USE_DOCKER ? await runDocker(filePath, ext) : await runProc('node', [filePath], path.dirname(filePath));
      return { ok: r.code === 0, ...r, mode: USE_DOCKER ? 'docker' : 'local' };
    }
    if (ext === '.py') {
      r = USE_DOCKER ? await runDocker(filePath, ext) : await runProc('python', [filePath], path.dirname(filePath));
      return { ok: r.code === 0, ...r, mode: USE_DOCKER ? 'docker' : 'local' };
    }
    return { ok: false, error: 'unsupported ext' };
  },
  { connection: { host: '127.0.0.1', port: 6379 } }
);

console.log(`worker ready (USE_DOCKER=${USE_DOCKER})`);

import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

export interface ProductionServerHandle {
  baseUrl: string;
  stop: () => Promise<void>;
}

export interface ProductionServerOptions {
  env?: NodeJS.ProcessEnv;
  port?: number;
  timeoutMs?: number;
}

export async function startProductionServer(options: ProductionServerOptions = {}): Promise<ProductionServerHandle> {
  const port = options.port ?? (await getFreePort());
  const env = {
    ...process.env,
    NODE_ENV: 'production',
    PORT: String(port),
    ...options.env
  };

  const child = spawn('npm', ['start'], {
    cwd: process.cwd(),
    env,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let output = '';
  child.stdout.on('data', (chunk: Buffer) => {
    output += chunk.toString();
  });
  child.stderr.on('data', (chunk: Buffer) => {
    output += chunk.toString();
  });

  await waitForHealth(`http://127.0.0.1:${port}/api/health`, options.timeoutMs ?? 10_000, child, () => output);

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    stop: () => stopProcess(child)
  };
}

export function hasProductionBuild(): boolean {
  return fs.existsSync(path.resolve('dist/src/server/index.js')) && fs.existsSync(path.resolve('dist/client/index.html'));
}

async function waitForHealth(
  url: string,
  timeoutMs: number,
  child: ChildProcess,
  getOutput: () => string
): Promise<void> {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (child.exitCode !== null) {
      throw new Error(`Production server exited with ${child.exitCode}: ${getOutput()}`);
    }

    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {
      // Server is still starting.
    }

    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  throw new Error(`Timed out waiting for production server: ${getOutput()}`);
}

async function stopProcess(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null) {
    return;
  }

  await new Promise<void>((resolve) => {
    child.once('exit', () => resolve());
    child.kill('SIGTERM');
    setTimeout(() => {
      if (child.exitCode === null) {
        child.kill('SIGKILL');
      }
      resolve();
    }, 2_000).unref();
  });
}

async function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => {
        if (address && typeof address === 'object') {
          resolve(address.port);
        } else {
          reject(new Error('Unable to allocate a free port.'));
        }
      });
    });
  });
}

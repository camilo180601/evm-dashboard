import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const input = JSON.parse(readFileSync(0, 'utf8'));
const projectDir = process.env.CLAUDE_PROJECT_DIR ?? input.cwd;
const logDir = join(projectDir, 'docs', 'ai');
const timestamp = new Date().toLocaleString('es-CO', { timeZone: 'America/Bogota' });

mkdirSync(logDir, { recursive: true });
appendFileSync(
  join(logDir, 'prompts-log.md'),
  `\n---\n\n**${timestamp}**\n\n~~~~text\n${input.prompt}\n~~~~\n`,
);
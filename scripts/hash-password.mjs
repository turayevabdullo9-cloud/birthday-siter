import crypto from 'node:crypto';
import readline from 'node:readline';

const MIN_PASSWORD_LENGTH = 12;
const SCRYPT_KEY_LENGTH = 64;

function formatScryptHash(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString('hex');
  return `scrypt:${salt}:${hashHex}`;
}

function readFromStdin() {
  return new Promise((resolve, reject) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      data += chunk;
    });
    process.stdin.on('end', () => resolve(data.replace(/\r?\n$/, '')));
    process.stdin.on('error', reject);
  });
}

function readHiddenPrompt(promptText) {
  return new Promise((resolve, reject) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    rl.stdoutMuted = true;
    const originalWrite = rl._writeToOutput.bind(rl);
    rl._writeToOutput = (chunk) => {
      if (rl.stdoutMuted) {
        if (chunk.includes('\n') || chunk.includes('\r')) {
          process.stdout.write('\n');
        }
        return;
      }
      originalWrite(chunk);
    };
    process.stdout.write(promptText);
    rl.question('', (answer) => {
      rl.stdoutMuted = false;
      rl.close();
      resolve(answer);
    });
    rl.on('SIGINT', () => {
      rl.close();
      reject(new Error('Cancelled'));
    });
  });
}

async function main() {
  const useStdin = process.argv.includes('--stdin') || !process.stdin.isTTY;
  const raw = useStdin
    ? await readFromStdin()
    : await readHiddenPrompt('Enter password to hash (min 12 chars, input hidden): ');

  const password = raw.trim();
  if (raw !== password) {
    console.error('Warning: leading/trailing whitespace was trimmed to match the login form.');
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(`Error: Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
    process.exit(1);
  }

  console.log(formatScryptHash(password));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : 'Failed to hash password.');
  process.exit(1);
});

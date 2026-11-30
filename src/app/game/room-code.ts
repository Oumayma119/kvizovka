const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function makeRoomCode(random: () => number = Math.random): string {
  let code = '';

  for (let index = 0; index < 4; index += 1) {
    const letter = ALPHABET[Math.floor(random() * ALPHABET.length)];
    code += letter ?? 'A';
  }

  return code;
}

export function normalizeCode(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
}

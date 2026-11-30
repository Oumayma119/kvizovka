const COLORS = ['#d6453d', '#2c64d8', '#e2a21b', '#1f8f52', '#7a4de0', '#d4537e'];

export function colorForName(name: string): string {
  let sum = 0;
  for (const character of name) {
    sum += character.charCodeAt(0);
  }
  return COLORS[sum % COLORS.length] ?? COLORS[0] ?? '#1d1a17';
}

export async function dataUrlFromPath(path: string): Promise<string> {
  if (path.startsWith('data:')) {
    return path;
  }

  const response = await fetch(path);
  if (!response.ok) {
    throw new Error('The photo could not be loaded.');
  }

  return blobToDataUrl(await response.blob());
}

export function shrinkToSquare(dataUrl: string, size: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('The photo could not be resized.'));
        return;
      }

      const side = Math.min(image.width, image.height);
      const offsetX = (image.width - side) / 2;
      const offsetY = (image.height - side) / 2;
      context.drawImage(image, offsetX, offsetY, side, side, 0, 0, size, size);
      resolve(canvas.toDataURL('image/jpeg', 0.72));
    };
    image.onerror = () => reject(new Error('The photo could not be loaded.'));
    image.src = dataUrl;
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The photo could not be read.'));
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('The photo could not be read.'));
      }
    };
    reader.readAsDataURL(blob);
  });
}

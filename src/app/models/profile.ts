export interface Profile {
  name: string;
  avatar: string;
}

export function isProfile(value: unknown): value is Profile {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    typeof value.name === 'string' &&
    'avatar' in value &&
    typeof value.avatar === 'string'
  );
}

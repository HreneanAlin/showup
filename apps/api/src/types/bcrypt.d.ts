declare module 'bcrypt' {
  export function hash(value: string, saltOrRounds: number | string): Promise<string>;
  export function compare(value: string, hash: string): Promise<boolean>;
}
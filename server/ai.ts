export const EXPRESSIONS = ['neutral', 'happy', 'sad', 'angry', 'surprised'] as const;

export function generateScript(topic: string): string {
  return `Script about ${topic}`;
}

export function factCheck(script: string): { supported: number; uncertain: number } {
  return { supported: 4, uncertain: 1 };
}

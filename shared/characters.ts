export const CHARACTERS = [
  { id: 'narrator', name: 'Narrator', voice: 'bm_george', description: 'The narrator voice' },
];

export function getCharacterById(id: string) {
  return CHARACTERS.find(c => c.id === id);
}

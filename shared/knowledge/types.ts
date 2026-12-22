export type KnowledgeCategory = 'library' | 'historical' | 'mystery';
export interface KnowledgeEntry {
  id: string;
  title: string;
  content: string;
  category: KnowledgeCategory;
}

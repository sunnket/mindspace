import type { CanvasObjectData } from '@/lib/db';
import type { KnowledgeCardData, KnowledgeKind } from '@/lib/knowledgeCards';

export interface KnowledgeCardBlockProps {
  obj: CanvasObjectData;
}

export interface KnowledgeApiResponse {
  success: boolean;
  data?: KnowledgeCardData;
  error?: string;
}

export function getKnowledgeKind(obj: CanvasObjectData): KnowledgeKind {
  const raw = obj.style?.knowledgeKind;
  if (raw === 'paper' || raw === 'book' || raw === 'ticker' || raw === 'package') {
    return raw;
  }
  return 'paper';
}

import type { CanvasObjectData } from '@/lib/db';

export type KnowledgeKind = 'paper' | 'book' | 'ticker' | 'package';

export interface KnowledgePaperData {
  kind: 'paper';
  title: string;
  authors: string[];
  year: string;
  venue?: string;
  citations?: number;
  abstract: string;
  url: string;
  pdfUrl?: string;
  source: 'arXiv' | 'Crossref';
}

export interface KnowledgeBookData {
  kind: 'book';
  title: string;
  authors: string[];
  year?: number;
  pages?: number;
  subjects: string[];
  coverUrl?: string;
  url: string;
}

export interface KnowledgeTickerData {
  kind: 'ticker';
  symbol: string;
  name: string;
  price: number;
  currency: string;
  change24h?: number;
  history: number[];
  category: 'fx' | 'crypto';
  updatedAt: string;
}

export interface KnowledgePackageData {
  kind: 'package';
  registry: 'npm' | 'pypi';
  name: string;
  version: string;
  description: string;
  license?: string;
  weeklyDownloads?: number;
  installCmd: string;
  homepage?: string;
  url: string;
}

export type KnowledgeCardData =
  | KnowledgePaperData
  | KnowledgeBookData
  | KnowledgeTickerData
  | KnowledgePackageData;

export const KNOWLEDGE_META: Record<
  KnowledgeKind,
  { label: string; placeholder: string; defaultQuery: string; width: number; height: number }
> = {
  paper: {
    label: 'Research Paper',
    placeholder: 'Search paper title, arXiv ID, or DOI…',
    defaultQuery: 'Attention Is All You Need',
    width: 360,
    height: 290,
  },
  book: {
    label: 'Book Card',
    placeholder: 'Search any book title or author…',
    defaultQuery: 'Atomic Habits',
    width: 330,
    height: 255,
  },
  ticker: {
    label: 'Live Ticker',
    placeholder: 'USD/INR, EUR/USD, BTC, ETH, SOL…',
    defaultQuery: 'USD/INR',
    width: 300,
    height: 215,
  },
  package: {
    label: 'Package Card',
    placeholder: 'zustand, next, or pypi:fastapi…',
    defaultQuery: 'zustand',
    width: 330,
    height: 235,
  },
};

export function newKnowledgeCard(
  kind: KnowledgeKind,
  x: number,
  y: number,
  initialQuery?: string
): Partial<CanvasObjectData> {
  const meta = KNOWLEDGE_META[kind];
  return {
    type: 'card',
    x,
    y,
    width: meta.width,
    height: meta.height,
    content: '',
    style: {
      isKnowledgeCard: true,
      knowledgeKind: kind,
      knowledgeQuery: initialQuery ?? meta.defaultQuery,
    },
  };
}

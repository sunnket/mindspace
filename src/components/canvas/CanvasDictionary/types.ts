export interface DictionaryDefinitionItem {
  definition: string;
  example?: string;
  synonyms: string[];
  antonyms: string[];
}

export interface DictionaryMeaningItem {
  partOfSpeech: string;
  definitions: DictionaryDefinitionItem[];
}

export interface DictionaryLookupResponse {
  success: boolean;
  word?: string;
  phonetic?: string;
  audioUrl?: string;
  meanings?: DictionaryMeaningItem[];
  synonyms?: string[];
  antonyms?: string[];
  related?: string[];
  didYouMean?: string;
  suggestions?: string[];
  source?: string;
  sourceUrl?: string;
  error?: string;
}

export interface WordAnchor {
  word: string;
  x: number;
  y: number;
}

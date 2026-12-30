'use client';

import React, { useState } from 'react';
import type { DictionaryLookupResponse } from './types';
import styles from './CanvasDictionary.module.css';

interface DictionaryPopoverProps {
  queryWord: string;
  loading: boolean;
  data: DictionaryLookupResponse | null;
  error: string | null;
  canGoBack: boolean;
  onGoBack: () => void;
  onLookupWord: (word: string) => void;
  onDropCard: (entry: DictionaryLookupResponse) => void;
  onClose: () => void;
}

export default function DictionaryPopover({
  queryWord,
  loading,
  data,
  error,
  canGoBack,
  onGoBack,
  onLookupWord,
  onDropCard,
  onClose,
}: DictionaryPopoverProps) {
  const [speaking, setSpeaking] = useState(false);

  const handlePronounce = () => {
    const targetWord = data?.word || queryWord;
    if (data?.audioUrl) {
      const audio = new Audio(data.audioUrl);
      setSpeaking(true);
      audio.onended = () => setSpeaking(false);
      audio.onerror = () => {
        setSpeaking(false);
        speakFallback(targetWord);
      };
      void audio.play().catch(() => {
        setSpeaking(false);
        speakFallback(targetWord);
      });
      return;
    }
    speakFallback(targetWord);
  };

  const speakFallback = (word: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const meanings = (data?.meanings ?? []).slice(0, 3);
  const synonyms = (data?.synonyms ?? []).slice(0, 6);
  const antonyms = (data?.antonyms ?? []).slice(0, 5);
  const related = (data?.related ?? []).slice(0, 6);

  return (
    <div className={styles.card} role="dialog" aria-label={`Definition of ${queryWord}`}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          {canGoBack && (
            <button
              type="button"
              className={styles.iconBtn}
              onClick={onGoBack}
              title="Previous word"
              aria-label="Previous word"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          )}
          <span className={styles.word}>{data?.word || queryWord}</span>
          {data?.phonetic && <span className={styles.phonetic}>{data.phonetic}</span>}
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={handlePronounce}
            title="Pronounce word"
            aria-label="Pronounce word"
            aria-pressed={speaking}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onClose}
            title="Close (Esc)"
            aria-label="Close dictionary"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      <div className={styles.body}>
        {loading && <div className={styles.stateBox}>Looking up &ldquo;{queryWord}&rdquo;…</div>}

        {!loading && error && (
          <div className={styles.stateBox}>
            <span>{error}</span>
            {data?.suggestions && data.suggestions.length > 0 && (
              <div className={styles.chips}>
                {data.suggestions.slice(0, 5).map((s) => (
                  <button key={s} type="button" className={styles.chip} onClick={() => onLookupWord(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {!loading && !error && data && (
          <>
            {data.didYouMean && (
              <div className={styles.notice}>
                Showing definition for <strong>{data.didYouMean}</strong>
              </div>
            )}

            {meanings.map((meaning, idx) => (
              <div key={`${meaning.partOfSpeech}-${idx}`} className={styles.meaningBlock}>
                <span className={styles.posBadge}>{meaning.partOfSpeech}</span>
                {meaning.definitions.slice(0, 2).map((def, dIdx) => (
                  <div key={dIdx}>
                    <p className={styles.defText}>{def.definition}</p>
                    {def.example && <p className={styles.example}>&ldquo;{def.example}&rdquo;</p>}
                  </div>
                ))}
              </div>
            ))}

            {synonyms.length > 0 && (
              <div className={styles.chipSection}>
                <span className={styles.chipLabel}>Synonyms</span>
                <div className={styles.chips}>
                  {synonyms.map((word) => (
                    <button key={word} type="button" className={styles.chip} onClick={() => onLookupWord(word)}>
                      {word}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {antonyms.length > 0 && (
              <div className={styles.chipSection}>
                <span className={styles.chipLabel}>Antonyms</span>
                <div className={styles.chips}>
                  {antonyms.map((word) => (
                    <button key={word} type="button" className={styles.chip} onClick={() => onLookupWord(word)}>
                      {word}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {related.length > 0 && (
              <div className={styles.chipSection}>
                <span className={styles.chipLabel}>Related</span>
                <div className={styles.chips}>
                  {related.map((word) => (
                    <button key={word} type="button" className={styles.chip} onClick={() => onLookupWord(word)}>
                      {word}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {!loading && !error && data && (
        <div className={styles.footer}>
          <span className={styles.source}>{data.source || 'Dictionary'}</span>
          <button type="button" className={styles.dropBtn} onClick={() => onDropCard(data)}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Drop card on canvas
          </button>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import type { KnowledgeBookData } from '@/lib/knowledgeCards';
import styles from './KnowledgeCardBlock.module.css';

interface BookCardBodyProps {
  data: KnowledgeBookData;
  progressPage: number;
  onProgressChange: (page: number) => void;
}

export default function BookCardBody({ data, progressPage, onProgressChange }: BookCardBodyProps) {
  const [coverFailed, setCoverFailed] = useState(false);
  const totalPages = data.pages && data.pages > 0 ? data.pages : 300;
  const clampedPage = Math.max(0, Math.min(progressPage, totalPages));
  const pct = Math.round((clampedPage / totalPages) * 100);

  return (
    <>
      <div className={styles.bookTop}>
        {data.coverUrl && !coverFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={data.coverUrl}
            alt={`${data.title} cover`}
            className={styles.bookCover}
            onError={() => setCoverFailed(true)}
          />
        ) : (
          <div className={styles.bookFallback} aria-hidden="true">
            {data.title.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className={styles.bookInfo}>
          <h3 className={styles.title}>{data.title}</h3>
          <div className={styles.metaRow}>
            {data.authors[0] && <span>{data.authors.slice(0, 2).join(', ')}</span>}
            {data.year && <span className={styles.pill}>{data.year}</span>}
          </div>
          {data.subjects.length > 0 && (
            <div className={styles.metaRow}>
              {data.subjects.slice(0, 2).map((subject) => (
                <span key={subject} className={styles.pill}>
                  {subject}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={styles.progressWrap}>
        <div className={styles.progressLabel}>
          <span>Reading progress</span>
          <span>
            pg {clampedPage} / {totalPages} ({pct}%)
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={totalPages}
          value={clampedPage}
          onChange={(e) => onProgressChange(Number(e.target.value))}
          className={styles.slider}
          aria-label="Reading progress pages"
        />
      </div>

      <div className={styles.linksRow}>
        <a href={data.url} target="_blank" rel="noopener noreferrer" className={styles.linkBtn}>
          OpenLibrary ↗
        </a>
      </div>
    </>
  );
}

'use client';

import React from 'react';
import type { KnowledgePaperData } from '@/lib/knowledgeCards';
import styles from './KnowledgeCardBlock.module.css';

interface PaperCardBodyProps {
  data: KnowledgePaperData;
}

export default function PaperCardBody({ data }: PaperCardBodyProps) {
  const authorLine = data.authors.slice(0, 3).join(', ') + (data.authors.length > 3 ? ' et al.' : '');

  return (
    <>
      <h3 className={styles.title}>{data.title}</h3>
      <div className={styles.metaRow}>
        {authorLine && <span>{authorLine}</span>}
        {data.year && <span className={styles.pill}>{data.year}</span>}
        <span className={`${styles.pill} ${styles.pillAccent}`}>{data.source}</span>
        {typeof data.citations === 'number' && (
          <span className={styles.pill}>{data.citations.toLocaleString()} citations</span>
        )}
      </div>
      {data.abstract && <p className={styles.paragraph}>{data.abstract}</p>}
      <div className={styles.linksRow}>
        <a href={data.url} target="_blank" rel="noopener noreferrer" className={styles.linkBtn}>
          Open Paper ↗
        </a>
        {data.pdfUrl && (
          <a href={data.pdfUrl} target="_blank" rel="noopener noreferrer" className={styles.linkBtn}>
            PDF ↗
          </a>
        )}
      </div>
    </>
  );
}

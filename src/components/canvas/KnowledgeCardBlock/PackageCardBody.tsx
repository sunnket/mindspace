'use client';

import React, { useState } from 'react';
import type { KnowledgePackageData } from '@/lib/knowledgeCards';
import styles from './KnowledgeCardBlock.module.css';

interface PackageCardBodyProps {
  data: KnowledgePackageData;
}

function formatDownloads(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M/wk`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k/wk`;
  return `${count}/wk`;
}

export default function PackageCardBody({ data }: PackageCardBodyProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard?.writeText(data.installCmd).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <>
      <div className={styles.metaRow}>
        <span className={`${styles.pill} ${styles.pillAccent}`}>{data.registry}</span>
        <span className={styles.pill}>v{data.version}</span>
        {data.license && <span className={styles.pill}>{data.license}</span>}
        {typeof data.weeklyDownloads === 'number' && (
          <span className={styles.pill}>{formatDownloads(data.weeklyDownloads)}</span>
        )}
      </div>

      <h3 className={styles.title}>{data.name}</h3>
      {data.description && <p className={styles.paragraph}>{data.description}</p>}

      <div className={styles.installBox}>
        <code className={styles.installCmd}>{data.installCmd}</code>
        <button type="button" className={styles.copyBtn} onClick={handleCopy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <div className={styles.linksRow}>
        <a href={data.url} target="_blank" rel="noopener noreferrer" className={styles.linkBtn}>
          {data.registry === 'npm' ? 'npm ↗' : 'PyPI ↗'}
        </a>
        {data.homepage && (
          <a href={data.homepage} target="_blank" rel="noopener noreferrer" className={styles.linkBtn}>
            Homepage ↗
          </a>
        )}
      </div>
    </>
  );
}

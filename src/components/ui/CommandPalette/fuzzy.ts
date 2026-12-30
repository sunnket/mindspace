import type { PaletteCommand } from './types';

function scoreField(query: string, text: string): number {
  const hay = text.toLowerCase();
  if (!hay) return 0;
  if (hay === query) return 120;
  if (hay.startsWith(query)) return 100;

  const subIdx = hay.indexOf(query);
  if (subIdx !== -1) {
    const boundary = subIdx === 0 || /[\s\-_/]/.test(hay[subIdx - 1]);
    return boundary ? 85 : 68;
  }

  // Fuzzy subsequence score with consecutive-run & word-boundary bonuses
  let qi = 0;
  let score = 0;
  let streak = 0;
  for (let i = 0; i < hay.length && qi < query.length; i += 1) {
    if (hay[i] === query[qi]) {
      const boundary = i === 0 || /[\s\-_/]/.test(hay[i - 1]);
      streak += 1;
      score += 6 + (boundary ? 8 : 0) + (streak > 1 ? 4 : 0);
      qi += 1;
    } else {
      streak = 0;
    }
  }
  return qi === query.length ? score : 0;
}

export function rankCommands(commands: PaletteCommand[], rawQuery: string): PaletteCommand[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return commands;

  const tokens = query.split(/\s+/).filter(Boolean);
  const scored: Array<{ cmd: PaletteCommand; score: number }> = [];

  for (const cmd of commands) {
    let total = 0;
    let matchedAll = true;
    for (const token of tokens) {
      const labelScore = scoreField(token, cmd.label) * 1.4;
      const catScore = scoreField(token, cmd.category) * 0.9;
      const subScore = cmd.subtitle ? scoreField(token, cmd.subtitle) * 0.85 : 0;
      const kwScore = scoreField(token, cmd.keywords) * 0.75;
      const best = Math.max(labelScore, catScore, subScore, kwScore);
      if (best <= 0) {
        matchedAll = false;
        break;
      }
      total += best;
    }
    if (matchedAll) {
      scored.push({ cmd, score: total });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.cmd);
}

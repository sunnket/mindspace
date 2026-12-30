/**
 * Tracks in-flight editor text before React commits and flushes it into the
 * canvas store. Store-level blank-object sweeps run synchronously (for example
 * when `setSelectedId(null)` clears `editingId` before `setEditingId(null)`
 * executes), so checking this registry prevents deleting an edited block whose
 * committed `obj.content` is still empty.
 */
const liveDraftText = new Map<string, string>();

export function setLiveDraft(id: string, text: string): void {
  liveDraftText.set(id, text);
}

export function clearLiveDraft(id: string): void {
  liveDraftText.delete(id);
}

export function hasLiveDraftText(id: string): boolean {
  return (liveDraftText.get(id) ?? '').trim() !== '';
}

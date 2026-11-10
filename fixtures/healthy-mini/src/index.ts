export function searchMemos(memos: string[], query: string): string[] {
  return memos.filter((m) => m.includes(query));
}

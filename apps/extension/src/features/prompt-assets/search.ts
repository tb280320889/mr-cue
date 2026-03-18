import type { PromptAssetRecord } from '@mr-cue/shared';

interface ScoredRecord {
  record: PromptAssetRecord;
  score: number;
  index: number;
}

function normalizeQuery(query: string): string {
  return query.trim().toLowerCase();
}

function scoreField(value: string, query: string, baseWeight: number): number {
  const normalized = value.trim().toLowerCase();
  if (!normalized.includes(query)) {
    return 0;
  }

  if (normalized === query) {
    return baseWeight + 40;
  }

  if (normalized.startsWith(query)) {
    return baseWeight + 20;
  }

  return baseWeight;
}

function scoreRecord(record: PromptAssetRecord, query: string): number {
  const titleScore = scoreField(record.asset.title, query, 300);
  const triggerScore = scoreField(record.asset.trigger, query, 200);
  const tagScore = Math.max(...record.asset.tags.map((tag) => scoreField(tag, query, 100)), 0);

  return titleScore + triggerScore + tagScore;
}

export function searchAssets(records: PromptAssetRecord[], query: string): PromptAssetRecord[] {
  const normalizedQuery = normalizeQuery(query);

  if (!normalizedQuery) {
    return records;
  }

  const scoredRecords: ScoredRecord[] = records
    .map((record, index) => ({
      record,
      score: scoreRecord(record, normalizedQuery),
      index,
    }))
    .filter((entry) => entry.score > 0);

  scoredRecords.sort((left, right) => right.score - left.score || left.index - right.index);

  return scoredRecords.map((entry) => entry.record);
}

import {
  resolvePromptIdentity as resolvePromptIdentityFromShared,
  type PromptAsset,
  type PromptLaunchVersion,
} from '@mr-cue/shared';

import type { PromptIdentity, PromptVersionPreferenceMap } from './types';
import type { PromptVersionCorrectionSignal } from './storage';

export interface ResolveLaunchRecordInput {
  identity: PromptIdentity;
  preferredVersion: PromptLaunchVersion;
  officialRecord: PromptAsset | null;
  myCopyRecord: PromptAsset | null;
}

export interface ResolveLaunchRecordResult {
  record: PromptAsset | null;
  resolvedVersion: PromptLaunchVersion;
  correction: PromptVersionCorrectionSignal | null;
}

export function resolvePromptIdentity(asset: Pick<PromptAsset, 'id' | 'originOfficialId'>): PromptIdentity {
  return resolvePromptIdentityFromShared(asset);
}

export function resolvePreferredVersion(
  identity: PromptIdentity,
  prefs: PromptVersionPreferenceMap,
): PromptLaunchVersion {
  return prefs[identity] ?? 'official';
}

export function resolveLaunchRecord(input: ResolveLaunchRecordInput): ResolveLaunchRecordResult {
  const { identity, preferredVersion, officialRecord, myCopyRecord } = input;

  if (preferredVersion === 'my-copy') {
    if (myCopyRecord) {
      return {
        record: myCopyRecord,
        resolvedVersion: 'my-copy',
        correction: null,
      };
    }

    return {
      record: officialRecord,
      resolvedVersion: 'official',
      correction: {
        identity,
        from: 'my-copy',
        to: 'official',
        noticeType: 'missing-my-copy-fallback',
      },
    };
  }

  return {
    record: officialRecord,
    resolvedVersion: 'official',
    correction: null,
  };
}

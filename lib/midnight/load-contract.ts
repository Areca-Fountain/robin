'use client';

import type { ChainAttributes } from './credential';

export interface RobinLedgerState {
  receipts: {
    member(key: Uint8Array): boolean;
    lookup(key: Uint8Array): {
      issuer: Uint8Array;
      claim: bigint | number;
      minDays: bigint | number;
      positionHash: Uint8Array;
    };
  };
  issuers: {
    member(key: Uint8Array): boolean;
  };
  letters: {
    member(key: Uint8Array): boolean;
  };
  revoked: {
    member(key: Uint8Array): boolean;
  };
}

export interface RobinCompiledContractModule {
  Contract: unknown;
  pureCircuits: {
    issuerIdOf(secret: Uint8Array): Uint8Array;
    commitmentOf(attrs: ChainAttributes, salt: Uint8Array): Uint8Array;
  };
  ledger(stateData: unknown): RobinLedgerState;
}

const CONTRACT_NAME = 'robin_private';

const MISSING_HINT =
  'Midnight contract artifact not found (midnight/managed/robin_private). ' +
  'Compile it with the Compact compiler (inside WSL on Windows), then restart the dev server: ' +
  'cd midnight && compact compile robin_private.compact managed/robin_private';

let cached: Promise<RobinCompiledContractModule> | null = null;

export function loadRobinContractModule(): Promise<RobinCompiledContractModule> {
  if (!cached) {
    cached = (async () => {
      try {
        return (await import(
          `../../midnight/managed/${CONTRACT_NAME}/contract/index.js`
        )) as RobinCompiledContractModule;
      } catch (err) {
        cached = null;
        console.error('[midnight] could not load the compiled contract:', err);
        const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
        throw new Error(MISSING_HINT + detail);
      }
    })();
  }
  return cached;
}
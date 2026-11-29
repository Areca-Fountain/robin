'use client';
import { MIDNIGHT_NETWORK_ID } from './config';
import { httpClientProofProvider } from '@midnight-ntwrk/midnight-js-http-client-proof-provider';
import { indexerPublicDataProvider } from '@midnight-ntwrk/midnight-js-indexer-public-data-provider';
import { levelPrivateStateProvider } from '@midnight-ntwrk/midnight-js-level-private-state-provider';
import { FetchZkConfigProvider } from '@midnight-ntwrk/midnight-js-fetch-zk-config-provider';
import {
  createLedger9WalletProvider,
  createLedger9MidnightProvider,
} from '@midnight-ntwrk/midnight-js-types';
import type { ConnectedMidnightWallet } from './lace-connector';

const PW_KEY = 'robin-midnight-private-pw';

function bytesToHex(b: Uint8Array): string {
  let out = '';
  for (let i = 0; i < b.length; i++) out += b[i].toString(16).padStart(2, '0');
  return out;
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function getStoragePassword(): string {
  try {
    let pw = localStorage.getItem(PW_KEY);
    if (!pw || pw.length < 16) {
      const bytes = new Uint8Array(24);
      crypto.getRandomValues(bytes);
      pw = btoa(String.fromCharCode(...bytes));
      localStorage.setItem(PW_KEY, pw);
    }
    return pw;
  } catch {
    throw new Error('Browser storage is blocked; cannot create the private-state password.');
  }
}

async function submitDirectToNode(
  wallet: ConnectedMidnightWallet,
  bytes: Uint8Array
): Promise<string> {
  const { ApiPromise, WsProvider } = await import('@polkadot/api');

  const nodeURL = new URL(
    process.env.NEXT_PUBLIC_MIDNIGHT_NODE_URI || wallet.uris.substrateNodeUri
  );
  nodeURL.protocol = nodeURL.protocol === 'http:' ? 'ws:' : 'wss:';

  const api = await ApiPromise.create({
    provider: new WsProvider(nodeURL.toString()),
    noInitWarn: true,
  });
  try {
    const txPallet = api.tx as unknown as {
      midnight?: {
        sendMnTransaction(hex: string): { send(): Promise<{ toString(): string }> };
      };
    };
    const midnight = txPallet.midnight;
    if (!midnight?.sendMnTransaction) {
      throw new Error('This node has no midnight.sendMnTransaction call (wrong network?).');
    }
    const hash = await midnight.sendMnTransaction('0x' + bytesToHex(bytes)).send();
    console.log('[submitTx] node accepted the transaction into its pool:', hash.toString());
    return hash.toString();
  } catch (e) {
    console.error('[submitTx] node rejected the transaction (unredacted):', e);
    throw e;
  } finally {
    await api.disconnect().catch(() => {});
  }
}

interface SafeFetchFn {
  (...args: Parameters<typeof fetch>): ReturnType<typeof fetch>;
  fetch?: typeof fetch;
  fetchFunc?: typeof fetch;
}

export function buildBrowserMidnightProviders(wallet: ConnectedMidnightWallet) {
  const zkBaseUrl = `${window.location.origin}/midnight/managed/robin_private`;

  const privateStateProvider = levelPrivateStateProvider({
    privateStateStoreName: 'robin-midnight-private-state',
    accountId: wallet.coinPublicKey,
    privateStoragePasswordProvider: () => getStoragePassword(),
  } as never);

  const publicDataProvider = indexerPublicDataProvider(
    wallet.uris.indexerUri,
    wallet.uris.indexerWsUri
  );

  const safeFetch: SafeFetchFn = (...args: Parameters<typeof fetch>) =>
    window.fetch(...args);
  safeFetch.fetch = safeFetch;
  safeFetch.fetchFunc = safeFetch;

  const zkConfigProvider = new FetchZkConfigProvider(zkBaseUrl, safeFetch);

  const proofProvider = httpClientProofProvider(
    wallet.uris.proverServerUri,
    zkConfigProvider
  );

  const walletProvider = createLedger9WalletProvider({
    getCoinPublicKey: () => wallet.coinPublicKey as never,
    getEncryptionPublicKey: () => wallet.encryptionPublicKey as never,
    async balanceTx(tx) {
      try {
        const { tx: balancedHex } = await wallet.api.balanceUnsealedTransaction(
          bytesToHex(tx.serialize())
        );
        return hexToBytes(balancedHex);
      } catch (e) {
        console.error('[balanceTx] wallet refused / failed:', e);
        throw e;
      }
    },
  });

  const midnightProvider = createLedger9MidnightProvider(async (tx) => {
    const bytes = tx.serialize();
    const { Transaction } = await import('@midnight-ntwrk/ledger-v9');
    const txId = tx.deserialize({ v9: Transaction }).identifiers()[0];

    try {
      await wallet.api.submitTransaction(bytesToHex(bytes));
      return txId;
    } catch (e) {
      console.error('[submitTx] wallet refused / failed:', e);
      if (!/websocket/i.test(e instanceof Error ? e.message : String(e))) throw e;
      console.warn('[submitTx] wallet could not reach the node; submitting directly.');
      await submitDirectToNode(wallet, bytes);
      return txId;
    }
  });

  return {
    privateStateProvider,
    publicDataProvider,
    zkConfigProvider,
    proofProvider,
    walletProvider,
    midnightProvider,
    config: {
      networkId: MIDNIGHT_NETWORK_ID,
      ttlSeconds: 1800,
    },
  };
}
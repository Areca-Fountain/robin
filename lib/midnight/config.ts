export const MIDNIGHT_ENABLED =
  process.env.NEXT_PUBLIC_MIDNIGHT_ENABLED === 'true';

export const MIDNIGHT_NETWORK_ID =
  process.env.NEXT_PUBLIC_MIDNIGHT_NETWORK_ID || 'preprod';

export const MIDNIGHT_CONTRACT_ADDRESS =
  process.env.NEXT_PUBLIC_MIDNIGHT_CONTRACT_ADDRESS || '';

export interface MidnightServiceUris {
  indexerUri: string;
  indexerWsUri: string;
  proverServerUri: string;
  substrateNodeUri: string;
}

/**
 * Default Preprod endpoints for the BROWSER.
 *
 * The Blockfrost project id is a secret, so it is NOT read here (anything in this file is
 * bundled for the browser). Indexer reads go through our own server route
 * (/api/midnight-indexer), which adds MIDNIGHT_BLOCKFROST_KEY on the server.
 *
 * The connected wallet (Lace) supplies its own indexer/node URIs, which take priority.
 * The websocket and node URIs below are only fallbacks: set NEXT_PUBLIC_MIDNIGHT_INDEXER_WS_URI
 * / NEXT_PUBLIC_MIDNIGHT_NODE_URI to a public endpoint if you need them without a wallet.
 */
export function getDefaultMidnightUris(): MidnightServiceUris {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const wsOrigin = origin.replace(/^http/, 'ws');

  return {
    indexerUri:
      process.env.NEXT_PUBLIC_MIDNIGHT_INDEXER_URI || `${origin}/api/midnight-indexer`,
    indexerWsUri:
      process.env.NEXT_PUBLIC_MIDNIGHT_INDEXER_WS_URI || `${wsOrigin}/api/midnight-indexer/ws`,
    proverServerUri:
      process.env.NEXT_PUBLIC_MIDNIGHT_PROVER_URI || 'http://localhost:6300',
    substrateNodeUri: process.env.NEXT_PUBLIC_MIDNIGHT_NODE_URI || '',
  };
}

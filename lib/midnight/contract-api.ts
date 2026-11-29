'use client';

import {
  deployContract,
  findDeployedContract,
} from '@midnight-ntwrk/midnight-js-contracts';
import { CompiledContract } from '@midnight-ntwrk/compact-js';
import { MIDNIGHT_CONTRACT_ADDRESS } from './config';
import { buildBrowserMidnightProviders } from './providers';
import { loadRobinContractModule } from './load-contract';
import type { ConnectedMidnightWallet } from './lace-connector';
import {
  witnesses,
  adminPrivateState,
  companyPrivateState,
  emptyPrivateState,
  type RobinPrivateState,
} from '../../midnight/witnesses';
import {
  fromHex,
  toHex,
  toChainAttributes,
  type ChainAttributes,
  type CredentialPackage,
} from './credential';

const ADMIN_STATE_ID = 'robin-admin-state';
const COMPANY_STATE_ID = 'robin-company-state';
const EMPLOYEE_STATE_ID = 'robin-employee-state';

interface CallTxResult {
  public: { txId: string };
  private: { result: unknown };
}

interface RobinDeployedContract {
  callTx: {
    registerIssuer(issuerId: Uint8Array): Promise<CallTxResult>;
    issueLetter(attributes: ChainAttributes, salt: Uint8Array): Promise<CallTxResult>;
    revokeLetter(commitment: Uint8Array): Promise<CallTxResult>;
    proveVerifiedEmployment(
      attrs: ChainAttributes,
      salt: Uint8Array,
      nonce: Uint8Array
    ): Promise<CallTxResult>;
    proveMinTenure(
      attrs: ChainAttributes,
      salt: Uint8Array,
      nonce: Uint8Array,
      minDays: bigint
    ): Promise<CallTxResult>;
    provePosition(
      attrs: ChainAttributes,
      salt: Uint8Array,
      nonce: Uint8Array,
      positionHash: Uint8Array
    ): Promise<CallTxResult>;
  };
}

async function loadCompiledContract() {
  const contractModule = await loadRobinContractModule();

  return CompiledContract.make('robin_private', contractModule.Contract as never).pipe(
    CompiledContract.withWitnesses(witnesses as never),
    CompiledContract.withCompiledFileAssets('/midnight/managed/robin_private')
  );
}

/** Admin-only, one time: deploys the contract. adminSecret becomes the admin key. */
export async function deployRobinPrivate(
  wallet: ConnectedMidnightWallet,
  adminSecret: Uint8Array
): Promise<{ contractAddress: string; txId: string }> {
  const providers = buildBrowserMidnightProviders(wallet);
  const compiledContract = await loadCompiledContract();
  const state = adminPrivateState(adminSecret);

  const deployed = await deployContract(providers, {
    compiledContract,
    privateStateId: ADMIN_STATE_ID,
    initialPrivateState: state,
    args: [adminSecret],
  } as never);

  return {
    contractAddress: deployed.deployTxData.public.contractAddress,
    txId: deployed.deployTxData.public.txId,
  };
}

async function writePrivateState(
  provider: unknown,
  stateId: string,
  state: RobinPrivateState
) {
  const names = new Set<string>();
  for (let o = provider as object | null; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) {
    Object.getOwnPropertyNames(o).forEach((n) => names.add(n));
  }
  console.log('[privateStateProvider] methods:', [...names]);

  const record = provider as Record<string, unknown>;
  for (const m of ['set', 'setPrivateState', 'put', 'save']) {
    const fn = record[m];
    if (typeof fn === 'function') {
      await (fn as (id: string, s: RobinPrivateState) => Promise<void>).call(provider, stateId, state);
      return;
    }
  }
  console.warn(
    '[privateStateProvider] no write method found; relying on initialPrivateState.'
  );
}

async function join(
  wallet: ConnectedMidnightWallet,
  stateId: string,
  state: RobinPrivateState
): Promise<RobinDeployedContract> {
  if (!MIDNIGHT_CONTRACT_ADDRESS) {
    throw new Error(
      'NEXT_PUBLIC_MIDNIGHT_CONTRACT_ADDRESS is not set. Deploy the contract first.'
    );
  }
  const providers = buildBrowserMidnightProviders(wallet);
  await writePrivateState(providers.privateStateProvider, stateId, state);

  const compiledContract = await loadCompiledContract();
  const deployed = await findDeployedContract(providers, {
    compiledContract,
    contractAddress: MIDNIGHT_CONTRACT_ADDRESS,
    privateStateId: stateId,
    initialPrivateState: state,
  } as never);
  return deployed as unknown as RobinDeployedContract;
}

/** Admin: registers a verified company's issuerId. */
export async function callRegisterIssuer(
  wallet: ConnectedMidnightWallet,
  adminSecretHex: string,
  issuerIdHex: string
): Promise<string> {
  const deployed = await join(
    wallet,
    ADMIN_STATE_ID,
    adminPrivateState(fromHex(adminSecretHex))
  );
  const tx = await deployed.callTx.registerIssuer(fromHex(issuerIdHex));
  return tx.public.txId;
}

/** Company: registers a letter. Only the commitment goes on-chain. */
export async function callIssueLetter(
  wallet: ConnectedMidnightWallet,
  issuerSecretHex: string,
  attributes: ChainAttributes,
  saltHex: string
): Promise<{ txId: string; commitmentHex: string }> {
  const deployed = await join(
    wallet,
    COMPANY_STATE_ID,
    companyPrivateState(fromHex(issuerSecretHex))
  );
  const tx = await deployed.callTx.issueLetter(attributes, fromHex(saltHex));
  return {
    txId: tx.public.txId,
    commitmentHex: toHex(tx.private.result as Uint8Array),
  };
}

/** Company: revokes one of its own letters. */
export async function callRevokeLetter(
  wallet: ConnectedMidnightWallet,
  issuerSecretHex: string,
  commitmentHex: string
): Promise<string> {
  const deployed = await join(
    wallet,
    COMPANY_STATE_ID,
    companyPrivateState(fromHex(issuerSecretHex))
  );
  const tx = await deployed.callTx.revokeLetter(fromHex(commitmentHex));
  return tx.public.txId;
}

/** Employee: proves a claim from their credential file. */
export async function callProveClaim(
  wallet: ConnectedMidnightWallet,
  credential: CredentialPackage,
  nonceHex: string,
  claim:
    | { type: 'employment' }
    | { type: 'tenure'; minDays: number }
    | { type: 'position'; positionHashHex: string }
): Promise<string> {
  const deployed = await join(wallet, EMPLOYEE_STATE_ID, emptyPrivateState());
  const attrs = toChainAttributes(credential);
  const salt = fromHex(credential.salt);
  const nonce = fromHex(nonceHex);

  if (claim.type === 'employment') {
    const tx = await deployed.callTx.proveVerifiedEmployment(attrs, salt, nonce);
    return tx.public.txId;
  }
  if (claim.type === 'tenure') {
    const tx = await deployed.callTx.proveMinTenure(
      attrs,
      salt,
      nonce,
      BigInt(claim.minDays)
    );
    return tx.public.txId;
  }
  const tx = await deployed.callTx.provePosition(
    attrs,
    salt,
    nonce,
    fromHex(claim.positionHashHex)
  );
  return tx.public.txId;
}
import type * as __compactRuntime from '@midnight-ntwrk/compact-runtime';

export type Attributes = { nicHash: Uint8Array;
                           nameHash: Uint8Array;
                           positionHash: Uint8Array;
                           startDay: bigint;
                           endDay: bigint
                         };

export type Receipt = { issuer: Uint8Array;
                        claim: bigint;
                        minDays: bigint;
                        positionHash: Uint8Array
                      };

export type Witnesses<PS> = {
  issuerSecret(context: __compactRuntime.WitnessContext<Ledger, PS>): [PS, Uint8Array];
  adminSecret(context: __compactRuntime.WitnessContext<Ledger, PS>): [PS, Uint8Array];
}

export type ImpureCircuits<PS> = {
  registerIssuer(context: __compactRuntime.CircuitContext<PS>, id_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  removeIssuer(context: __compactRuntime.CircuitContext<PS>, id_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  issueLetter(context: __compactRuntime.CircuitContext<PS>,
              a_0: Attributes,
              salt_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, Uint8Array>>;
  revokeLetter(context: __compactRuntime.CircuitContext<PS>,
               commitment_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  proveVerifiedEmployment(context: __compactRuntime.CircuitContext<PS>,
                          a_0: Attributes,
                          salt_0: Uint8Array,
                          nonce_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  proveMinTenure(context: __compactRuntime.CircuitContext<PS>,
                 a_0: Attributes,
                 salt_0: Uint8Array,
                 nonce_0: Uint8Array,
                 minDays_0: bigint): Promise<__compactRuntime.CircuitResults<PS, []>>;
  provePosition(context: __compactRuntime.CircuitContext<PS>,
                a_0: Attributes,
                salt_0: Uint8Array,
                nonce_0: Uint8Array,
                positionHash_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
}

export type ProvableCircuits<PS> = {
  registerIssuer(context: __compactRuntime.CircuitContext<PS>, id_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  removeIssuer(context: __compactRuntime.CircuitContext<PS>, id_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  issueLetter(context: __compactRuntime.CircuitContext<PS>,
              a_0: Attributes,
              salt_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, Uint8Array>>;
  revokeLetter(context: __compactRuntime.CircuitContext<PS>,
               commitment_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  proveVerifiedEmployment(context: __compactRuntime.CircuitContext<PS>,
                          a_0: Attributes,
                          salt_0: Uint8Array,
                          nonce_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  proveMinTenure(context: __compactRuntime.CircuitContext<PS>,
                 a_0: Attributes,
                 salt_0: Uint8Array,
                 nonce_0: Uint8Array,
                 minDays_0: bigint): Promise<__compactRuntime.CircuitResults<PS, []>>;
  provePosition(context: __compactRuntime.CircuitContext<PS>,
                a_0: Attributes,
                salt_0: Uint8Array,
                nonce_0: Uint8Array,
                positionHash_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
}

export type PureCircuits = {
  commitmentOf(a_0: Attributes, salt_0: Uint8Array): Uint8Array;
  issuerIdOf(sk_0: Uint8Array): Uint8Array;
}

export type Circuits<PS> = {
  commitmentOf(context: __compactRuntime.CircuitContext<PS>,
               a_0: Attributes,
               salt_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, Uint8Array>>;
  issuerIdOf(context: __compactRuntime.CircuitContext<PS>, sk_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, Uint8Array>>;
  registerIssuer(context: __compactRuntime.CircuitContext<PS>, id_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  removeIssuer(context: __compactRuntime.CircuitContext<PS>, id_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  issueLetter(context: __compactRuntime.CircuitContext<PS>,
              a_0: Attributes,
              salt_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, Uint8Array>>;
  revokeLetter(context: __compactRuntime.CircuitContext<PS>,
               commitment_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  proveVerifiedEmployment(context: __compactRuntime.CircuitContext<PS>,
                          a_0: Attributes,
                          salt_0: Uint8Array,
                          nonce_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  proveMinTenure(context: __compactRuntime.CircuitContext<PS>,
                 a_0: Attributes,
                 salt_0: Uint8Array,
                 nonce_0: Uint8Array,
                 minDays_0: bigint): Promise<__compactRuntime.CircuitResults<PS, []>>;
  provePosition(context: __compactRuntime.CircuitContext<PS>,
                a_0: Attributes,
                salt_0: Uint8Array,
                nonce_0: Uint8Array,
                positionHash_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
}

export type Ledger = {
  readonly admin: Uint8Array;
  issuers: {
    isEmpty(): boolean;
    size(): bigint;
    member(elem_0: Uint8Array): boolean;
    [Symbol.iterator](): Iterator<Uint8Array>
  };
  letters: {
    isEmpty(): boolean;
    size(): bigint;
    member(key_0: Uint8Array): boolean;
    lookup(key_0: Uint8Array): Uint8Array;
    [Symbol.iterator](): Iterator<[Uint8Array, Uint8Array]>
  };
  revoked: {
    isEmpty(): boolean;
    size(): bigint;
    member(elem_0: Uint8Array): boolean;
    [Symbol.iterator](): Iterator<Uint8Array>
  };
  receipts: {
    isEmpty(): boolean;
    size(): bigint;
    member(key_0: Uint8Array): boolean;
    lookup(key_0: Uint8Array): Receipt;
    [Symbol.iterator](): Iterator<[Uint8Array, Receipt]>
  };
}

export declare class Contract<PS = any, W extends Witnesses<PS> = Witnesses<PS>> {
  witnesses: W;
  circuits: Circuits<PS>;
  impureCircuits: ImpureCircuits<PS>;
  provableCircuits: ProvableCircuits<PS>;
  constructor(witnesses: W);
  initialState(context: __compactRuntime.ConstructorContext<PS>,
               sk_0: Uint8Array): Promise<__compactRuntime.ConstructorResult<PS>>;
}

export declare function ledger(state: __compactRuntime.StateValue | __compactRuntime.ChargedState): Ledger;
export declare const pureCircuits: PureCircuits;
export declare const expectedVk: Record<string, string>;
export declare const circuitSignatures: __compactRuntime.CircuitSignatures;
export declare const declaredInterfaces: __compactRuntime.DeclaredInterfaces;

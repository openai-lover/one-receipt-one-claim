// Privacy Pools v2 SDK 1.0.2, MIT. See LICENSE-core-sdk and LICENSE-evm-sdk.

// packages/evm-sdk/src/services/contractInteractors/EvmPoolVaultChainAdapter.ts
import { decodeEventLog, encodeFunctionData } from "viem";

// packages/core-sdk/src/types/NoteStatus.ts
var NoteStatus = /* @__PURE__ */ ((NoteStatus2) => {
  NoteStatus2["INACTIVE"] = "INACTIVE";
  NoteStatus2["PENDING"] = "PENDING";
  NoteStatus2["ACTIVE"] = "ACTIVE";
  NoteStatus2["SPENT"] = "SPENT";
  NoteStatus2["EXIT_PENDING"] = "EXIT_PENDING";
  NoteStatus2["EXITED"] = "EXITED";
  NoteStatus2["REJECTED"] = "REJECTED";
  return NoteStatus2;
})(NoteStatus || {});

// packages/core-sdk/src/services/AbstractCryptoService.ts
import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import {
  bytesToHex,
  hexToBytes,
  managedNonce,
  randomBytes,
  utf8ToBytes
} from "@noble/ciphers/utils.js";
import { expand, extract, hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";

// packages/core-sdk/src/services/Groth16Prover.ts
import { groth16 } from "snarkjs";

// packages/core-sdk/src/services/MerkleService.ts
import { LeanIMT } from "@zk-kit/lean-imt";

// packages/core-sdk/src/services/PoseidonHashService.ts
import { buildPoseidon } from "circomlibjs";

// packages/core-sdk/src/services/NoteComputationService.ts
import { bytesToHex as bytesToHex2, hexToBytes as hexToBytes2, randomBytes as randomBytes2 } from "@noble/ciphers/utils.js";

// packages/core-sdk/src/services/KeystoreManager.ts
import { hexToBytes as hexToBytes3 } from "@noble/ciphers/utils.js";
import { x25519 } from "@noble/curves/ed25519.js";
import { secp256k1 } from "@noble/curves/secp256k1.js";

// packages/core-sdk/src/utils/PinoLogger.ts
import pino from "pino";

// packages/core-sdk/src/utils/BigInt.ts
var bigintToHex = (value) => {
  return `0x${value.toString(16).padStart(64, "0")}`;
};

// packages/core-sdk/src/utils/NoteDataCodec.ts
var EPHEMERAL_PUBKEY_BYTES = 32;
var EPHEMERAL_PUBKEY_HEX_CHARS = EPHEMERAL_PUBKEY_BYTES * 2;
function decodeNoteData(dataHex) {
  const hex = dataHex.slice(2);
  if (hex.length <= EPHEMERAL_PUBKEY_HEX_CHARS) {
    throw new Error(
      `Note data too short: expected more than ${EPHEMERAL_PUBKEY_BYTES} bytes, got ${hex.length / 2}`
    );
  }
  const ephemeralPubKey = `0x${hex.slice(0, EPHEMERAL_PUBKEY_HEX_CHARS)}`;
  const encryptedPayload = `0x${hex.slice(EPHEMERAL_PUBKEY_HEX_CHARS)}`;
  return { ephemeralPubKey, encryptedPayload };
}

// packages/core-sdk/src/constant/KeyDerivation.ts
var BN254_SCALAR_MODULUS = 21888242871839275222246405745257275088548364400416034343698204186575808495617n;

// packages/core-sdk/src/utils/Rlp.ts
import { bytesToHex as bytesToHex3, hexToBytes as hexToBytes4 } from "@noble/ciphers/utils.js";
import { RLP } from "@ethereumjs/rlp";

// packages/core-sdk/src/utils/IPFSContent.ts
import { bytesToHex as bytesToHex4 } from "@noble/ciphers/utils.js";
import { sha256 as sha2562 } from "@noble/hashes/sha2.js";
import { CID } from "multiformats/cid";

// packages/core-sdk/src/utils/AtRestSealing.ts
import { xchacha20poly1305 as xchacha20poly13052 } from "@noble/ciphers/chacha.js";
import {
  bytesToHex as bytesToHex5,
  hexToBytes as hexToBytes5,
  managedNonce as managedNonce2,
  randomBytes as randomBytes3,
  utf8ToBytes as utf8ToBytes2
} from "@noble/ciphers/utils.js";
import { scryptAsync } from "@noble/hashes/scrypt.js";
var AT_REST_ENVELOPE_AAD = utf8ToBytes2(
  `ppv2-at-rest-envelope|v${ENCRYPTED_STORAGE_VERSION}`
);

// packages/core-sdk/src/services/poolSessions/PoolSessionReshieldCrosschain.ts
var RELAYER_CAPS_TTL_MS = 5 * 6e4;
var ESTIMATE_PROBE_CALLDATA = "0xd3f0f1de" + "00".repeat(64);

// packages/core-sdk/src/services/aspDataProviders/HttpASPDataProvider.ts
import { bytesToHex as bytesToHex6 } from "@noble/ciphers/utils.js";

// packages/core-sdk/src/services/storage/EncryptedStorageService.ts
import { bytesToHex as bytesToHex7, hexToBytes as hexToBytes6, randomBytes as randomBytes4, utf8ToBytes as utf8ToBytes3 } from "@noble/ciphers/utils.js";

// packages/core-sdk/src/services/circuitArtifacts/IpfsCircuitArtifacts.ts
import { bytesToHex as bytesToHex8 } from "@noble/ciphers/utils.js";
import { sha256 as sha2563 } from "@noble/hashes/sha2.js";
import { z } from "zod";

// packages/core-sdk/src/services/points/pointsTrees.ts
import { LeanIMT as LeanIMT2 } from "@zk-kit/lean-imt";

// packages/core-sdk/src/errors/ContractInteractor.ts
var ContractInteractorBaseError = class extends Error {
  /** @param reason - Short description of the error. */
  constructor(reason) {
    super(reason);
    this.name = "ContractInteractorBaseError";
  }
};
var ContractCallError = class extends ContractInteractorBaseError {
  /** @param reason - Short description (e.g. "execution reverted"). */
  constructor(reason) {
    super(`Contract call failed: ${reason}`);
    this.name = "ContractCallError";
  }
};
var InvalidInteractorAddress = class extends ContractInteractorBaseError {
  /** @param reason - Validation failure detail. */
  constructor(reason) {
    super(`Invalid contract address: ${reason}`);
    this.name = "InvalidInteractorAddress";
  }
};
var InvalidContractResult = class extends ContractInteractorBaseError {
  /** @param reason - Validation failure detail. */
  constructor(reason) {
    super(`Invalid contract result: ${reason}`);
    this.name = "InvalidContractResult";
  }
};
var WalletNotAvailable = class extends ContractInteractorBaseError {
  /** @param reason - Description of which interactor needs the wallet. */
  constructor(reason) {
    super(`Wallet not available: ${reason}`);
    this.name = "WalletNotAvailable";
  }
};

// packages/core-sdk/src/errors/Yield.ts
var YieldSessionBaseError = class extends Error {
  /** @param reason - Short description of the error. */
  constructor(reason) {
    super(reason);
    this.name = "YieldSessionBaseError";
  }
};
var InvalidYieldAddress = class extends YieldSessionBaseError {
  /** @param reason - Which address was zero. */
  constructor(reason) {
    super(`Invalid yield address: ${reason}`);
    this.name = "InvalidYieldAddress";
  }
};

// packages/core-sdk/src/schemas/common.ts
import { z as z2 } from "zod";
var HexSchema = z2.string().regex(/^0x[0-9a-fA-F]+$/, "Must represent a valid hexadecimal integer value with 0x prefix").refine(
  (value) => {
    try {
      const hexValue = value.slice(2);
      if (hexValue.length === 0) return false;
      BigInt(value);
      return true;
    } catch {
      return false;
    }
  },
  {
    message: "Must represent a valid hexadecimal bigint value with 0x prefix"
  }
).transform((value) => value);
var NoteAddressHashSchema = HexSchema.refine((val) => val.slice(2).length === 64, {
  message: "Note address hash must be a 32-byte hash (64 hex chars)"
});
var DepositSecretSchema = HexSchema.refine((val) => val.slice(2).length === 64, {
  message: "Deposit secret must be a 32-byte secret (64 hex chars)"
});
var AddressSchema = HexSchema.refine((val) => val.slice(2).length === 40, {
  message: "Must be a 20-byte Ethereum address (40 hex chars)"
});
var TokenIdFieldSchema = HexSchema.refine((val) => val.slice(2).length <= 40, {
  message: "Must be at most a 20-byte field value (40 hex chars)"
});
var BigIntSchema = z2.bigint().refine((value) => value >= 0, {
  message: "Must be a positive integer"
});
var BooleanSchema = z2.boolean();
var DecimalRepresentationToHexSchema = z2.union([z2.string(), z2.number()]).transform((value, ctx) => {
  if (value === "") {
    ctx.addIssue({
      code: z2.ZodIssueCode.custom,
      message: "Value must not be an empty string"
    });
    return z2.NEVER;
  }
  if (typeof value === "number" && !Number.isSafeInteger(value)) {
    ctx.addIssue({
      code: z2.ZodIssueCode.custom,
      message: "Number exceeds safe-integer range; send large values as a string"
    });
    return z2.NEVER;
  }
  try {
    const big = BigInt(value);
    if (big < 0n) {
      ctx.addIssue({
        code: z2.ZodIssueCode.custom,
        message: "Value must be non-negative"
      });
      return z2.NEVER;
    }
    return bigintToHex(big);
  } catch {
    ctx.addIssue({
      code: z2.ZodIssueCode.custom,
      message: "Value must be a decimal string, hex string, or non-negative number"
    });
    return z2.NEVER;
  }
});

// packages/core-sdk/src/schemas/CryptoService.ts
import { hexToBytes as hexToBytes7 } from "@noble/ciphers/utils.js";

// packages/core-sdk/src/constant/CryptoService.ts
var NONCE_BYTES = 24;
var GENERATED_TAG_BYTES = 16;
var KEY_BYTES = 32;

// packages/core-sdk/src/constant/ProofService.ts
var MIN_INPUTS = 1;
var MAX_INPUTS = 5;
var MIN_OUTPUTS = 1;
var MAX_OUTPUTS = 5;

// packages/core-sdk/src/constant/BatchWithdraw.ts
var MAX_BATCH = 10;

// packages/core-sdk/src/constant/CircuitArtifacts.ts
var DEFAULT_IPFS_GATEWAY_URLS = Object.freeze(["https://ipfs.io/ipfs"]);

// packages/core-sdk/src/constant/WitnessPreparationService.ts
var KEYSTORE_MAX_DEPTH = 18;
var STATE_MAX_DEPTH = 22;

// packages/core-sdk/src/constant/NoteManager.ts
var VALID_STATUS_TRANSITIONS = {
  ["INACTIVE" /* INACTIVE */]: /* @__PURE__ */ new Set([
    "INACTIVE" /* INACTIVE */,
    "PENDING" /* PENDING */,
    "EXIT_PENDING" /* EXIT_PENDING */,
    "EXITED" /* EXITED */
  ]),
  ["PENDING" /* PENDING */]: /* @__PURE__ */ new Set([
    "PENDING" /* PENDING */,
    "ACTIVE" /* ACTIVE */,
    "EXIT_PENDING" /* EXIT_PENDING */,
    "EXITED" /* EXITED */,
    "REJECTED" /* REJECTED */
  ]),
  ["ACTIVE" /* ACTIVE */]: /* @__PURE__ */ new Set([
    "ACTIVE" /* ACTIVE */,
    "SPENT" /* SPENT */,
    "EXIT_PENDING" /* EXIT_PENDING */,
    "EXITED" /* EXITED */,
    "REJECTED" /* REJECTED */
  ]),
  ["SPENT" /* SPENT */]: /* @__PURE__ */ new Set(["SPENT" /* SPENT */]),
  /**
   * The only exit state with a way back, and it needs every one of these edges.
   *
   * `EXITED` is the settled outcome, written once the chain's own ragequit event
   * for this note is final. `ACTIVE` is the reorg path: a mined exit that the
   * canonical chain drops leaves a note the user still owns, and without this
   * edge it would be stranded in a state nothing can spend — the very shape of
   * failure this state exists to avoid. `SPENT` covers the case where the exit
   * was dropped and the note was then consumed by an ordinary transact instead.
   */
  ["EXIT_PENDING" /* EXIT_PENDING */]: /* @__PURE__ */ new Set([
    "EXIT_PENDING" /* EXIT_PENDING */,
    "EXITED" /* EXITED */,
    "ACTIVE" /* ACTIVE */,
    "SPENT" /* SPENT */
  ]),
  ["EXITED" /* EXITED */]: /* @__PURE__ */ new Set(["EXITED" /* EXITED */]),
  ["REJECTED" /* REJECTED */]: /* @__PURE__ */ new Set([
    "REJECTED" /* REJECTED */,
    "ACTIVE" /* ACTIVE */,
    "SPENT" /* SPENT */,
    "EXIT_PENDING" /* EXIT_PENDING */,
    "EXITED" /* EXITED */
  ])
};

// packages/core-sdk/src/constant/NoteDiscoveryService.ts
var CATCH_ALL_TAG = `0x${"00".repeat(32)}`;

// packages/core-sdk/src/constant/NoteComputationService.ts
var NOTE_PAYLOAD_VERSION = 2;
var NOTE_PAYLOAD_VERSION_HEX = "0x02";
var KIND_BLIND = 2;
var KIND_BLIND_HEX = "0x02";

// packages/core-sdk/src/constant/PaymentRequest.ts
var DEFAULT_REQUEST_EXPIRY_MS = 7 * 24 * 60 * 60 * 1e3;
var SCAN_EXPIRY_GRACE_MS = 24 * 60 * 60 * 1e3;

// packages/core-sdk/src/constant/PoolSession.ts
var EMPTY_NOTE_DATA = {
  hint: "0x" + "00".repeat(32),
  data: "0x"
};

// packages/core-sdk/src/constant/EncryptedStorage.ts
var ENCRYPTED_STORAGE_VERSION = 1;
var DEFAULT_AT_REST_SCRYPT_PARAMS = {
  N: 1 << 17,
  r: 8,
  p: 1,
  dkLen: KEY_BYTES
};

// packages/core-sdk/src/constant/common.ts
var EMPTY_ADDRESS = "0x0000000000000000000000000000000000000000";
var SDK_FEATURES = Object.freeze({
  /**
   * `prepareRageQuit` accepts `allowUnconfirmedExit`, letting a caller retry an
   * exit for a note whose `EXITED` status it could not corroborate on chain.
   * Without it, such a note cannot be exited at all and surfacing it in a UI
   * produces an action that always throws.
   */
  allowUnconfirmedExit: true,
  /**
   * Note status can be `EXIT_PENDING`: a ragequit that is mined but not settled.
   *
   * A consumer that writes this status against an older build gets
   * `InvalidStatusTransitionError`, because the transition table there has no
   * such state — so the write FAILS LOUDLY on a path where the exit already
   * succeeded on chain. Check this flag before writing it.
   */
  provisionalExitStatus: true
});

// packages/core-sdk/src/constant/Points.ts
var POINTS_COHORT_EDGE_SENTINEL = 1n << 47n;
var POINTS_MAX_TOKEN_ID = 1n << 160n;

// packages/core-sdk/src/schemas/CryptoService.ts
var SecretSchema = HexSchema.superRefine((val, ctx) => {
  if (val.length !== 66) {
    ctx.addIssue({
      code: "custom",
      message: `Secret must be 32 bytes (66 hex chars including 0x), got ${val.length}`
    });
  }
});
var CiphertextSchema = HexSchema.superRefine((val, ctx) => {
  const hex = val.slice(2);
  const bytes = hexToBytes7(hex);
  if (bytes.length < NONCE_BYTES + GENERATED_TAG_BYTES) {
    ctx.addIssue({
      code: "custom",
      message: "too short (missing nonce or tag)"
    });
  }
});
var ViewingPrivateKeySchema = HexSchema.transform((val) => {
  const hex = val.slice(2);
  return hexToBytes7(hex);
}).superRefine((bytes, ctx) => {
  if (bytes.length !== 32) {
    ctx.addIssue({
      code: "custom",
      message: `must be 32 bytes, got ${bytes.length}`
    });
  }
});
var PublicKeySchema = HexSchema.transform((val) => {
  const hex = val.slice(2);
  return hexToBytes7(hex);
}).superRefine((bytes, ctx) => {
  if (bytes.length !== 32) {
    ctx.addIssue({
      code: "custom",
      message: `must be 32 bytes, got ${bytes.length}`
    });
    return;
  }
  if (bytes.every((byte) => byte === 0)) {
    ctx.addIssue({
      code: "custom",
      message: "X25519 public key must not be the all-zero point"
    });
  }
});
var StellarPublicKeySchema = HexSchema.transform((val) => {
  const hex = val.slice(2);
  return hexToBytes7(hex);
}).superRefine((bytes, ctx) => {
  if (bytes.length !== 32) {
    ctx.addIssue({
      code: "custom",
      message: `must be 32 bytes, got ${bytes.length}`
    });
    return;
  }
  if (bytes.every((byte) => byte === 0)) {
    ctx.addIssue({
      code: "custom",
      message: "X25519 public key must not be the all-zero point"
    });
  }
});

// packages/core-sdk/src/schemas/HashService.ts
import { z as z3 } from "zod";
var HashInputSchema = z3.array(HexSchema).min(1, "At least one input is required");

// packages/core-sdk/src/schemas/MerkleService.ts
import { z as z4 } from "zod";
var MAX_LEAVES = 2 ** STATE_MAX_DEPTH;
var LeavesSchema = z4.array(HexSchema).min(1, "At least one leaf is required").max(MAX_LEAVES, `At most ${MAX_LEAVES} leaves are allowed`);
var MerkleProofSchema = z4.object(
  {
    leaf: HexSchema,
    root: HexSchema,
    siblings: z4.array(HexSchema).max(STATE_MAX_DEPTH, `A proof has at most ${STATE_MAX_DEPTH} siblings`),
    index: z4.number().gte(0)
  },
  "Must be a valid Merkle proof"
);

// packages/core-sdk/src/schemas/NoteManager.ts
import { z as z5 } from "zod";
function makeBaseNoteSchema(addressSchema) {
  return z5.object({
    noteAddressHash: NoteAddressHashSchema,
    commitment: HexSchema,
    value: HexSchema,
    tokenId: addressSchema,
    label: HexSchema,
    status: z5.enum(NoteStatus)
  });
}
function makePendingNoteSchema(addressSchema) {
  return makeBaseNoteSchema(addressSchema).extend({
    ownerAddress: addressSchema,
    noteSecret: HexSchema,
    isOwned: z5.boolean(),
    depositSecret: HexSchema.optional()
  });
}
function makeNoteSchema(addressSchema) {
  return makePendingNoteSchema(addressSchema).extend({
    createdAtBlock: HexSchema,
    spentAtBlock: HexSchema.nullable(),
    txHash: HexSchema
  });
}
var BaseNoteSchema = makeBaseNoteSchema(AddressSchema);
var PendingNoteSchema = makePendingNoteSchema(AddressSchema);
var NoteSchema = makeNoteSchema(AddressSchema);

// packages/core-sdk/src/schemas/NoteStorageAdapter.ts
import z6 from "zod";
var NoteManagerStateSchema = z6.object({
  notes: z6.array(NoteSchema),
  syncCursor: HexSchema
});

// packages/core-sdk/src/schemas/ProofService.ts
import { z as z7 } from "zod";
var TransactDimensionsSchema = z7.object({
  nInputs: z7.number().int().min(MIN_INPUTS).max(MAX_INPUTS),
  mOutputs: z7.number().int().min(MIN_OUTPUTS).max(MAX_OUTPUTS)
});
var CircuitInputsSchema = z7.record(z7.string(), z7.unknown()).refine((obj) => Object.keys(obj).length > 0, "Witness must not be empty");
var NumericStringSchema = z7.string().regex(/^[0-9]+$/, "Must be a valid numeric string");
var Groth16ProofSchema = z7.object({
  pi_a: z7.array(NumericStringSchema),
  pi_b: z7.array(z7.array(NumericStringSchema)),
  pi_c: z7.array(NumericStringSchema),
  protocol: z7.string(),
  curve: z7.string()
});
var Groth16PublicSignalsSchema = z7.array(NumericStringSchema);
var ProofSchema = z7.object({
  pi_a: z7.array(HexSchema),
  pi_b: z7.array(z7.array(HexSchema)),
  pi_c: z7.array(HexSchema),
  protocol: z7.string(),
  curve: z7.string()
});
var ProofResultSchema = z7.object({
  proof: ProofSchema,
  publicSignals: z7.array(HexSchema)
});

// packages/core-sdk/src/schemas/WitnessPreparationService.ts
import { z as z8 } from "zod";
var OutputNoteParamsSchema = z8.object({
  noteAddressHash: NoteAddressHashSchema,
  value: HexSchema,
  label: HexSchema
});
var BuildDepositWitnessInputsSchema = z8.object({
  noteAddressHash: NoteAddressHashSchema,
  tokenId: HexSchema,
  value: HexSchema,
  context: HexSchema,
  depositSecret: DepositSecretSchema
});
function makeBuildTransactWitnessInputsSchema(addressSchema) {
  return z8.object({
    inputNotes: z8.array(makeNoteSchema(addressSchema)).min(1, "At least one input note is required"),
    changeNotes: z8.array(makePendingNoteSchema(addressSchema)).min(1, "At least one change note is required"),
    recipientNotes: z8.array(makePendingNoteSchema(addressSchema)).optional(),
    ownerAddress: HexSchema,
    privateNullifyingKey: HexSchema,
    privateRevocableKey: HexSchema,
    tokenId: HexSchema,
    amountOut: HexSchema,
    tokenIdOut: HexSchema,
    context: HexSchema,
    stateLeaves: z8.array(HexSchema).min(1, "At least one state leaf is required"),
    keystoreLeaves: z8.array(HexSchema),
    aspLeaves: z8.array(HexSchema).min(1, "At least one ASP leaf is required"),
    pendingKeystoreRegistration: z8.boolean().optional()
  }).refine(({ amountOut, tokenIdOut }) => BigInt(amountOut) !== 0n || BigInt(tokenIdOut) === 0n, {
    message: "tokenIdOut must be zero address when amountOut is zero (internal transfer)",
    path: ["tokenIdOut"]
  }).refine(
    ({ keystoreLeaves, pendingKeystoreRegistration }) => keystoreLeaves.length >= 1 || pendingKeystoreRegistration === true,
    {
      message: "At least one keystore leaf is required",
      path: ["keystoreLeaves"]
    }
  );
}
var BuildTransactWitnessInputsSchema = makeBuildTransactWitnessInputsSchema(AddressSchema);
function makeBuildRagequitWitnessInputsSchema(addressSchema) {
  return z8.object({
    note: makeNoteSchema(addressSchema),
    ownerAddress: HexSchema,
    privateNullifyingKey: HexSchema,
    privateRevocableKey: HexSchema,
    tokenId: HexSchema,
    label: HexSchema,
    keystoreLeaves: z8.array(HexSchema).min(1, "At least one keystore leaf is required")
  });
}
var BuildRagequitWitnessInputsSchema = makeBuildRagequitWitnessInputsSchema(AddressSchema);

// packages/core-sdk/src/schemas/KeystoreManager.ts
import { z as z9 } from "zod";
var KeystoreManagerConfigSchema = z9.object({
  privateNullifyingKey: SecretSchema,
  privateRevocableKey: SecretSchema,
  viewingPrivateKey: SecretSchema,
  viewingPublicKey: HexSchema,
  revocableKeyIndex: HexSchema,
  curve: z9.enum(["x25519", "secp256k1"]).optional()
});

// packages/core-sdk/src/schemas/DataService.ts
import { z as z10 } from "zod";
var TxHashSchema = z10.string().regex(
  /^0x[0-9a-fA-F]{64}$/,
  "Must be a valid 32-byte hex-encoded transaction hash with 0x prefix"
).transform((value) => value);

// packages/core-sdk/src/schemas/ContractInteractor.ts
import { z as z11 } from "zod";
var MAX_KEYSTORE_LEAF_INDEX = 2 ** KEYSTORE_MAX_DEPTH;
var MAX_STATE_LEAF_INDEX = 2 ** STATE_MAX_DEPTH;
var ContractInteractorConfigSchema = z11.object({
  contractAddress: AddressSchema
});
function makeAllowanceArgsSchema(addressSchema) {
  return z11.object({
    token: addressSchema,
    owner: addressSchema,
    spender: addressSchema
  });
}
var AllowanceArgsSchema = makeAllowanceArgsSchema(AddressSchema);
var AssetConfigSchema = z11.object({
  enabled: BooleanSchema,
  minAmount: BigIntSchema,
  vettingFeeBPS: BigIntSchema,
  maxRelayFee: BigIntSchema
});
var KeystoreEventLogArgsSchema = z11.object({
  _leafIndex: z11.bigint().nonnegative("Leaf index must be non-negative").refine((v) => v < BigInt(MAX_KEYSTORE_LEAF_INDEX), {
    message: `Leaf index exceeds keystore tree capacity (${MAX_KEYSTORE_LEAF_INDEX})`
  }).transform((v) => Number(v)),
  _newLeaf: z11.bigint().nonnegative("Leaf value must be non-negative")
});
var KeystoreAuthEventLogArgsSchema = z11.object({
  _account: AddressSchema,
  _authDigest: z11.bigint().nonnegative("authDigest must be non-negative")
});
var LeavesInsertedEventArgsSchema = z11.object({
  _newLeaves: z11.array(z11.bigint().nonnegative("Leaf value must be non-negative")),
  _startIndex: z11.bigint().nonnegative("Start index must be non-negative").refine((v) => v < BigInt(MAX_STATE_LEAF_INDEX), {
    message: `Start index exceeds state tree capacity (${MAX_STATE_LEAF_INDEX})`
  }).transform((v) => Number(v))
});
var NoteDataSchema = z11.object({
  hint: HexSchema,
  data: HexSchema
});
var RagequitEventArgsSchema = z11.object({
  ragequitter: AddressSchema,
  asset: AddressSchema,
  commitment: z11.bigint().nonnegative("Commitment must be non-negative"),
  nullifierHash: z11.bigint().nonnegative("Nullifier hash must be non-negative"),
  label: z11.bigint().nonnegative("Label must be non-negative")
});
var DepositedEventArgsSchema = z11.object({
  outputCommitment: z11.bigint().nonnegative("Output commitment must be non-negative"),
  asset: AddressSchema,
  depositedValue: z11.bigint().nonnegative("Deposited value must be non-negative"),
  caller: AddressSchema
});
var TransactedEventArgsSchema = z11.object({
  outputCommitments: z11.array(z11.bigint().nonnegative("Output commitment must be non-negative")),
  nullifierHashes: z11.array(z11.bigint().nonnegative("Nullifier hash must be non-negative")),
  asset: AddressSchema,
  withdrawnValue: z11.bigint().nonnegative("Withdrawn value must be non-negative"),
  caller: AddressSchema
});

// packages/core-sdk/src/schemas/NoteComputationService.ts
import { z as z12 } from "zod";
var BlindNoteRlpSchema = z12.array(z12.string()).refine((items) => items.length === 6, {
  message: "blind kind expects 4 fields"
}).refine((items) => items[0] === NOTE_PAYLOAD_VERSION_HEX, {
  message: `expected NotePayload version ${NOTE_PAYLOAD_VERSION}`
}).refine((items) => items[1] === KIND_BLIND_HEX, {
  message: `expected kind ${KIND_BLIND} (blind)`
}).transform(
  (items) => ({
    noteAddressHash: items[2],
    value: items[3],
    tokenId: items[4],
    label: items[5]
  })
);

// packages/core-sdk/src/schemas/PoolSessionDeposit.ts
import { z as z13 } from "zod";
function makePoolSessionDepositSchemas(addressSchema) {
  const poolSessionDepositConfigSchema = z13.object({
    ownerAddress: addressSchema
  });
  const depositParamsSchema = z13.object({
    tokenId: addressSchema,
    value: HexSchema
  });
  const depositForDiscoveryDataSchema = z13.union([
    z13.object({
      evmAddress: addressSchema,
      noteSecret: HexSchema.optional(),
      allowOutOfBandFallback: z13.boolean().optional(),
      publicViewingKey: z13.never().optional(),
      noteAddressHash: z13.never().optional()
    }),
    z13.object({
      publicViewingKey: HexSchema,
      noteAddressHash: NoteAddressHashSchema,
      noteSecret: HexSchema,
      evmAddress: z13.never().optional()
    })
  ]);
  const noteDataPayloadSchema = z13.object({ hint: HexSchema, data: HexSchema });
  const noteDataSchema = z13.union([
    noteDataPayloadSchema,
    z13.custom(
      (value) => typeof value === "function" && Object.prototype.toString.call(value) !== "[object AsyncFunction]",
      {
        message: "noteData must be { hint, data } or a synchronous builder function. Async builders are not supported"
      }
    )
  ]);
  const depositForRecipientSchema = z13.object({
    discoveryData: z13.never().optional(),
    noteAddressHash: NoteAddressHashSchema,
    noteData: noteDataSchema.optional(),
    depositSecret: HexSchema.optional()
  }).or(
    z13.object({
      noteAddressHash: z13.never().optional(),
      discoveryData: depositForDiscoveryDataSchema,
      noteData: z13.never().optional(),
      depositSecret: z13.never().optional()
    })
  );
  const depositForParamsSchema = depositParamsSchema.and(depositForRecipientSchema);
  return {
    poolSessionDepositConfigSchema,
    depositParamsSchema,
    depositForDiscoveryDataSchema,
    depositForRecipientSchema,
    depositForParamsSchema,
    noteDataPayloadSchema
  };
}
var evmPoolSessionDepositSchemas = makePoolSessionDepositSchemas(AddressSchema);
var PoolSessionDepositConfigSchema = evmPoolSessionDepositSchemas.poolSessionDepositConfigSchema;
var DepositParamsSchema = evmPoolSessionDepositSchemas.depositParamsSchema;
var DepositForRecipientSchema = evmPoolSessionDepositSchemas.depositForRecipientSchema;
var DepositForParamsSchema = evmPoolSessionDepositSchemas.depositForParamsSchema;

// packages/core-sdk/src/schemas/PoolSessionSwapDeposit.ts
import { z as z14 } from "zod";
function makeSwapAndDepositParamsSchema(addressSchema) {
  const { depositForRecipientSchema } = makePoolSessionDepositSchemas(addressSchema);
  return z14.object({
    fromChainId: z14.number().int().positive(),
    inputToken: addressSchema,
    depositToken: addressSchema,
    depositAmount: HexSchema,
    fallbackAddress: addressSchema.optional(),
    recipient: depositForRecipientSchema.optional()
  });
}
var SwapAndDepositParamsSchema = makeSwapAndDepositParamsSchema(AddressSchema);

// packages/core-sdk/src/schemas/ASPClient.ts
import { z as z15 } from "zod";
var ASPClientConfigSchema = z15.object({
  providers: z15.array(z15.any()).min(1, "At least one provider is required")
});
var ASPPublicKeyResponseSchema = z15.object({
  publicKey: PublicKeySchema
});
var ASPCipherTextPayloadSchema = z15.object({
  noteAddressHash: NoteAddressHashSchema,
  tokenId: AddressSchema,
  value: HexSchema,
  depositSecret: DepositSecretSchema,
  metadata: HexSchema
});
var IPFSLeavesPayloadSchema = z15.object({
  leaves: z15.array(DecimalRepresentationToHexSchema)
});
var HttpASPDataProviderConfigSchema = z15.object({
  aspUrl: z15.url("Must be a valid URL").refine((url) => url.startsWith("http://") || url.startsWith("https://"), {
    message: "URL must use http or https protocol"
  }),
  chainId: z15.number().int().positive("Chain ID must be a positive integer"),
  entrypointAddress: z15.string().min(1, "entrypointAddress must not be empty")
});
var LabelStatusSchema = z15.object({
  status: z15.enum(["pending", "approved", "rejected", "poi_required", "unknown"]),
  timestamp: z15.number().int().nonnegative().optional()
});

// packages/core-sdk/src/schemas/EventSnapshot.ts
import { z as z16 } from "zod";
function tolerantField(schema) {
  return schema.nullable().catch(null);
}
var SnapshotDepositSchema = z16.object({
  txHash: HexSchema,
  logIndex: z16.number().int().nonnegative(),
  depositAddress: AddressSchema,
  outputCommitment: DecimalRepresentationToHexSchema,
  depositedValue: DecimalRepresentationToHexSchema,
  fee: DecimalRepresentationToHexSchema,
  blockNumber: DecimalRepresentationToHexSchema,
  blockTimestamp: z16.string(),
  asset: AddressSchema
});
var SnapshotTransactSchema = z16.object({
  txHash: HexSchema,
  logIndex: z16.number().int().nonnegative(),
  outputCommitments: z16.array(DecimalRepresentationToHexSchema),
  nullifierHashes: z16.array(DecimalRepresentationToHexSchema),
  caller: AddressSchema,
  withdrawnValue: DecimalRepresentationToHexSchema,
  encryptedPayload: HexSchema.nullable(),
  blockNumber: DecimalRepresentationToHexSchema,
  blockTimestamp: z16.string(),
  asset: AddressSchema
});
var SnapshotRagequitSchema = z16.object({
  txHash: HexSchema,
  logIndex: z16.number().int().nonnegative(),
  ragequitter: AddressSchema,
  withdrawnValue: DecimalRepresentationToHexSchema,
  commitment: DecimalRepresentationToHexSchema,
  nullifierHash: DecimalRepresentationToHexSchema,
  label: DecimalRepresentationToHexSchema,
  blockNumber: DecimalRepresentationToHexSchema,
  blockTimestamp: z16.string(),
  asset: AddressSchema
});
var TolerantSnapshotDepositSchema = SnapshotDepositSchema.extend({
  txHash: tolerantField(HexSchema),
  logIndex: tolerantField(z16.number().int().nonnegative()),
  depositAddress: tolerantField(AddressSchema),
  depositedValue: tolerantField(DecimalRepresentationToHexSchema),
  fee: tolerantField(DecimalRepresentationToHexSchema),
  blockNumber: tolerantField(DecimalRepresentationToHexSchema),
  blockTimestamp: tolerantField(z16.string()),
  asset: tolerantField(AddressSchema)
});
var TolerantSnapshotTransactSchema = SnapshotTransactSchema.extend({
  txHash: tolerantField(HexSchema),
  logIndex: tolerantField(z16.number().int().nonnegative()),
  caller: tolerantField(AddressSchema),
  withdrawnValue: tolerantField(DecimalRepresentationToHexSchema),
  encryptedPayload: tolerantField(HexSchema),
  blockNumber: tolerantField(DecimalRepresentationToHexSchema),
  blockTimestamp: tolerantField(z16.string()),
  asset: tolerantField(AddressSchema)
});
var TolerantSnapshotRagequitSchema = SnapshotRagequitSchema.extend({
  txHash: tolerantField(HexSchema),
  logIndex: tolerantField(z16.number().int().nonnegative()),
  ragequitter: tolerantField(AddressSchema),
  withdrawnValue: tolerantField(DecimalRepresentationToHexSchema),
  nullifierHash: tolerantField(DecimalRepresentationToHexSchema),
  label: tolerantField(DecimalRepresentationToHexSchema),
  // NOT tolerant, unlike its siblings. `blockNumber` became load-bearing when
  // ragequit rows stopped being applied on trust: corroboration reads the chain
  // AT this block, so a row without one can never be confirmed. Degrading it to
  // null would keep the row, credit the ASP with full coverage, and leave a
  // genuine exit permanently uncorroborable and silently so. Dropping the row
  // instead narrows coverage, which is what makes the chain rescan that range.
  blockNumber: DecimalRepresentationToHexSchema,
  blockTimestamp: tolerantField(z16.string()),
  asset: tolerantField(AddressSchema)
});
var SnapshotLeafSchema = z16.object({
  leaf: DecimalRepresentationToHexSchema,
  leafIndex: DecimalRepresentationToHexSchema,
  root: DecimalRepresentationToHexSchema,
  blockNumber: DecimalRepresentationToHexSchema,
  blockTimestamp: z16.string(),
  eventType: z16.string()
});
var TolerantSnapshotLeafSchema = SnapshotLeafSchema.extend({
  leaf: tolerantField(DecimalRepresentationToHexSchema),
  leafIndex: tolerantField(DecimalRepresentationToHexSchema),
  root: tolerantField(DecimalRepresentationToHexSchema),
  blockNumber: tolerantField(DecimalRepresentationToHexSchema),
  blockTimestamp: tolerantField(z16.string()),
  eventType: tolerantField(z16.string())
});
var EventSnapshotEnvelopeSchema = z16.object({
  chainId: DecimalRepresentationToHexSchema,
  snapshotBlockNumber: DecimalRepresentationToHexSchema,
  generatedAt: z16.string(),
  deposits: z16.array(z16.unknown()),
  transacts: z16.array(z16.unknown()),
  ragequits: z16.array(z16.unknown()),
  leaves: z16.array(z16.unknown()),
  keystoreLeaves: z16.array(z16.unknown())
});

// packages/core-sdk/src/schemas/NoteEvents.ts
import { z as z17 } from "zod";
var NoteEventSchema = z17.object({
  blockNumber: DecimalRepresentationToHexSchema,
  txHash: HexSchema,
  hint: HexSchema,
  ephemeralPubKey: HexSchema,
  encryptedPayload: HexSchema
});
var NoteEventsResponseSchema = z17.object({
  events: z17.array(NoteEventSchema).optional().default([]),
  lastSyncedBlock: HexSchema
});

// packages/core-sdk/src/schemas/RelayerInteractor.ts
import { z as z18 } from "zod";
var RelayerUrlSchema = z18.url("Must be a valid URL").refine(
  (value) => {
    const protocol = value.split("://")[0];
    return ["http", "https"].includes(protocol);
  },
  { message: "Must use http or https protocol" }
);
var HexSchema2 = z18.string().regex(/^0x[0-9a-fA-F]*$/, "Must be a valid hex string").transform((value) => value);
var SwapBaseFeeCommitmentSchema = z18.object({
  data: HexSchema2,
  asset: HexSchema2,
  expiration: z18.number(),
  feeAmount: z18.string(),
  signedRelayerCommitment: HexSchema2
});
var BatchFeeCommitmentSchema = z18.object({
  data: HexSchema2,
  asset: HexSchema2,
  expiration: z18.number(),
  totalFee: z18.string(),
  maxRelayFee: z18.string(),
  relayCost: z18.string(),
  feeBps: z18.string(),
  flatFee: z18.string(),
  signedRelayerCommitment: HexSchema2
});
var BatchWithdrawalRelayerQuoteSchema = z18.object({
  txCost: z18.string(),
  gasPrice: z18.string(),
  totalFee: z18.string(),
  maxRelayFee: z18.string(),
  feeCommitment: BatchFeeCommitmentSchema
});
var BatchWithdrawalRelayItemSchema = z18.object({
  proof: ProofResultSchema,
  noteData: z18.array(NoteDataSchema),
  inputNullifierNumber: z18.number(),
  outputCommitmentNumber: z18.number()
});
var BatchWithdrawalRelayParamsSchema = z18.object({
  items: z18.array(BatchWithdrawalRelayItemSchema).min(1, "Batch must contain at least one item").max(MAX_BATCH),
  signedBatchFeeCommitment: BatchFeeCommitmentSchema
});
var SwapFeeCommitmentSchema = SwapBaseFeeCommitmentSchema.extend({
  recipient: HexSchema2,
  amountSent: z18.string()
});
var UncommittedQuoteSchema = z18.object({
  txCost: z18.string(),
  gasPrice: z18.string(),
  feeAmount: z18.string()
});
var SwapRelayerQuoteSchema = UncommittedQuoteSchema.extend({
  feeCommitment: SwapFeeCommitmentSchema
});
var StealthRecipientIdentifierSchema = z18.union([
  z18.object({ kind: z18.literal("raw"), spendingPubKey: HexSchema2 }),
  z18.object({ kind: z18.literal("canonical"), spendingPubKey: HexSchema2, viewingPubKey: HexSchema2 })
]);
var ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
function makeRelayerAddressSchemas(addressSchema) {
  const feeCommitmentSchema = z18.object({
    data: HexSchema2,
    asset: addressSchema,
    expiration: z18.number(),
    feeAmount: z18.string(),
    signedRelayerCommitment: HexSchema2
  });
  const withdrawalFeeCommitmentSchema = feeCommitmentSchema.extend({
    recipient: addressSchema,
    amountSent: z18.string(),
    amountReceived: z18.string(),
    extraGas: z18.boolean().default(false)
  });
  const transferRelayerQuoteSchema = z18.object({
    txCost: z18.string(),
    gasPrice: z18.string(),
    feeAmount: z18.string(),
    feeCommitment: feeCommitmentSchema
  });
  const withdrawalRelayerQuoteSchema = z18.object({
    txCost: z18.string(),
    gasPrice: z18.string(),
    feeAmount: z18.string(),
    amountSent: z18.string(),
    amountReceived: z18.string(),
    feeCommitment: withdrawalFeeCommitmentSchema
  });
  const transferRelayParamsSchema = z18.object({
    proof: ProofResultSchema,
    noteData: z18.array(NoteDataSchema),
    signedFeeCommitment: feeCommitmentSchema,
    inputNullifierNumber: z18.number(),
    outputCommitmentNumber: z18.number()
  });
  const transferQuoteParamsSchema = z18.object({
    asset: addressSchema,
    commit: z18.boolean()
  });
  const withdrawalQuoteParamsSchema = transferQuoteParamsSchema.extend({
    recipient: addressSchema,
    extraGas: z18.boolean(),
    amount: z18.string()
  });
  const batchWithdrawalQuoteParamsSchema = z18.object({
    asset: addressSchema,
    commit: z18.boolean(),
    recipient: addressSchema,
    extraGas: z18.boolean(),
    amounts: z18.array(z18.string()).max(MAX_BATCH)
  });
  const relaySwapDustRescueSchema = z18.object({
    destinationChainId: z18.number().int().positive(),
    // Chain type `destinationChainId` is scoped to — a bare numeric chain ID is
    // ambiguous once more than one chain type exists. Same slug constraint as
    // `relayerInfoSchema.chainType` below.
    destinationChainType: z18.string().min(1).regex(/^[a-z0-9-]+$/, "destinationChainType must be a lowercase alphanumeric slug"),
    tokenId: addressSchema,
    recipientIdentifier: StealthRecipientIdentifierSchema
  });
  const swapQuoteParamsSchema = transferQuoteParamsSchema.extend({
    recipient: addressSchema,
    fallbackAddress: addressSchema.optional(),
    amount: z18.string(),
    outputToken: addressSchema,
    minOutputAmount: z18.string(),
    extraGas: z18.boolean().default(false),
    swapCalldata: HexSchema2.optional(),
    swapTarget: addressSchema.optional(),
    approvalAddress: addressSchema.optional(),
    // B2 — self-funded bridge msg.value (Mainnet-destination reshield). Only meaningful
    // together, on a committed reshield quote; omitted / zero on every other path.
    swapValue: z18.string().optional(),
    gasSwapMaxInput: z18.string().optional(),
    gasSwapCalldata: HexSchema2.optional(),
    dustRecipient: addressSchema,
    // RC-10: opt-in dust rescue, encoded into the relayer's signed routing at quote
    // time. Only valid when recipient is the zero address — see the refinement below.
    dustRescue: relaySwapDustRescueSchema.optional()
  }).superRefine((params, ctx) => {
    if (!params.commit) return;
    if (!params.swapCalldata) {
      ctx.addIssue({
        code: "custom",
        path: ["swapCalldata"],
        message: "swapCalldata is required for committed swap quotes"
      });
    }
    if (!params.swapTarget) {
      ctx.addIssue({
        code: "custom",
        path: ["swapTarget"],
        message: "swapTarget is required for committed swap quotes"
      });
    }
    if (params.swapValue !== void 0 && BigInt(params.swapValue) > 0n) {
      if (!params.gasSwapCalldata) {
        ctx.addIssue({
          code: "custom",
          path: ["gasSwapCalldata"],
          message: "gasSwapCalldata is required when swapValue > 0"
        });
      }
      if (params.gasSwapMaxInput === void 0 || BigInt(params.gasSwapMaxInput) === 0n) {
        ctx.addIssue({
          code: "custom",
          path: ["gasSwapMaxInput"],
          message: "gasSwapMaxInput must be > 0 when swapValue > 0"
        });
      }
    }
    if (params.dustRescue && String(params.recipient).toLowerCase() !== ZERO_ADDRESS) {
      ctx.addIssue({
        code: "custom",
        path: ["dustRescue"],
        message: "dustRescue may only be requested when recipient is the zero address (reshield or cross-chain swap)"
      });
    }
  });
  const relayerInfoSchema = z18.object({
    url: RelayerUrlSchema,
    name: z18.string(),
    chainId: z18.number(),
    /**
     * Slug interpolated into relayer request paths
     * (`/v1/quote/{chainType}/{chainId}/...`). Constrained to lowercase
     * alphanumerics + dashes so a malicious config cannot inject path
     * traversal or extra path segments.
     */
    chainType: z18.string().min(1).regex(/^[a-z0-9-]+$/, "chainType must be a lowercase alphanumeric slug"),
    status: z18.enum(["active", "inactive"]),
    address: addressSchema,
    processorAddress: addressSchema
  });
  const relayerInteractorConfigSchema = z18.object({
    relayers: z18.array(relayerInfoSchema).min(1, "At least one relayer is required")
  });
  const withdrawalRelayParamsSchema = transferRelayParamsSchema.extend({
    signedFeeCommitment: withdrawalFeeCommitmentSchema,
    // Optional yield-withdrawal routing. Zod strips unknown keys by default, so these MUST be
    // declared here or a relayed yield withdrawal (PPRouter.withdrawToUnderlying) is
    // unreachable: the fields would be silently dropped before the POST body is built.
    processorAddress: addressSchema.optional(),
    minUnderlyingOut: HexSchema.optional()
  });
  const relayedRegistrationFieldsSchema = z18.object({
    account: addressSchema,
    authDigest: HexSchema,
    nullifyingKeyHash: HexSchema,
    deadline: HexSchema,
    signature: HexSchema
  });
  const registerAndWithdrawalRelayParamsSchema = withdrawalRelayParamsSchema.extend({
    // Nested (not spread) so the relayer reads one `registration` object. Declared
    // explicitly — Zod strips unknown keys, so an omitted field here would silently drop the
    // whole registration leg from the POST body and the relayer would fall back to a plain
    // relay.
    registration: relayedRegistrationFieldsSchema
  });
  const stealthAnnouncementFieldsSchema = z18.object({
    schemeId: HexSchema,
    stealthAddress: addressSchema,
    ephemeralPubKey: HexSchema,
    metadata: HexSchema
  });
  const relayAndAnnounceRelayParamsSchema = withdrawalRelayParamsSchema.extend({
    // Declared explicitly (not spread) so the whole `announcement` leg survives Zod — an
    // omitted key would silently drop it from the POST body and the relayer would fall back
    // to a plain relay.
    announcement: stealthAnnouncementFieldsSchema
  });
  const swapRelayParamsSchema = z18.object({
    proof: ProofResultSchema,
    noteData: z18.array(NoteDataSchema),
    signedSwapCommitment: SwapFeeCommitmentSchema,
    inputNullifierNumber: z18.number(),
    outputCommitmentNumber: z18.number()
  });
  return {
    feeCommitmentSchema,
    withdrawalFeeCommitmentSchema,
    transferRelayerQuoteSchema,
    withdrawalRelayerQuoteSchema,
    transferRelayParamsSchema,
    transferQuoteParamsSchema,
    withdrawalQuoteParamsSchema,
    batchWithdrawalQuoteParamsSchema,
    swapQuoteParamsSchema,
    relayerInfoSchema,
    relayerInteractorConfigSchema,
    withdrawalRelayParamsSchema,
    relayedRegistrationFieldsSchema,
    registerAndWithdrawalRelayParamsSchema,
    stealthAnnouncementFieldsSchema,
    relayAndAnnounceRelayParamsSchema,
    relaySwapDustRescueSchema,
    swapRelayParamsSchema
  };
}
var evmRelayerAddressSchemas = makeRelayerAddressSchemas(AddressSchema);
var FeeCommitmentSchema = evmRelayerAddressSchemas.feeCommitmentSchema;
var WithdrawalFeeCommitmentSchema = evmRelayerAddressSchemas.withdrawalFeeCommitmentSchema;
var RelayerQuoteSchema = evmRelayerAddressSchemas.transferRelayerQuoteSchema;
var WithdrawalRelayerQuoteSchema = evmRelayerAddressSchemas.withdrawalRelayerQuoteSchema;
var TransferRelayParamsSchema = evmRelayerAddressSchemas.transferRelayParamsSchema;
var TransferQuoteParamsSchema = evmRelayerAddressSchemas.transferQuoteParamsSchema;
var WithdrawalQuoteParamsSchema = evmRelayerAddressSchemas.withdrawalQuoteParamsSchema;
var BatchWithdrawalQuoteParamsSchema = evmRelayerAddressSchemas.batchWithdrawalQuoteParamsSchema;
var SwapQuoteParamsSchema = evmRelayerAddressSchemas.swapQuoteParamsSchema;
var RelayerInfoSchema = evmRelayerAddressSchemas.relayerInfoSchema;
var RelayerInteractorConfigSchema = evmRelayerAddressSchemas.relayerInteractorConfigSchema;
var WithdrawalRelayParamsSchema = evmRelayerAddressSchemas.withdrawalRelayParamsSchema;
var RelayedRegistrationFieldsSchema = evmRelayerAddressSchemas.relayedRegistrationFieldsSchema;
var RegisterAndWithdrawalRelayParamsSchema = evmRelayerAddressSchemas.registerAndWithdrawalRelayParamsSchema;
var StealthAnnouncementFieldsSchema = evmRelayerAddressSchemas.stealthAnnouncementFieldsSchema;
var RelayAndAnnounceRelayParamsSchema = evmRelayerAddressSchemas.relayAndAnnounceRelayParamsSchema;
var SwapRelayParamsSchema = evmRelayerAddressSchemas.swapRelayParamsSchema;
var relayerCapSchema = z18.unknown().transform((v) => {
  if (typeof v === "string" && /^(\d+|0x[0-9a-fA-F]+)$/.test(v)) return BigInt(v).toString();
  if (typeof v === "number" && Number.isSafeInteger(v) && v >= 0) return String(v);
  return void 0;
}).optional();
function makeRelayerChainDetailsSchemas(addressSchema) {
  const relayerYieldWrapperSchema = z18.object({
    ppToken: addressSchema,
    underlying: addressSchema,
    router: addressSchema,
    zap: addressSchema,
    ppDecimals: z18.number().int().nonnegative(),
    underlyingDecimals: z18.number().int().nonnegative(),
    underlyingSymbol: z18.string()
  });
  const relayerChainDetailsSchema = z18.object({
    id: z18.number(),
    name: z18.string(),
    type: z18.string(),
    contracts: z18.object({
      entrypoint: addressSchema,
      poolVault: addressSchema,
      relay: addressSchema,
      relaySwaps: addressSchema.optional()
    }),
    swapsSupported: z18.boolean(),
    // Optional so relayers predating its publication parse; absent is treated as allowed.
    destinationCallsSupported: z18.boolean().optional(),
    assets: z18.array(
      z18.object({
        address: addressSchema,
        ticker: z18.string(),
        fixedFeeAmount: z18.union([z18.string(), z18.number()]).optional(),
        feeBPS: z18.union([z18.string(), z18.number()]).optional()
      })
    ),
    relayerAddress: addressSchema.optional(),
    processors: z18.array(addressSchema).optional(),
    yield: z18.array(relayerYieldWrapperSchema).optional(),
    // Enforced B2 native-wei ceiling; optional so relayers predating its publication parse,
    // and lenient (see relayerCapSchema) so a cap in an unexpected encoding cannot fail the
    // whole response — it also carries discovery (relayerAddress, processors, yield).
    maxSwapValueWei: relayerCapSchema
  });
  return { relayerYieldWrapperSchema, relayerChainDetailsSchema };
}
var evmRelayerChainDetailsSchemas = makeRelayerChainDetailsSchemas(AddressSchema);
var RelayerYieldWrapperSchema = evmRelayerChainDetailsSchemas.relayerYieldWrapperSchema;
var RelayerChainDetailsSchema = evmRelayerChainDetailsSchemas.relayerChainDetailsSchema;

// packages/core-sdk/src/schemas/HTTPClient.ts
import { z as z19 } from "zod";
var HTTPClientConfigSchema = z19.object({
  timeout: z19.number().positive("timeout must be positive").optional().default(15e3),
  retryAttempts: z19.number().int("retryAttempts must be an integer").nonnegative("retryAttempts must be non-negative").optional().default(3),
  retryDelay: z19.number().nonnegative("retryDelay must be non-negative").optional().default(500),
  headers: z19.record(z19.string(), z19.string()).optional()
});

// packages/core-sdk/src/schemas/PoolSessionRagequit.ts
import { z as z20 } from "zod";
function makePoolSessionRagequitConfigSchema(addressSchema) {
  return z20.object({
    ownerAddress: addressSchema
  });
}
var PoolSessionRagequitConfigSchema = makePoolSessionRagequitConfigSchema(AddressSchema);
var RageQuitParamsSchema = z20.object({
  commitment: HexSchema,
  allowUnconfirmedExit: z20.boolean().optional().default(false)
});

// packages/core-sdk/src/schemas/TransactOrchestrator.ts
import { z as z21 } from "zod";
function makeTransactOrchestratorConfigSchema(addressSchema) {
  return z21.object({
    ownerAddress: addressSchema
  });
}
var TransactOrchestratorConfigSchema = makeTransactOrchestratorConfigSchema(AddressSchema);

// packages/core-sdk/src/schemas/PoolSessionTransfer.ts
import { z as z22 } from "zod";
function makePoolSessionTransferSchemas(addressSchema, emptyAddress) {
  const recipientDiscoveryDataSchema = z22.union([
    z22.object({
      evmAddress: addressSchema,
      noteSecretsMap: z22.map(HexSchema, HexSchema).optional(),
      publicViewingKey: z22.never().optional(),
      hint: z22.never().optional(),
      allowOutOfBandFallback: z22.boolean().optional()
    }),
    z22.object({
      publicViewingKey: HexSchema,
      noteSecretsMap: z22.map(HexSchema, HexSchema),
      hint: HexSchema.optional(),
      evmAddress: z22.never().optional()
    }),
    // Variant 3: payment-request fulfillment — pre-committed hashes, no secrets.
    z22.object({
      publicViewingKey: HexSchema,
      noteAddressHashes: z22.array(HexSchema).min(1),
      hint: HexSchema.optional(),
      noteSecretsMap: z22.never().optional(),
      evmAddress: z22.never().optional()
    })
  ]);
  const transferParamsSchema = z22.object({
    inputCommitments: z22.array(HexSchema).min(1),
    amount: HexSchema,
    tokenId: addressSchema,
    relayAddress: addressSchema.optional(),
    feeAmount: HexSchema.optional().default("0x0"),
    processorAddress: addressSchema.optional()
  }).and(
    z22.object({
      recipientNoteAddressHash: z22.array(HexSchema).min(1),
      recipientNoteAddressHashByLabel: z22.never().optional(),
      recipientDiscoveryData: z22.never().optional()
    }).or(
      z22.object({
        recipientNoteAddressHash: z22.never().optional(),
        recipientNoteAddressHashByLabel: z22.map(HexSchema, HexSchema),
        recipientDiscoveryData: z22.never().optional()
      })
    ).or(
      z22.object({
        recipientNoteAddressHash: z22.never().optional(),
        recipientNoteAddressHashByLabel: z22.never().optional(),
        recipientDiscoveryData: recipientDiscoveryDataSchema
      })
    )
  );
  const coldStartTransferParamsSchema = z22.object({
    inputCommitments: z22.array(HexSchema).min(1),
    recipientEvmAddress: addressSchema,
    amount: HexSchema,
    tokenId: addressSchema,
    relayAddress: addressSchema.optional().default(emptyAddress),
    feeAmount: HexSchema.optional().default("0x0"),
    processorAddress: addressSchema.optional().default(emptyAddress)
  });
  return { recipientDiscoveryDataSchema, transferParamsSchema, coldStartTransferParamsSchema };
}
var evmPoolSessionTransferSchemas = makePoolSessionTransferSchemas(AddressSchema, EMPTY_ADDRESS);
var RecipientDiscoveryDataSchema = evmPoolSessionTransferSchemas.recipientDiscoveryDataSchema;
var TransferParamsSchema = evmPoolSessionTransferSchemas.transferParamsSchema;
var ColdStartTransferParamsSchema = evmPoolSessionTransferSchemas.coldStartTransferParamsSchema;

// packages/core-sdk/src/schemas/PoolSessionWithdraw.ts
import { z as z23 } from "zod";
function makeWithdrawParamsSchema(addressSchema, emptyAddress) {
  return z23.object({
    inputCommitments: z23.array(HexSchema).min(1),
    amount: HexSchema,
    tokenId: addressSchema,
    recipientAddress: addressSchema,
    relayAddress: addressSchema.optional().default(emptyAddress),
    feeAmount: HexSchema.optional().default("0x0"),
    processorAddress: addressSchema.optional().default(emptyAddress),
    nativeGas: HexSchema.optional().default("0x0"),
    feeRecipient: addressSchema.optional(),
    extraGas: z23.boolean().optional().default(false)
  });
}
var WithdrawParamsSchema = makeWithdrawParamsSchema(AddressSchema, EMPTY_ADDRESS);

// packages/core-sdk/src/schemas/PoolSessionKeystore.ts
import { z as z24 } from "zod";
function makePoolSessionKeystoreConfigSchema(addressSchema) {
  return z24.object({
    ownerAddress: addressSchema,
    chainId: z24.number().int().positive()
  });
}
var PoolSessionKeystoreConfigSchema = makePoolSessionKeystoreConfigSchema(AddressSchema);

// packages/core-sdk/src/schemas/PoolSessionNoteManager.ts
import { z as z25 } from "zod";
var AddNoteParamsSchema = z25.object({
  pendingNote: PendingNoteSchema.refine((n) => n.isOwned, {
    message: "pendingNote.isOwned must be true (addNotes registers sender-owned notes only)"
  }),
  txHash: HexSchema
});
var MarkNoteSpentParamsSchema = z25.object({
  commitment: HexSchema,
  spentAtBlock: HexSchema
});
var MarkNoteExitedParamsSchema = z25.object({
  commitment: HexSchema,
  exitedAtBlock: HexSchema
});

// packages/core-sdk/src/schemas/KeyDerivation.ts
var SignatureSchema = HexSchema.superRefine((val, ctx) => {
  const hexChars = val.slice(2);
  if (hexChars.length !== 130) {
    ctx.addIssue({
      code: "custom",
      message: `must be 65 bytes (130 hex chars), got ${hexChars.length / 2} bytes`
    });
  }
});
var StellarSignatureSchema = HexSchema.superRefine((val, ctx) => {
  const hexChars = val.slice(2);
  if (hexChars.length !== 128) {
    ctx.addIssue({
      code: "custom",
      message: `must be 64 bytes (128 hex chars), got ${hexChars.length / 2} bytes`
    });
  }
});

// packages/core-sdk/src/schemas/PaymentRequest.ts
import { z as z26 } from "zod";
var PaymentRequestStatusSchema = z26.enum(["OPEN", "FULFILLED", "ARCHIVED"]);
var NoteSecretsMapCodec = z26.union([
  z26.map(HexSchema, HexSchema),
  z26.record(HexSchema, HexSchema),
  z26.array(z26.tuple([HexSchema, HexSchema]))
]).transform((input) => {
  if (input instanceof Map) return input;
  if (Array.isArray(input)) return new Map(input);
  return new Map(Object.entries(input));
}).refine((m) => m.size > 0, {
  message: "noteSecretsMap must contain at least one slot"
});
var PaymentRequestSchema = z26.object({
  paymentId: HexSchema,
  noteAddressHashes: z26.array(HexSchema).min(1),
  amount: HexSchema,
  tokenId: AddressSchema,
  tag: HexSchema,
  paymentPubKey: HexSchema,
  // Shared so the SENDER can see the deadline and refuse a lapsed request. Optional: a request
  // created before expiry existed carries no stamp and never expires.
  expiresAt: HexSchema.optional()
});
var StoredPaymentRequestRecordSchema = PaymentRequestSchema.extend({
  noteSecretsMap: NoteSecretsMapCodec,
  recipientAddress: AddressSchema,
  status: PaymentRequestStatusSchema,
  createdAt: HexSchema,
  fulfilledByCommitments: z26.array(HexSchema),
  // `.default([])` keeps pre-#600 snapshots (which lack the field) importable.
  consumedSlots: z26.array(HexSchema).default([]),
  // Optional: absent on every record written before scan retirement existed, and on every
  // request still being scanned. It must be declared here regardless — this schema is what
  // both the storage load path and `importState` run records through, and a field the
  // schema does not know about is dropped, so a retired request would come back scannable
  // after a reload or an export/import round trip.
  scanRetiredAt: HexSchema.optional()
});
var PaymentRequestServiceStateSchema = z26.object({
  requests: z26.array(StoredPaymentRequestRecordSchema)
});
var GeneratePaymentRequestParamsSchema = z26.object({
  amount: HexSchema,
  tokenId: AddressSchema,
  slots: z26.number().int().positive().optional()
});
var FulfillPaymentRequestParamsSchema = z26.object({
  paymentRequest: PaymentRequestSchema,
  inputCommitments: z26.array(HexSchema).min(1),
  relayAddress: AddressSchema.optional(),
  feeAmount: HexSchema.optional(),
  processorAddress: AddressSchema.optional()
}).refine((v) => v.inputCommitments.length <= v.paymentRequest.noteAddressHashes.length, {
  message: "inputCommitments.length exceeds payment request slot count",
  path: ["inputCommitments"]
});

// packages/core-sdk/src/schemas/YieldFeeds.ts
import { z as z27 } from "zod";
var DecimalBigIntSchema = z27.string().regex(/^\d+$/, "Must be a non-negative decimal integer string").transform((value) => BigInt(value));
var IsoTimestampToSecondsSchema = z27.string().transform((value, ctx) => {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) {
    ctx.addIssue({ code: z27.ZodIssueCode.custom, message: "Must be an ISO-8601 timestamp" });
    return z27.NEVER;
  }
  return Math.floor(ms / 1e3);
});
var YieldDepositFactRowSchema = z27.object({
  id: z27.string(),
  txHash: HexSchema,
  blockTimestamp: IsoTimestampToSecondsSchema,
  outputCommitment: DecimalRepresentationToHexSchema,
  asset: AddressSchema,
  grossUnderlying: DecimalBigIntSchema.nullable(),
  noteShares: DecimalBigIntSchema.nullable(),
  totalSharesMinted: DecimalBigIntSchema.nullable(),
  vettingFeeShares: DecimalBigIntSchema.nullable().optional()
});
var YieldDepositsPageSchema = z27.object({
  deposits: z27.array(YieldDepositFactRowSchema),
  lastSyncedId: z27.string()
});
var YieldRateSnapshotRowSchema = z27.object({
  id: z27.string(),
  exchangeRate: DecimalBigIntSchema,
  shareDecimals: z27.number().int().nonnegative().nullable(),
  assetDecimals: z27.number().int().nonnegative().nullable(),
  feeBps: z27.number().int().nullable().optional(),
  observationBlock: DecimalBigIntSchema,
  observationTimestamp: IsoTimestampToSecondsSchema
});
var YieldRateHistoryPageSchema = z27.object({
  ppUsdcAddress: AddressSchema,
  snapshots: z27.array(YieldRateSnapshotRowSchema),
  lastSyncedId: z27.string()
});

// packages/core-sdk/src/schemas/Points.ts
import { z as z28 } from "zod";
var Hex32Schema = z28.string().regex(/^0x[0-9a-fA-F]{64}$/, "Must be a 0x-prefixed 32-byte hex value").transform((value) => value.toLowerCase());
var FieldElementSchema = Hex32Schema.refine((value) => BigInt(value) < BN254_SCALAR_MODULUS, {
  message: "Must be a BN254 field element"
});
var CountSchema = z28.number().int().nonnegative();
function optionalNullable(schema) {
  return schema.nullable().optional().transform((value) => value ?? null);
}
var SpentNoteLeafSchema = z28.union([
  z28.tuple([FieldElementSchema, Hex32Schema]).transform(([nullifierHash, spentAt]) => ({ nullifierHash, spentAt })),
  z28.object({ nullifierHash: FieldElementSchema, spentAt: Hex32Schema })
]);
var RateLeafSchema = z28.union([
  z28.tuple([FieldElementSchema, Hex32Schema]).transform(([tokenId, rate]) => ({ tokenId, rate })),
  z28.object({ tokenId: FieldElementSchema, rate: Hex32Schema })
]);
var HttpPointsDataProviderConfigSchema = z28.object({
  aspUrl: z28.url("Must be a valid URL").refine((url) => url.startsWith("http://") || url.startsWith("https://"), {
    message: "URL must use http or https protocol"
  }),
  chainId: z28.number().int().positive("Chain ID must be a positive integer"),
  entrypointAddress: z28.string().min(1, "entrypointAddress must not be empty"),
  httpClient: z28.custom(
    (value) => typeof value === "object" && value !== null && typeof value.get === "function",
    "httpClient must implement get()"
  ),
  hashService: z28.custom(
    (value) => typeof value === "object" && value !== null && typeof value.hash === "function",
    "hashService must implement hash()"
  )
});
var PointsEpochSchema = z28.object({
  id: z28.string().regex(/^\d+$/, "Must be a decimal row id"),
  epochNumber: Hex32Schema,
  snapshotBlock: Hex32Schema,
  snapshotTime: Hex32Schema,
  aspRoot: FieldElementSchema,
  eligibilityRoot: FieldElementSchema,
  eligibilityIpfsCid: z28.string(),
  eligibilityLeafCount: CountSchema,
  eligibilityMerkleTreeId: z28.string().nullable(),
  spentNoteRoot: FieldElementSchema,
  spentNoteIpfsCid: z28.string(),
  spentNoteLeafCount: CountSchema,
  rateRoot: optionalNullable(FieldElementSchema),
  rateIpfsCid: optionalNullable(z28.string()),
  rateLeafCount: optionalNullable(CountSchema),
  cliffSeconds: optionalNullable(CountSchema),
  cohortEdges: optionalNullable(z28.array(Hex32Schema)),
  cohortWeights: optionalNullable(z28.array(CountSchema)),
  cohortIpfsCid: optionalNullable(z28.string()),
  tvlSeriesDigest: optionalNullable(z28.string()),
  tvlSeriesLastSample: optionalNullable(Hex32Schema),
  correctedAt: optionalNullable(Hex32Schema),
  correctionTxHash: optionalNullable(z28.string()),
  publishTxHash: z28.string().nullable(),
  createdAt: Hex32Schema
});
var PointsEpochsPageSchema = z28.object({
  epochs: z28.array(PointsEpochSchema),
  lastSyncedId: z28.string().regex(/^\d+$/, "Must be a decimal row id")
});
var SpentNoteLeavesResponseSchema = z28.object({
  epochNumber: Hex32Schema,
  spentNoteRoot: FieldElementSchema,
  leaves: z28.array(SpentNoteLeafSchema)
});
var RateLeavesResponseSchema = z28.object({
  epochNumber: Hex32Schema,
  rateRoot: FieldElementSchema,
  leaves: z28.array(RateLeafSchema),
  table: z28.record(z28.string(), z28.unknown()),
  rateScale: Hex32Schema.nullable().refine((value) => value === null || BigInt(value) > 0n, {
    message: "rateScale must be positive"
  }),
  cliffSeconds: CountSchema.nullable(),
  cohortEdges: z28.array(Hex32Schema),
  cohortWeights: z28.array(CountSchema)
});
var CohortTierSchema = z28.object({
  tier: z28.number().int().nonnegative(),
  thresholdUsd8: Hex32Schema,
  weightBps: CountSchema,
  sealed: z28.boolean(),
  edgeUnix: Hex32Schema.nullable(),
  sealedInEpoch: Hex32Schema.nullable(),
  sealedAt: Hex32Schema.nullable(),
  runFirstAt: Hex32Schema.nullable(),
  runLastAt: Hex32Schema.nullable()
});
var CohortSampleSchema = z28.object({
  at: Hex32Schema,
  totalUsd8: Hex32Schema,
  priced: z28.boolean(),
  unpricedReason: z28.string().nullable(),
  tierCleared: z28.number().int()
});
var PointsCohortsPageSchema = z28.object({
  campaignKey: z28.string(),
  cliffSeconds: CountSchema.nullable(),
  sampleIntervalSeconds: CountSchema,
  sustainSamples: CountSchema,
  seriesStartUnix: Hex32Schema,
  priceRule: z28.string(),
  thresholdsUsd8: z28.array(Hex32Schema),
  weightsBps: z28.array(CountSchema),
  includedPools: z28.array(z28.object({ chainId: z28.string(), poolConfigurationId: z28.string() })),
  publishedEdges: z28.array(Hex32Schema),
  publishedWeights: z28.array(CountSchema),
  publishedInEpoch: Hex32Schema.nullable(),
  cohortIpfsCid: z28.string().nullable(),
  pinnedOnChain: z28.boolean(),
  publishTxHash: z28.string().nullable(),
  tiers: z28.array(CohortTierSchema),
  baseWeightBps: CountSchema,
  seriesDigest: z28.string().nullable(),
  seriesLastSample: Hex32Schema.nullable(),
  seriesHasMore: z28.boolean(),
  seriesNextSince: z28.string().min(1).nullable(),
  series: z28.array(CohortSampleSchema)
}).refine((page) => !page.seriesHasMore || page.seriesNextSince !== null, {
  message: "seriesHasMore requires a seriesNextSince cursor"
});
var PointsStatsResponseSchema = z28.object({
  epochCount: CountSchema,
  latestEpochNumber: Hex32Schema.nullable(),
  latestSnapshotTime: Hex32Schema.nullable(),
  latestSpentNoteLeafCount: CountSchema.nullable(),
  latestEligibilityLeafCount: CountSchema.nullable(),
  latestRateLeafCount: optionalNullable(CountSchema)
});

// packages/evm-sdk/src/constant/ContractInteractor.ts
var ENTRYPOINT_ABI = [
  {
    type: "function",
    name: "poolVault",
    inputs: [],
    outputs: [{ name: "_poolVault", type: "address" }],
    stateMutability: "view"
  },
  {
    type: "function",
    name: "aspRegistry",
    inputs: [],
    outputs: [{ name: "_aspRegistry", type: "address" }],
    stateMutability: "view"
  },
  {
    type: "function",
    name: "assets",
    inputs: [{ name: "_asset", type: "address" }],
    outputs: [
      {
        name: "config_",
        type: "tuple",
        components: [
          { name: "enabled", type: "bool" },
          { name: "minAmount", type: "uint256" },
          { name: "vettingFeeBPS", type: "uint256" },
          { name: "maxRelayFee", type: "uint256" }
        ]
      }
    ],
    stateMutability: "view"
  }
];
var POOL_VAULT_ABI = [
  {
    type: "function",
    name: "commitments",
    inputs: [{ name: "_commitmentHash", type: "uint256" }],
    outputs: [{ name: "createdAt_", type: "uint256" }],
    stateMutability: "view"
  },
  {
    type: "function",
    name: "spentNullifiers",
    inputs: [{ name: "_nullifierHash", type: "uint256" }],
    outputs: [{ name: "when_", type: "uint256" }],
    stateMutability: "view"
  },
  {
    type: "function",
    name: "isKnownRoot",
    inputs: [{ name: "_root", type: "uint256" }],
    outputs: [{ name: "isKnown_", type: "bool" }],
    stateMutability: "view"
  }
];
var ASP_REGISTRY_ABI = [
  {
    type: "function",
    name: "latestASPRoot",
    inputs: [],
    outputs: [{ name: "root_", type: "uint256" }],
    stateMutability: "view"
  },
  {
    type: "function",
    name: "latestIPFSCID",
    inputs: [],
    outputs: [{ name: "ipfsCID_", type: "bytes" }],
    stateMutability: "view"
  }
];
var ENTRYPOINT_DEPOSIT_ABI = [
  {
    type: "function",
    name: "deposit",
    inputs: [
      {
        name: "_proof",
        type: "tuple",
        components: [
          { name: "pA", type: "uint256[2]" },
          { name: "pB", type: "uint256[2][2]" },
          { name: "pC", type: "uint256[2]" },
          { name: "pubSignals", type: "uint256[4]" }
        ]
      },
      {
        name: "_noteData",
        type: "tuple",
        components: [
          { name: "hint", type: "bytes32" },
          { name: "data", type: "bytes" }
        ]
      },
      { name: "_aspCiphertext", type: "bytes" }
    ],
    outputs: [],
    stateMutability: "payable"
  }
];
var POOL_VAULT_RAGEQUIT_ABI = [
  {
    type: "function",
    name: "ragequit",
    inputs: [
      {
        name: "_proof",
        type: "tuple",
        components: [
          { name: "pA", type: "uint256[2]" },
          { name: "pB", type: "uint256[2][2]" },
          { name: "pC", type: "uint256[2]" },
          { name: "pubSignals", type: "uint256[7]" }
        ]
      }
    ],
    outputs: [],
    stateMutability: "nonpayable"
  }
];
var POOL_VAULT_EVENTS_ABI = [
  {
    type: "event",
    name: "LeafInserted",
    inputs: [
      { name: "_newLeaf", type: "uint256", indexed: false },
      { name: "_root", type: "uint256", indexed: false },
      { name: "_leafIndex", type: "uint256", indexed: false }
    ]
  },
  {
    type: "event",
    name: "LeavesInserted",
    inputs: [
      { name: "_newLeaves", type: "uint256[]", indexed: false },
      { name: "_root", type: "uint256", indexed: false },
      { name: "_startIndex", type: "uint256", indexed: false }
    ]
  },
  {
    type: "event",
    name: "LeafUpdated",
    inputs: [
      { name: "_newLeaf", type: "uint256", indexed: false },
      { name: "_root", type: "uint256", indexed: false },
      { name: "_leafIndex", type: "uint256", indexed: false }
    ]
  }
];
var POOL_VAULT_LEAVES_INSERTED_ABI = [
  {
    type: "event",
    name: "LeavesInserted",
    inputs: [
      { name: "_newLeaves", type: "uint256[]", indexed: false },
      { name: "_root", type: "uint256", indexed: false },
      { name: "_startIndex", type: "uint256", indexed: false }
    ]
  }
];
var POOL_VAULT_ALL_EVENTS_ABI = [
  ...POOL_VAULT_EVENTS_ABI,
  {
    type: "event",
    name: "Transacted",
    inputs: [
      { name: "outputCommitments", type: "uint256[]", indexed: false },
      { name: "nullifierHashes", type: "uint256[]", indexed: false },
      { name: "asset", type: "address", indexed: true },
      { name: "withdrawnValue", type: "uint256", indexed: false },
      { name: "caller", type: "address", indexed: true }
    ]
  },
  {
    type: "event",
    name: "Ragequit",
    inputs: [
      { name: "ragequitter", type: "address", indexed: true },
      { name: "asset", type: "address", indexed: true },
      { name: "value", type: "uint256", indexed: false },
      { name: "commitment", type: "uint256", indexed: false },
      { name: "nullifierHash", type: "uint256", indexed: false },
      { name: "label", type: "uint256", indexed: false }
    ]
  }
];
var POOL_VAULT_NOTE_EVENT_ABI = [
  {
    type: "event",
    name: "Note",
    inputs: [
      { name: "hint", type: "bytes32", indexed: true },
      { name: "data", type: "bytes", indexed: false }
    ]
  }
];
var POOL_VAULT_TRANSACTED_EVENT_ABI = [
  {
    type: "event",
    name: "Transacted",
    inputs: [
      { name: "outputCommitments", type: "uint256[]", indexed: false },
      { name: "nullifierHashes", type: "uint256[]", indexed: false },
      { name: "asset", type: "address", indexed: true },
      { name: "withdrawnValue", type: "uint256", indexed: false },
      { name: "caller", type: "address", indexed: true }
    ]
  }
];
var POOL_VAULT_DEPOSITED_EVENT_ABI = [
  {
    type: "event",
    name: "Deposited",
    inputs: [
      { name: "outputCommitment", type: "uint256", indexed: false },
      { name: "asset", type: "address", indexed: true },
      { name: "depositedValue", type: "uint256", indexed: false },
      { name: "caller", type: "address", indexed: true }
    ]
  }
];
var POOL_VAULT_RAGEQUIT_EVENT_ABI = [
  {
    type: "event",
    name: "Ragequit",
    inputs: [
      { name: "ragequitter", type: "address", indexed: true },
      { name: "asset", type: "address", indexed: true },
      { name: "value", type: "uint256", indexed: false },
      { name: "commitment", type: "uint256", indexed: false },
      { name: "nullifierHash", type: "uint256", indexed: false },
      { name: "label", type: "uint256", indexed: false }
    ]
  }
];
var POOL_VAULT_TRANSACT_ABI = [
  {
    type: "function",
    name: "transact",
    inputs: [
      {
        name: "_proof",
        type: "tuple",
        components: [
          { name: "pA", type: "uint256[2]" },
          { name: "pB", type: "uint256[2][2]" },
          { name: "pC", type: "uint256[2]" },
          { name: "pubSignals", type: "uint256[][]" }
        ]
      },
      {
        name: "_transactParams",
        type: "tuple",
        components: [
          { name: "processor", type: "address" },
          { name: "data", type: "bytes" }
        ]
      },
      {
        name: "_noteData",
        type: "tuple[]",
        components: [
          { name: "hint", type: "bytes32" },
          { name: "data", type: "bytes" }
        ]
      }
    ],
    outputs: [],
    stateMutability: "nonpayable"
  }
];
var ERC20_ABI = [
  {
    type: "function",
    name: "allowance",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" }
    ],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view"
  }
];
var ERC20_APPROVE_ABI = [
  {
    type: "function",
    name: "approve",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" }
    ],
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "nonpayable"
  }
];

// packages/evm-sdk/src/constant/Yield.ts
var PP_YIELD_TOKEN_ABI = [
  {
    type: "function",
    name: "exchangeRate",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view"
  },
  {
    type: "function",
    name: "previewDeposit",
    inputs: [{ name: "assets", type: "uint256" }],
    outputs: [{ name: "shares", type: "uint256" }],
    stateMutability: "view"
  },
  {
    type: "function",
    name: "previewRedeem",
    inputs: [{ name: "shares", type: "uint256" }],
    outputs: [{ name: "assets", type: "uint256" }],
    stateMutability: "view"
  },
  {
    type: "function",
    name: "decimals",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }],
    stateMutability: "view"
  }
];
var PP_YIELD_TOKEN_REDEEM_ABI = [
  {
    type: "function",
    name: "redeem",
    inputs: [
      { name: "shares", type: "uint256" },
      { name: "receiver", type: "address" },
      { name: "owner", type: "address" }
    ],
    outputs: [{ name: "assets", type: "uint256" }],
    stateMutability: "nonpayable"
  }
];
var PP_ROUTER_DEPOSIT_ABI = [
  {
    type: "function",
    name: "depositExactShares",
    inputs: [
      {
        name: "proof",
        type: "tuple",
        components: [
          { name: "pA", type: "uint256[2]" },
          { name: "pB", type: "uint256[2][2]" },
          { name: "pC", type: "uint256[2]" },
          { name: "pubSignals", type: "uint256[4]" }
        ]
      },
      {
        name: "noteData",
        type: "tuple",
        components: [
          { name: "hint", type: "bytes32" },
          { name: "data", type: "bytes" }
        ]
      },
      { name: "aspCiphertext", type: "bytes" },
      { name: "maxUnderlyingIn", type: "uint256" }
    ],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "nonpayable"
  }
];
var PP_ROUTER_DEPOSIT_NATIVE_ABI = [
  {
    ...PP_ROUTER_DEPOSIT_ABI[0],
    name: "depositExactSharesNative",
    inputs: [
      PP_ROUTER_DEPOSIT_ABI[0].inputs[0],
      PP_ROUTER_DEPOSIT_ABI[0].inputs[1],
      PP_ROUTER_DEPOSIT_ABI[0].inputs[2]
    ],
    stateMutability: "payable"
  }
];
var YIELD_DEPLOYMENTS = Object.freeze({});

// packages/evm-sdk/src/services/contractInteractors/EvmPoolVaultChainAdapter.ts
var EvmPoolVaultChainAdapter = class {
  rpcInteractor;
  contractAddress;
  deploymentBlock;
  logger;
  walletInteractor;
  /**
   * @throws {InvalidInteractorAddress} When the contract address is invalid.
   */
  constructor(config, deps) {
    const validated = ContractInteractorConfigSchema.safeParse(config);
    if (!validated.success) {
      throw new InvalidInteractorAddress(validated.error.issues[0].message);
    }
    this.rpcInteractor = config.rpcInteractor;
    this.contractAddress = config.contractAddress;
    this.deploymentBlock = config.deploymentBlock;
    this.logger = deps?.logger;
    this.walletInteractor = deps?.walletInteractor;
  }
  getAddress() {
    return this.contractAddress;
  }
  async getCommitmentValue(commitmentHash) {
    try {
      const result = await this.rpcInteractor.readContract({
        address: this.contractAddress,
        abi: POOL_VAULT_ABI,
        functionName: "commitments",
        args: [BigInt(commitmentHash)]
      });
      const safeResult = BigIntSchema.safeParse(result);
      if (!safeResult.success) {
        throw new InvalidContractResult(safeResult.error.issues[0].message);
      }
      return safeResult.data;
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  async getNullifierValue(nullifierHash) {
    try {
      const result = await this.rpcInteractor.readContract({
        address: this.contractAddress,
        abi: POOL_VAULT_ABI,
        functionName: "spentNullifiers",
        args: [BigInt(nullifierHash)]
      });
      const safeResult = BigIntSchema.safeParse(result);
      if (!safeResult.success) {
        throw new InvalidContractResult(safeResult.error.issues[0].message);
      }
      return safeResult.data;
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  async isKnownRootRaw(root) {
    try {
      const result = await this.rpcInteractor.readContract({
        address: this.contractAddress,
        abi: POOL_VAULT_ABI,
        functionName: "isKnownRoot",
        args: [BigInt(root)]
      });
      const safeResult = BooleanSchema.safeParse(result);
      if (!safeResult.success) {
        throw new InvalidContractResult(safeResult.error.issues[0].message);
      }
      return safeResult.data;
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  async getCurrentCursor() {
    return BigInt(await this.rpcInteractor.getBlockNumber());
  }
  /**
   * @inheritdoc IPoolVaultChainAdapter.resolveTokenId
   * EVM's `toTokenIdField` is the identity — `fieldValue` already numerically equals the real
   * address, just missing its fixed-width `0x`-prefixed 20-byte formatting.
   */
  async resolveTokenId(fieldValue) {
    return `0x${BigInt(fieldValue).toString(16).padStart(40, "0")}`;
  }
  /**
   * Fetches and decodes `LeavesInserted` events in `[fromCursor, toCursor]` into validated
   * `{startIndex, newLeaves}` deltas. Walks chain history in fixed block windows via
   * {@link IRPCInteractor.getLogsPaginated} to stay under common RPC providers' `eth_getLogs`
   * block-range / log-count caps.
   *
   * @throws {InvalidContractResult} When event log args fail validation.
   * @throws {ContractCallError} When the RPC call fails.
   */
  async fetchLeafInsertions(fromCursor, toCursor) {
    try {
      const logs = await this.rpcInteractor.getLogsPaginated({
        address: this.contractAddress,
        events: POOL_VAULT_LEAVES_INSERTED_ABI,
        fromBlock: fromCursor,
        toBlock: toCursor
      });
      const deltas = [];
      for (const log of logs) {
        if (log.eventName !== "LeavesInserted") continue;
        const validatedArgs = LeavesInsertedEventArgsSchema.safeParse(log.args);
        if (!validatedArgs.success) {
          throw new InvalidContractResult(validatedArgs.error.issues[0].message);
        }
        deltas.push({
          startIndex: validatedArgs.data._startIndex,
          newLeaves: validatedArgs.data._newLeaves.map((leaf) => bigintToHex(leaf))
        });
      }
      return deltas;
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  async fetchNoteEvents(fromBlock, toBlock) {
    try {
      const logs = await this.rpcInteractor.getLogsPaginated({
        address: this.contractAddress,
        events: POOL_VAULT_NOTE_EVENT_ABI,
        fromBlock: fromBlock ? BigInt(fromBlock) : this.deploymentBlock,
        toBlock: toBlock ? BigInt(toBlock) : void 0
      });
      return this.parseNoteEventLogs(logs);
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  async fetchTransactedEvents(fromBlock, toBlock) {
    try {
      const logs = await this.rpcInteractor.getLogsPaginated({
        address: this.contractAddress,
        events: POOL_VAULT_TRANSACTED_EVENT_ABI,
        fromBlock: fromBlock ? BigInt(fromBlock) : this.deploymentBlock,
        toBlock: toBlock ? BigInt(toBlock) : void 0
      });
      return this.parseTransactedEventLogs(logs);
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  async fetchDepositedEvents(fromBlock, toBlock) {
    try {
      const logs = await this.rpcInteractor.getLogsPaginated({
        address: this.contractAddress,
        events: POOL_VAULT_DEPOSITED_EVENT_ABI,
        fromBlock: fromBlock ? BigInt(fromBlock) : this.deploymentBlock,
        toBlock: toBlock ? BigInt(toBlock) : void 0
      });
      return this.parseDepositedEventLogs(logs);
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  async fetchRagequitEvents(fromBlock, toBlock) {
    try {
      const logs = await this.rpcInteractor.getLogsPaginated({
        address: this.contractAddress,
        events: POOL_VAULT_RAGEQUIT_EVENT_ABI,
        fromBlock: fromBlock ? BigInt(fromBlock) : this.deploymentBlock,
        toBlock: toBlock ? BigInt(toBlock) : void 0
      });
      return this.parseRagequitEventLogs(logs);
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  extractSpentNullifiers(logs) {
    const nullifiers = [];
    for (const log of logs) {
      if (log.address.toLowerCase() !== this.contractAddress.toLowerCase()) continue;
      let decoded;
      try {
        decoded = decodeEventLog({
          abi: POOL_VAULT_TRANSACTED_EVENT_ABI,
          data: log.data,
          topics: log.topics
        });
      } catch {
        continue;
      }
      if (decoded.eventName !== "Transacted") continue;
      const validated = TransactedEventArgsSchema.safeParse(decoded.args);
      if (!validated.success) {
        this.logger?.debug("Skipping malformed Transacted receipt log", {
          txHash: log.transactionHash
        });
        continue;
      }
      for (const nullifierHash of validated.data.nullifierHashes) {
        nullifiers.push(bigintToHex(nullifierHash));
      }
    }
    return nullifiers;
  }
  async encodeRagequit(proof, _asset) {
    return {
      to: this.contractAddress,
      data: encodeFunctionData({
        abi: POOL_VAULT_RAGEQUIT_ABI,
        functionName: "ragequit",
        args: [
          {
            pA: proof.pA,
            pB: proof.pB,
            pC: proof.pC,
            pubSignals: proof.pubSignals
          }
        ]
      }),
      value: "0x0"
    };
  }
  async encodeTransact(proof, transactPubSignals, transactParams, noteData, _asset) {
    return {
      to: this.contractAddress,
      data: encodeFunctionData({
        abi: POOL_VAULT_TRANSACT_ABI,
        functionName: "transact",
        args: [
          { pA: proof.pA, pB: proof.pB, pC: proof.pC, pubSignals: transactPubSignals },
          { processor: transactParams.processor, data: transactParams.data },
          noteData
        ]
      }),
      value: "0x0"
    };
  }
  /**
   * @throws {WalletNotAvailable} When walletInteractor is not configured.
   */
  async submit(tx) {
    if (!this.walletInteractor) {
      throw new WalletNotAvailable(
        "PoolVaultInteractor requires a walletInteractor for write operations"
      );
    }
    return this.walletInteractor.sendTransaction(tx);
  }
  parseNoteEventLogs(logs) {
    const events = [];
    for (const log of logs) {
      if (log.eventName !== "Note") continue;
      const noteArgs = NoteDataSchema.safeParse(log.args);
      if (!noteArgs.success) {
        this.logger?.debug("Skipping malformed Note event", {
          txHash: log.transactionHash
        });
        continue;
      }
      try {
        const { ephemeralPubKey, encryptedPayload } = decodeNoteData(
          noteArgs.data.data
        );
        events.push({
          blockNumber: log.blockNumber,
          txHash: log.transactionHash,
          hint: noteArgs.data.hint,
          ephemeralPubKey,
          encryptedPayload
        });
      } catch {
        this.logger?.debug("Skipping Note with undecodable data", {
          txHash: log.transactionHash
        });
      }
    }
    return events;
  }
  parseTransactedEventLogs(logs) {
    const events = [];
    for (const log of logs) {
      if (log.eventName !== "Transacted") continue;
      const validated = TransactedEventArgsSchema.safeParse(log.args);
      if (!validated.success) {
        this.logger?.debug("Skipping malformed Transacted event", {
          txHash: log.transactionHash
        });
        continue;
      }
      events.push({
        blockNumber: log.blockNumber,
        txHash: log.transactionHash,
        outputCommitments: validated.data.outputCommitments.map((c) => bigintToHex(c)),
        nullifierHashes: validated.data.nullifierHashes.map((n) => bigintToHex(n)),
        asset: validated.data.asset,
        withdrawnValue: bigintToHex(validated.data.withdrawnValue),
        caller: validated.data.caller
      });
    }
    return events;
  }
  parseDepositedEventLogs(logs) {
    const events = [];
    for (const log of logs) {
      if (log.eventName !== "Deposited") continue;
      const validated = DepositedEventArgsSchema.safeParse(log.args);
      if (!validated.success) {
        this.logger?.debug("Skipping malformed Deposited event", {
          txHash: log.transactionHash
        });
        continue;
      }
      events.push({
        blockNumber: log.blockNumber,
        txHash: log.transactionHash,
        outputCommitment: bigintToHex(validated.data.outputCommitment),
        asset: validated.data.asset,
        depositedValue: bigintToHex(validated.data.depositedValue),
        caller: validated.data.caller
      });
    }
    return events;
  }
  parseRagequitEventLogs(logs) {
    const events = [];
    for (const log of logs) {
      if (log.eventName !== "Ragequit") continue;
      const validated = RagequitEventArgsSchema.safeParse(log.args);
      if (!validated.success) {
        this.logger?.debug("Skipping malformed Ragequit event", {
          txHash: log.transactionHash
        });
        continue;
      }
      events.push({
        blockNumber: log.blockNumber,
        txHash: log.transactionHash,
        ragequitter: validated.data.ragequitter,
        asset: validated.data.asset,
        commitment: bigintToHex(validated.data.commitment),
        nullifierHash: bigintToHex(validated.data.nullifierHash),
        label: bigintToHex(validated.data.label)
      });
    }
    return events;
  }
};

// packages/evm-sdk/src/services/contractInteractors/EvmEntrypointChainAdapter.ts
import { encodeFunctionData as encodeFunctionData2 } from "viem";
var EvmEntrypointChainAdapter = class {
  rpcInteractor;
  contractAddress;
  walletInteractor;
  /**
   * @throws {InvalidInteractorAddress} When the contract address is invalid.
   */
  constructor(config, deps) {
    const validated = ContractInteractorConfigSchema.safeParse(config);
    if (!validated.success) {
      throw new InvalidInteractorAddress(validated.error.issues[0].message);
    }
    this.rpcInteractor = config.rpcInteractor;
    this.contractAddress = config.contractAddress;
    this.walletInteractor = deps?.walletInteractor;
  }
  getAddress() {
    return this.contractAddress;
  }
  async getPoolVaultAddressRaw() {
    try {
      const result = await this.rpcInteractor.readContract({
        address: this.contractAddress,
        abi: ENTRYPOINT_ABI,
        functionName: "poolVault"
      });
      const safeResult = AddressSchema.safeParse(result);
      if (!safeResult.success) {
        throw new InvalidContractResult(safeResult.error.issues[0].message);
      }
      return safeResult.data;
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  async getASPRegistryAddressRaw() {
    try {
      const result = await this.rpcInteractor.readContract({
        address: this.contractAddress,
        abi: ENTRYPOINT_ABI,
        functionName: "aspRegistry"
      });
      const safeResult = AddressSchema.safeParse(result);
      if (!safeResult.success) {
        throw new InvalidContractResult(safeResult.error.issues[0].message);
      }
      return safeResult.data;
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  async getAssetConfigRaw(asset) {
    try {
      const result = await this.rpcInteractor.readContract({
        address: this.contractAddress,
        abi: ENTRYPOINT_ABI,
        functionName: "assets",
        args: [asset]
      });
      const safeResult = AssetConfigSchema.safeParse(result);
      if (!safeResult.success) {
        throw new InvalidContractResult(safeResult.error.issues[0].message);
      }
      return {
        enabled: safeResult.data.enabled,
        vettingFeeBPS: bigintToHex(safeResult.data.vettingFeeBPS),
        minAmount: bigintToHex(safeResult.data.minAmount),
        maxRelayFee: bigintToHex(safeResult.data.maxRelayFee)
      };
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  async getAllowanceRaw(token, owner, spender) {
    try {
      const result = await this.rpcInteractor.readContract({
        address: token,
        abi: ERC20_ABI,
        functionName: "allowance",
        args: [owner, spender]
      });
      const safeResult = BigIntSchema.safeParse(result);
      if (!safeResult.success) {
        throw new InvalidContractResult(safeResult.error.issues[0].message);
      }
      return safeResult.data;
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  async encodeDeposit(proof, noteData, aspCiphertext, msgValue, _asset) {
    return {
      to: this.contractAddress,
      data: encodeFunctionData2({
        abi: ENTRYPOINT_DEPOSIT_ABI,
        functionName: "deposit",
        args: [
          {
            pA: proof.pA,
            pB: proof.pB,
            pC: proof.pC,
            pubSignals: proof.pubSignals
          },
          { hint: noteData.hint, data: noteData.data },
          aspCiphertext
        ]
      }),
      value: msgValue
    };
  }
  async encodeApprove(token, amount) {
    return {
      to: token,
      data: encodeFunctionData2({
        abi: ERC20_APPROVE_ABI,
        functionName: "approve",
        args: [this.contractAddress, BigInt(amount)]
      }),
      value: "0x0"
    };
  }
  /**
   * @throws {WalletNotAvailable} When walletInteractor is not configured.
   */
  async submit(tx) {
    if (!this.walletInteractor) {
      throw new WalletNotAvailable(
        "EntrypointInteractor requires a walletInteractor for write operations"
      );
    }
    return this.walletInteractor.sendTransaction(tx);
  }
};

// packages/evm-sdk/src/services/contractInteractors/PPYieldTokenInteractor.ts
import { encodeFunctionData as encodeFunctionData3 } from "viem";
var PPYieldTokenInteractor = class {
  rpcInteractor;
  contractAddress;
  logger;
  /**
   * @throws {InvalidInteractorAddress} When the contract address is invalid.
   */
  constructor(config, deps) {
    const validated = ContractInteractorConfigSchema.safeParse(config);
    if (!validated.success) {
      throw new InvalidInteractorAddress(validated.error.issues[0].message);
    }
    this.rpcInteractor = config.rpcInteractor;
    this.contractAddress = config.contractAddress;
    this.logger = deps?.logger;
  }
  /** @inheritdoc IPPYieldTokenInteractor.getAddress */
  getAddress() {
    return this.contractAddress;
  }
  /**
   * @inheritdoc IPPYieldTokenInteractor.exchangeRate
   * @throws {InvalidContractResult} When the result is not a bigint.
   * @throws {ContractCallError} When the RPC call fails.
   */
  async exchangeRate() {
    return this.readUint("exchangeRate", []);
  }
  /**
   * @inheritdoc IPPYieldTokenInteractor.previewDeposit
   * @throws {InvalidContractResult} When the result is not a bigint.
   * @throws {ContractCallError} When the RPC call fails.
   */
  async previewDeposit(assets) {
    return this.readUint("previewDeposit", [assets]);
  }
  /**
   * @inheritdoc IPPYieldTokenInteractor.previewRedeem
   * @throws {InvalidContractResult} When the result is not a bigint.
   * @throws {ContractCallError} When the RPC call fails.
   */
  async previewRedeem(shares) {
    return this.readUint("previewRedeem", [shares]);
  }
  /**
   * @inheritdoc IPPYieldTokenInteractor.encodeRedeem
   * @throws {InvalidYieldAddress} When `receiver` or `owner` is the zero address (a zero receiver
   *   would burn the redeemed aToken).
   */
  encodeRedeem(shares, receiver, owner) {
    if (BigInt(receiver) === 0n) {
      throw new InvalidYieldAddress(
        "redeem receiver is the zero address (would burn assets)"
      );
    }
    if (BigInt(owner) === 0n) {
      throw new InvalidYieldAddress("redeem owner is the zero address");
    }
    return {
      to: this.contractAddress,
      data: encodeFunctionData3({
        abi: PP_YIELD_TOKEN_REDEEM_ABI,
        functionName: "redeem",
        args: [shares, receiver, owner]
      }),
      value: "0x0"
    };
  }
  /**
   * Reads a single-uint256 view function and validates the result.
   *
   * @throws {InvalidContractResult} When the result is not a bigint.
   * @throws {ContractCallError} When the RPC call fails.
   */
  async readUint(functionName, args) {
    try {
      const result = await this.rpcInteractor.readContract({
        address: this.contractAddress,
        abi: PP_YIELD_TOKEN_ABI,
        functionName,
        args
      });
      const safeResult = BigIntSchema.safeParse(result);
      if (!safeResult.success) {
        throw new InvalidContractResult(safeResult.error.issues[0].message);
      }
      return safeResult.data;
    } catch (error) {
      if (error instanceof ContractInteractorBaseError) {
        throw error;
      }
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
};

// packages/evm-sdk/src/services/contractInteractors/ASPRegistryInteractor.ts
var ASPRegistryInteractor = class {
  rpcInteractor;
  contractAddress;
  /**
   * @throws {InvalidInteractorAddress} When the contract address is invalid.
   */
  constructor(config) {
    const validated = ContractInteractorConfigSchema.safeParse(config);
    if (!validated.success) {
      throw new InvalidInteractorAddress(validated.error.issues[0].message);
    }
    this.rpcInteractor = config.rpcInteractor;
    this.contractAddress = config.contractAddress;
  }
  /**
   * @inheritdoc IASPRegistryInteractor.getLatestASPRoot
   * @throws {ContractCallError} When the RPC call fails.
   */
  async getLatestASPRoot() {
    try {
      const result = await this.rpcInteractor.readContract({
        address: this.contractAddress,
        abi: ASP_REGISTRY_ABI,
        functionName: "latestASPRoot"
      });
      if (typeof result !== "bigint") {
        throw new ContractCallError(
          `latestASPRoot returned ${typeof result}, expected bigint`
        );
      }
      return bigintToHex(result);
    } catch (error) {
      if (error instanceof ContractCallError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
  /**
   * @inheritdoc IASPRegistryInteractor.getLatestAssociationSetData
   * @throws {ContractCallError} When the RPC call fails.
   */
  async getLatestAssociationSetData() {
    try {
      const root = await this.getLatestASPRoot();
      const result = await this.rpcInteractor.readContract({
        address: this.contractAddress,
        abi: ASP_REGISTRY_ABI,
        functionName: "latestIPFSCID"
      });
      const cidValidation = HexSchema.safeParse(result);
      if (!cidValidation.success) {
        throw new ContractCallError(
          `latestIPFSCID returned non-hex: ${cidValidation.error.issues[0].message}`
        );
      }
      const cidHex = cidValidation.data.slice(2);
      const cidByteGroups = cidHex.match(/.{1,2}/g);
      if (!cidByteGroups) {
        throw new ContractCallError("latestIPFSCID returned empty bytes");
      }
      const ipfsCID = new TextDecoder().decode(
        Uint8Array.from(cidByteGroups.map((byte) => parseInt(byte, 16)))
      );
      return { root, ipfsCID };
    } catch (error) {
      if (error instanceof ContractCallError) throw error;
      throw new ContractCallError(error instanceof Error ? error.message : String(error));
    }
  }
};
export {
  ASPRegistryInteractor,
  EvmEntrypointChainAdapter,
  EvmPoolVaultChainAdapter,
  PPYieldTokenInteractor
};

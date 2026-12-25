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
var AbstractCryptoService = class {
  /**
   * @inheritdoc ICryptoService.encrypt
   * @throws {InvalidSecret} When the secret hex is invalid.
   */
  encrypt(data, secret, associatedData) {
    const key = this.secretToKey(secret);
    const chacha = managedNonce(xchacha20poly1305)(key, associatedData);
    const ciphertext = chacha.encrypt(data);
    return "0x" + bytesToHex(ciphertext);
  }
  /**
   * @inheritdoc ICryptoService.decrypt
   * @throws {InvalidCipherText} When the hex is invalid or too short.
   * @throws {InvalidSecret} When the secret hex is invalid.
   */
  decrypt(ciphertext, secret, associatedData) {
    const validation = CiphertextSchema.safeParse(ciphertext);
    if (!validation.success) {
      throw new InvalidCipherText(validation.error.issues[0].message);
    }
    const hex = ciphertext.slice(2);
    const bytes = hexToBytes(hex);
    const key = this.secretToKey(secret);
    const chacha = managedNonce(xchacha20poly1305)(key, associatedData);
    return chacha.decrypt(bytes);
  }
  /** @inheritdoc ICryptoService.generateSecret */
  generateSecret() {
    const bytes = randomBytes(48);
    return reduceToBN254Scalar(bytes);
  }
  /**
   * @inheritdoc ICryptoService.derivePaymentRequestKeyPair
   * @throws {InvalidPrivateKey} When viewing private key format is invalid.
   * @throws {InvalidAddress} When owner address format is invalid.
   */
  derivePaymentRequestKeyPair(viewingPrivateKey, ownerAddress, paymentId) {
    const validatedPriv = ViewingPrivateKeySchema.safeParse(viewingPrivateKey);
    if (!validatedPriv.success) {
      throw new InvalidPrivateKey(
        `Invalid Viewing Private Key: ${validatedPriv.error.issues[0].message}`
      );
    }
    const validatedOwner = AddressSchema.safeParse(ownerAddress);
    if (!validatedOwner.success) {
      throw new InvalidAddress(
        `Invalid Owner Address: ${validatedOwner.error.issues[0].message}`
      );
    }
    const ikm = hexToBytes(viewingPrivateKey.slice(2));
    const salt = hexToBytes(ownerAddress.slice(2));
    const info = utf8ToBytes(`${PAYMENT_REQUEST_KEY_INFO}${paymentId}`);
    const raw = hkdf(sha256, ikm, salt, info, KEY_BYTES);
    try {
      return this.keyPairFromBytes(raw);
    } finally {
      ikm.fill(0);
      raw.fill(0);
    }
  }
  /**
   * Runs the layered HKDF tree from a 32-byte appSecret to produce the three protocol keys.
   * Private by design — appSecret is ephemeral and MUST NOT cross the public API surface.
   * Chain-specific only in the viewing-key step, delegated to {@link keyPairFromBytes}.
   */
  deriveKeys(appSecretBytes, revocableKeyIndex) {
    const masterPRK = extract(sha256, appSecretBytes, utf8ToBytes(PROTOCOL_SALT));
    const identityPRK = expand(sha256, masterPRK, utf8ToBytes(IDENTITY_DOMAIN), 32);
    const viewingPRK = expand(sha256, masterPRK, utf8ToBytes(VIEWING_DOMAIN), 32);
    const nullifyingBytes = expand(sha256, identityPRK, utf8ToBytes(NULLIFYING_INFO), 48);
    const privateNullifyingKey = reduceToBN254Scalar(nullifyingBytes);
    const revocableInfo = new Uint8Array([
      ...utf8ToBytes(AUTH0_REVOCABLE_PREFIX),
      ...u64beCounter(revocableKeyIndex)
    ]);
    const revocableBytes = expand(sha256, identityPRK, revocableInfo, 48);
    const privateRevocableKey = reduceToBN254Scalar(revocableBytes);
    const viewingBytes = expand(sha256, viewingPRK, utf8ToBytes(VIEWING_KEY_INFO), 32);
    const { privateKey: viewingPrivateKey, publicKey: viewingPublicKey } = this.keyPairFromBytes(viewingBytes);
    masterPRK.fill(0);
    identityPRK.fill(0);
    viewingPRK.fill(0);
    nullifyingBytes.fill(0);
    revocableBytes.fill(0);
    viewingBytes.fill(0);
    return { privateNullifyingKey, privateRevocableKey, viewingPrivateKey, viewingPublicKey };
  }
  /**
   * Stage 2 of the signature-based derivation: appSecret = HKDF-SHA256(ikm=rootSecret,
   * salt=appIdentifierSalt, info=APP_DERIVATION_INFO, L=32). Output is ephemeral and
   * MUST be zeroized by the caller.
   */
  deriveAppSecret(rootSecret, appIdentifierSalt) {
    return hkdf(sha256, rootSecret, appIdentifierSalt, utf8ToBytes(APP_DERIVATION_INFO), 32);
  }
  /**
   * Derives a 32-byte key from a secret hex string via SHA-256. Used internally by encrypt/decrypt.
   * @throws {InvalidSecret} When hex length is &lt2; or without 0x as prefix.
   */
  secretToKey(secret) {
    const validation = SecretSchema.safeParse(secret);
    if (!validation.success) {
      throw new InvalidSecret(validation.error.issues[0].message);
    }
    const hex = secret.slice(2);
    const bytes = hexToBytes(hex);
    return sha256(bytes).slice(0, KEY_BYTES);
  }
};

// packages/core-sdk/src/services/Groth16Prover.ts
import { groth16 } from "snarkjs";

// packages/core-sdk/src/services/MerkleService.ts
import { LeanIMT } from "@zk-kit/lean-imt";

// packages/core-sdk/src/services/PoseidonHashService.ts
import { buildPoseidon } from "circomlibjs";
var PoseidonHashService = class _PoseidonHashService {
  /**
   * The Poseidon instance.
   * It is built lazily to avoid unnecessary initialization overhead.
   */
  poseidonInstance = null;
  logger;
  /**
   * @param dependencies - Optional dependencies for the PoseidonHashService.
   * @param dependencies.logger - The logger to use.
   */
  constructor(dependencies) {
    this.logger = dependencies?.logger;
  }
  async initialize() {
    try {
      this.logger?.debug("Initializing Poseidon hash service...");
      this.poseidonInstance = await buildPoseidon();
      this.logger?.debug("Poseidon hash service initialized successfully");
      return this;
    } catch (error) {
      this.logger?.error("Error initializing Poseidon hash service", { error });
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new FailedToInitializePoseidon(
        `Failed to initialize Poseidon hash service: ${errorMessage || "Unknown error"}`
      );
    }
  }
  /**
   * @inheritdoc IHashService.hash
   */
  hash(inputs) {
    if (!this.poseidonInstance) {
      throw new HashServiceNotInitialized("Poseidon instance not initialized");
    }
    const validatedInputs = HashInputSchema.safeParse(inputs);
    if (!validatedInputs.success) {
      throw new InvalidHashInputs(
        `Invalid inputs: ${validatedInputs.error.issues[0].message}`
      );
    }
    try {
      this.logger?.debug("Hashing inputs...", { inputCount: inputs.length });
      const montgomeryHash = this.poseidonInstance(inputs);
      const hash = this.poseidonInstance.F.toObject(montgomeryHash);
      this.logger?.debug("Hashed inputs successfully", { hash });
      return `0x${hash.toString(16).padStart(64, "0")}`;
    } catch (error) {
      this.logger?.error("Error hashing inputs", { error });
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new FailedToHashInputs(
        `Failed to hash inputs: ${errorMessage || "Unknown error"}`
      );
    }
  }
  static async create() {
    return new _PoseidonHashService().initialize();
  }
};

// packages/core-sdk/src/services/NoteComputationService.ts
import { bytesToHex as bytesToHex2, hexToBytes as hexToBytes2, randomBytes as randomBytes2 } from "@noble/ciphers/utils.js";
var NoteComputationService = class {
  hashService;
  cryptoService;
  tokenIdFieldSchema;
  logger;
  /**
   * Creates a new NoteComputationService instance.
   * @param config - Required service dependencies.
   * @param config.hashService - The hash service for Poseidon computations.
   * @param config.cryptoService - The crypto service for ECDH, ephemeral keys, and encryption.
   * @param config.tokenIdFieldSchema - Validates a decoded payload's tokenId field.
   * @param dependencies - Optional dependencies.
   * @param dependencies.logger - Optional logger for debug output.
   */
  constructor(config, dependencies) {
    this.hashService = config.hashService;
    this.cryptoService = config.cryptoService;
    this.tokenIdFieldSchema = config.tokenIdFieldSchema ?? AddressSchema;
    this.logger = dependencies?.logger;
  }
  /**
   * @inheritdoc INoteComputationService.computeNoteAddressHash
   */
  computeNoteAddressHash(ownerAddressField, noteSecret) {
    return this.hashService.hash([ownerAddressField, noteSecret]);
  }
  /**
   * @inheritdoc INoteComputationService.computePrecommitment
   */
  computePrecommitment(noteAddressHash, tokenIdField, value) {
    return this.hashService.hash([noteAddressHash, tokenIdField, value, METADATA_STANDARD]);
  }
  /**
   * @inheritdoc INoteComputationService.computeLabel
   */
  computeLabel(precommitment, depositSecret) {
    return this.hashService.hash([precommitment, depositSecret]);
  }
  /**
   * @inheritdoc INoteComputationService.computeFullCommitment
   */
  computeFullCommitment(params) {
    const precommitment = this.computePrecommitment(
      params.noteAddressHash,
      params.tokenId,
      params.value
    );
    return this.hashService.hash([precommitment, params.label]);
  }
  /**
   * @inheritdoc INoteComputationService.computeAuthDigest
   */
  computeAuthDigest(privateRevocableKey) {
    return this.hashService.hash([AUTH_TYPE_DIRECT_KEY, privateRevocableKey]);
  }
  /**
   * @inheritdoc INoteComputationService.computeNullifier
   */
  computeNullifier(privateNullifyingKey, commitment) {
    return this.hashService.hash([privateNullifyingKey, commitment]);
  }
  /**
   * @inheritdoc INoteComputationService.computeLabelHash
   */
  computeLabelHash(label) {
    return this.hashService.hash([label]);
  }
  /**
   * @inheritdoc INoteComputationService.encodeNotePayload
   */
  encodeNotePayload(payload) {
    const rlpHex = encodeHexListRlp([
      NOTE_PAYLOAD_VERSION_HEX,
      KIND_FULL_HEX,
      payload.noteSecret,
      payload.value,
      payload.tokenId,
      payload.label
    ]);
    return hexToBytes2(rlpHex.slice(2));
  }
  /**
   * @inheritdoc INoteComputationService.decodeNotePayload
   * @throws {PayloadDecodeError} If the RLP structure is invalid, the version
   *   is not supported, the v2 kind isn't {@link KIND_FULL}, or the field
   *   count is wrong for the detected version.
   */
  decodeNotePayload(bytes) {
    try {
      const items = decodeHexListRlp(`0x${bytesToHex2(bytes)}`);
      if (items.length === 0) {
        throw new PayloadDecodeError("expected a non-empty RLP list");
      }
      const version = Number(items[0]);
      switch (version) {
        case 1:
          return this.deserializeV1(items);
        case NOTE_PAYLOAD_VERSION:
          return this.deserializeV2(items);
        default:
          throw new PayloadDecodeError(`unsupported NotePayload version ${version}`);
      }
    } catch (error) {
      if (error instanceof PayloadDecodeError) throw error;
      throw new PayloadDecodeError(
        `invalid RLP: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
  /**
   * @inheritdoc INoteComputationService.generateNoteData
   */
  generateNoteData(payload, recipientViewingPubKey, hint) {
    const plaintext = this.encodeNotePayload(payload);
    return this.encryptAndWrap(plaintext, recipientViewingPubKey, hint);
  }
  /**
   * @inheritdoc INoteComputationService.encodePaymentRequestNotePayload
   */
  encodePaymentRequestNotePayload(payload) {
    const rlpHex = encodeHexListRlp([
      NOTE_PAYLOAD_VERSION_HEX,
      KIND_BLIND_HEX,
      payload.noteAddressHash,
      payload.value,
      payload.tokenId,
      payload.label
    ]);
    return hexToBytes2(rlpHex.slice(2));
  }
  /**
   * @inheritdoc INoteComputationService.decodePaymentRequestNotePayload
   * @throws {PayloadDecodeError} If the RLP structure is invalid or the
   *   payload fails {@link BlindNoteRlpSchema} validation (wrong version,
   *   non-blind kind, or wrong field count).
   */
  decodePaymentRequestNotePayload(bytes) {
    try {
      const decoded = decodeHexListRlp(`0x${bytesToHex2(bytes)}`);
      const parsed = BlindNoteRlpSchema.safeParse(decoded);
      if (!parsed.success) {
        throw new PayloadDecodeError(parsed.error.issues[0].message);
      }
      return parsed.data;
    } catch (error) {
      if (error instanceof PayloadDecodeError) throw error;
      throw new PayloadDecodeError(
        `invalid RLP: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
  /**
   * @inheritdoc INoteComputationService.generatePaymentRequestNoteData
   */
  generatePaymentRequestNoteData(payload, recipientViewingPubKey, hint) {
    const plaintext = this.encodePaymentRequestNotePayload(payload);
    return this.encryptAndWrap(plaintext, recipientViewingPubKey, hint);
  }
  /**
   * Encrypts an encoded payload to the recipient's viewing key via a fresh
   * ephemeral X25519 keypair and wraps it as on-chain `NoteData`. Shared by
   * the full-kind (`generateNoteData`) and blind-kind
   * (`generatePaymentRequestNoteData`) paths.
   *
   * No associated data is passed, so the ciphertext is bound to the secret alone and to no
   * chain, vault or event. `ICryptoService.encrypt` accepts one, but supplying it here is a
   * WIRE change rather than a local one: the reader must pass byte-identical bytes, and
   * every payload already on-chain was written without them and is immutable. Requiring the
   * binding on the read side would make those notes undiscoverable, and accepting both
   * forms would leave it unenforced permanently, since the old payloads never age out.
   * Turning it on needs a per-chain block below which the unbound form is still read, agreed
   * with the senders — an SDK release decision, not a change to make from one call site.
   */
  encryptAndWrap(plaintext, recipientViewingPubKey, hint) {
    const ephemeralKey = this.cryptoService.generateEphemeralKeyPair();
    const sharedSecret = this.cryptoService.ecdh(
      ephemeralKey.privateKey,
      recipientViewingPubKey
    );
    const encrypted = this.cryptoService.encrypt(plaintext, sharedSecret);
    const data = "0x" + ephemeralKey.publicKey.slice(2) + encrypted.slice(2);
    this.logger?.debug("Generated NoteData", { dataLength: data.length });
    const resolvedHint = hint ?? "0x" + bytesToHex2(randomBytes2(32));
    return { hint: resolvedHint, data };
  }
  /**
   * Decodes the legacy v1 layout (kept decode-only for backward compatibility
   * with notes already on-chain): `RLP([0x01, noteSecret, value, tokenId, label])`.
   * No kind byte. The SDK no longer emits this version; see
   * {@link encodeNotePayload} for the v2 layout used by new payloads.
   */
  deserializeV1(items) {
    const fields = items.slice(1);
    if (fields.length !== 4) {
      throw new PayloadDecodeError(`v1 expects 4 fields, got ${fields.length}`);
    }
    return this.toNotePayload(fields);
  }
  /**
   * Validates the four decoded fields by shape before trusting them. RLP strips leading zeros,
   * so a short `tokenId` would otherwise be cast to `Address` and only fail later in `addNote` —
   * which, with the discovery cursor left un-advanced, retries the same bad event forever. A
   * `PayloadDecodeError` here is caught by the scan as "not mine" and skipped cleanly instead.
   *
   * `tokenId` here is always the FIELD-CONVERTED value (`IAddressFieldConverter.toTokenIdField`),
   * not a literal chain address — EVM's converter is the identity, so it happens to always be a
   * full 20-byte `Address`, but Stellar's is a 160-bit-masked field element whose RLP encoding
   * legitimately strips to fewer than 40 hex chars whenever its high byte is zero. The check
   * below keeps the same "reject obviously-garbage RLP" defense (bounded to the same 160-bit /
   * 20-byte width `Num2Bits(160)` enforces in the shared circuit) without assuming every chain's
   * converted value is exactly that width.
   */
  toNotePayload(fields) {
    const noteSecret = SecretSchema.safeParse(fields[0]);
    if (!noteSecret.success) {
      throw new PayloadDecodeError(
        `invalid noteSecret: ${noteSecret.error.issues[0].message}`
      );
    }
    const value = HexSchema.safeParse(fields[1]);
    if (!value.success) {
      throw new PayloadDecodeError(`invalid value: ${value.error.issues[0].message}`);
    }
    const tokenId = this.tokenIdFieldSchema.safeParse(fields[2]);
    if (!tokenId.success) {
      throw new PayloadDecodeError(`invalid tokenId: ${tokenId.error.issues[0].message}`);
    }
    const label = HexSchema.safeParse(fields[3]);
    if (!label.success || label.data.length !== 66) {
      throw new PayloadDecodeError("invalid label: expected a 32-byte hash (64 hex chars)");
    }
    return {
      noteSecret: noteSecret.data,
      value: value.data,
      tokenId: tokenId.data,
      label: label.data
    };
  }
  /**
   * Decodes the current v2 layout: `RLP([0x02, kind, noteSecret, value, tokenId, label])`.
   * Asserts `kind === KIND_FULL`; rejects `KIND_BLIND` (payment-request) so a
   * cross-kind event silent-skips through the discovery path. Symmetric with
   * the blind-kind dispatch in {@link decodePaymentRequestNotePayload}.
   */
  deserializeV2(items) {
    const kind = Number(items[1]);
    if (kind !== KIND_FULL) {
      throw new PayloadDecodeError(`expected kind ${KIND_FULL} (full), got ${kind}`);
    }
    const fields = items.slice(2);
    if (fields.length !== 4) {
      throw new PayloadDecodeError(`full kind expects 4 fields, got ${fields.length}`);
    }
    return this.toNotePayload(fields);
  }
};

// packages/core-sdk/src/services/PaymentRequestService.ts
var DEFAULT_SLOT_COUNT = 5;
var PaymentRequestService = class {
  ownerAddress;
  cryptoService;
  hashService;
  noteComputationService;
  keystoreManager;
  storageAdapter;
  expiryMs;
  logger;
  requests;
  constructor(config, dependencies) {
    this.ownerAddress = config.ownerAddress;
    this.cryptoService = config.cryptoService;
    this.hashService = config.hashService;
    this.noteComputationService = config.noteComputationService;
    this.keystoreManager = config.keystoreManager;
    this.storageAdapter = config.storageAdapter;
    this.expiryMs = config.requestExpiryMs ?? DEFAULT_REQUEST_EXPIRY_MS;
    if (!Number.isSafeInteger(this.expiryMs) || this.expiryMs <= 0) {
      throw new InvalidPaymentRequestParams(
        `requestExpiryMs must be a positive safe integer (got ${String(config.requestExpiryMs)})`
      );
    }
    this.logger = dependencies?.logger;
    this.requests = /* @__PURE__ */ new Map();
    this.logger?.debug("PaymentRequestService initialized");
  }
  /**
   * @inheritdoc IPaymentRequestService.loadFromStorage
   */
  async loadFromStorage() {
    const state = await this.storageAdapter.getState();
    if (!state) {
      this.logger?.debug("No existing PaymentRequestService state found in storage");
      return;
    }
    this.requests = new Map(state.requests.map((r) => [r.paymentId, this.hydrate(r)]));
    this.logger?.debug("Loaded PaymentRequestService state from storage", {
      requestCount: this.requests.size
    });
  }
  /**
   * @inheritdoc IPaymentRequestService.generate
   * @throws {InvalidPaymentRequestParams} If the parameters fail schema validation.
   */
  async generate(params) {
    const validated = GeneratePaymentRequestParamsSchema.safeParse(params);
    if (!validated.success) {
      throw new InvalidPaymentRequestParams(validated.error.issues[0].message);
    }
    const slotCount = validated.data.slots ?? DEFAULT_SLOT_COUNT;
    const createdAt = bigintToHex(BigInt(Date.now()));
    const paymentId = this.cryptoService.generateSecret();
    const paymentKeyPair = this.derivePaymentKeyPair(paymentId);
    const tag = this.hashService.hash([paymentId]);
    const noteSecretsMap = /* @__PURE__ */ new Map();
    for (let i = 0; i < slotCount; i++) {
      const noteSecret = this.cryptoService.generateSecret();
      const noteAddressHash = this.noteComputationService.computeNoteAddressHash(
        this.ownerAddress,
        noteSecret
      );
      noteSecretsMap.set(noteAddressHash, noteSecret);
    }
    const record = {
      paymentId,
      noteAddressHashes: Array.from(noteSecretsMap.keys()),
      noteSecretsMap,
      amount: validated.data.amount,
      tokenId: validated.data.tokenId,
      tag,
      paymentPubKey: paymentKeyPair.publicKey,
      paymentPrivKey: paymentKeyPair.privateKey,
      recipientAddress: this.ownerAddress,
      status: "OPEN",
      createdAt,
      // Stamped at creation rather than recomputed from `createdAt` on every scan. A record
      // written before scan-expiry existed carries no `expiresAt` and is therefore never
      // expired — see `isPastDeadline`. Recomputing instead would retroactively drop every
      // pre-existing request older than the window out of the scan set on upgrade.
      expiresAt: bigintToHex(BigInt(createdAt) + BigInt(this.expiryMs)),
      fulfilledByCommitments: [],
      consumedSlots: []
    };
    this.requests.set(paymentId, record);
    await this.persist();
    this.logger?.debug("Generated payment request", {
      paymentId,
      tag,
      slots: slotCount
    });
    return record;
  }
  /**
   * @inheritdoc IPaymentRequestService.list
   */
  async list(filter) {
    const all = Array.from(this.requests.values());
    if (!filter?.status) return all;
    return all.filter((r) => r.status === filter.status);
  }
  /**
   * @inheritdoc IPaymentRequestService.getOpenRequests
   */
  async getOpenRequests() {
    return this.list({ status: "OPEN" });
  }
  /**
   * @inheritdoc IPaymentRequestService.getScannableRequests
   */
  async getScannableRequests() {
    return Array.from(this.requests.values()).filter(
      (r) => r.status !== "ARCHIVED" && r.scanRetiredAt === void 0
    );
  }
  /**
   * @inheritdoc IPaymentRequestService.markScanRetired
   */
  async markScanRetired(coveredThroughMs) {
    const coveredMs = BigInt(coveredThroughMs);
    const retired = [];
    for (const record of this.requests.values()) {
      if (record.scanRetiredAt !== void 0) continue;
      if (!this.isPastDeadline(record, coveredMs)) continue;
      record.scanRetiredAt = coveredThroughMs;
      retired.push(record.paymentId);
    }
    if (retired.length === 0) return;
    try {
      await this.persist();
    } catch (error) {
      for (const paymentId of retired) {
        const record = this.requests.get(paymentId);
        if (record?.scanRetiredAt === coveredThroughMs) delete record.scanRetiredAt;
      }
      throw error;
    }
    this.logger?.debug("Retired payment requests from the scan set", {
      coveredThroughMs,
      paymentIds: retired
    });
  }
  /**
   * @inheritdoc IPaymentRequestService.markFulfilled
   * @throws {PaymentRequestNotFoundError} If no request exists with the given paymentId.
   */
  async markFulfilled(paymentId, fulfillment) {
    const record = this.requests.get(paymentId);
    if (!record) throw new PaymentRequestNotFoundError(paymentId);
    const { commitment, noteAddressHash, value } = fulfillment;
    if (record.fulfilledByCommitments.includes(commitment)) {
      this.logger?.debug("Skipping duplicate fulfillment", { paymentId, commitment });
      return;
    }
    record.fulfilledByCommitments.push(commitment);
    const isGenuineSlotConsumption = BigInt(value) > 0n && record.noteSecretsMap.has(noteAddressHash) && !record.consumedSlots.includes(noteAddressHash);
    if (isGenuineSlotConsumption) {
      record.consumedSlots.push(noteAddressHash);
      if (record.status === "OPEN") record.status = "FULFILLED";
    }
    await this.persist();
    this.logger?.debug("Marked payment request fulfillment", {
      paymentId,
      commitment,
      consumedSlot: isGenuineSlotConsumption,
      consumedSlots: record.consumedSlots.length,
      totalCommitments: record.fulfilledByCommitments.length
    });
  }
  /**
   * @inheritdoc IPaymentRequestService.archive
   * @throws {PaymentRequestNotFoundError} If no request exists with the given paymentId.
   */
  async archive(paymentId) {
    const record = this.requests.get(paymentId);
    if (!record) throw new PaymentRequestNotFoundError(paymentId);
    if (record.status === "ARCHIVED") {
      this.logger?.debug("Skipping archive of already-archived request", { paymentId });
      return;
    }
    record.status = "ARCHIVED";
    await this.persist();
    this.logger?.debug("Archived payment request", { paymentId });
  }
  /**
   * @inheritdoc IPaymentRequestService.clear
   */
  async clear() {
    this.requests.clear();
    await this.storageAdapter.clearState();
    this.logger?.debug("Cleared PaymentRequestService state");
  }
  /**
   * @inheritdoc IPaymentRequestService.exportState
   */
  exportState() {
    return Array.from(this.requests.values()).map((r) => {
      const stored = this.dehydrate(r);
      return { ...stored, noteSecretsMap: Array.from(stored.noteSecretsMap.entries()) };
    });
  }
  /**
   * @inheritdoc IPaymentRequestService.importState
   * @throws {InvalidPaymentRequestState} If the snapshot fails schema validation.
   */
  async importState(records) {
    const parsed = PaymentRequestServiceStateSchema.safeParse({ requests: records });
    if (!parsed.success) {
      throw new InvalidPaymentRequestState(parsed.error.issues[0].message);
    }
    this.requests = new Map(parsed.data.requests.map((r) => [r.paymentId, this.hydrate(r)]));
    await this.persist();
    this.logger?.debug("Imported PaymentRequestService state", {
      requestCount: this.requests.size
    });
  }
  async persist() {
    const stripped = Array.from(this.requests.values()).map((r) => this.dehydrate(r));
    await this.storageAdapter.saveState({ requests: stripped });
  }
  /**
   * Whether `nowMs` is past the request's scan deadline: `expiresAt` plus
   * {@link SCAN_EXPIRY_GRACE_MS}.
   *
   * This is no longer, by itself, what removes a request from the scan set. The clock
   * passing says nothing about whether a payment made before the deadline was looked for,
   * and that payment is on-chain and matchable forever, so a recipient who scans late
   * would otherwise never find it. `markScanRetired` applies this to a timestamp the scan
   * has actually covered, and the resulting `scanRetiredAt` stamp is what
   * `getScannableRequests` consults.
   *
   * `createdAt` and the configured window are NOT consulted here — see the body for why, and note the consequence: changing `requestExpiryMs` never
   * re-dates an existing record.
   *
   * This is deliberately LATER than the sender-side deadline enforced by
   * `PoolSessionTransfer.prepareFulfillPaymentRequest`, which refuses at `expiresAt` exactly.
   * The two are not meant to agree: the grace covers the interval between a sender passing
   * that check and their transaction actually landing.
   */
  isPastDeadline(record, nowMs) {
    if (record.expiresAt === void 0) return false;
    return nowMs > BigInt(record.expiresAt) + BigInt(SCAN_EXPIRY_GRACE_MS);
  }
  /** Stored record → in-memory record: re-derive the non-persisted private key. */
  hydrate(stored) {
    return {
      ...stored,
      // Pre-#600 snapshots persisted without `consumedSlots`; default so they hydrate cleanly.
      consumedSlots: stored.consumedSlots ?? [],
      paymentPrivKey: this.derivePaymentPrivKey(stored.paymentId)
    };
  }
  /** In-memory record → stored record: drop the re-derivable private key. */
  dehydrate({
    paymentPrivKey: _omit,
    ...stored
  }) {
    return stored;
  }
  derivePaymentKeyPair(paymentId) {
    const viewingKeyPair = this.keystoreManager.getViewingKeyPair();
    return this.cryptoService.derivePaymentRequestKeyPair(
      viewingKeyPair.privateKey,
      this.ownerAddress,
      paymentId
    );
  }
  derivePaymentPrivKey(paymentId) {
    return this.derivePaymentKeyPair(paymentId).privateKey;
  }
};

// packages/core-sdk/src/services/KeystoreManager.ts
import { hexToBytes as hexToBytes3 } from "@noble/ciphers/utils.js";
import { x25519 } from "@noble/curves/ed25519.js";
import { secp256k1 } from "@noble/curves/secp256k1.js";

// packages/core-sdk/src/services/poolSessions/PoolSessionTransfer.ts
var PoolSessionTransfer = class {
  ownerAddress;
  core;
  relayerInteractor;
  rpcInteractor;
  cryptoService;
  noteComputationService;
  keystoreInteractor;
  paymentRequestService;
  preparedTxVerifier;
  addressFieldConverter;
  schemas;
  logger;
  hasWarnedDeprecatedNoteAddressHash = false;
  constructor(config, deps) {
    this.core = config.core;
    this.relayerInteractor = config.relayerInteractor;
    this.rpcInteractor = config.rpcInteractor;
    this.cryptoService = config.cryptoService;
    this.noteComputationService = config.noteComputationService;
    this.keystoreInteractor = config.keystoreInteractor;
    this.paymentRequestService = config.paymentRequestService;
    this.preparedTxVerifier = config.preparedTxVerifier;
    this.addressFieldConverter = config.addressFieldConverter;
    this.ownerAddress = config.ownerAddress;
    this.schemas = makePoolSessionTransferSchemas(
      config.addressSchema,
      EMPTY_ADDRESS
    );
    this.logger = deps?.logger;
  }
  /**
   * @inheritdoc IPoolSessionTransfer.prepareColdStartTransfer
   * @throws {InvalidTransactParams} When the parameters fail validation.
   * @throws {TransactNoteNotActive} When an input note is not ACTIVE.
   * @throws {InsufficientTransactValue} When input notes don't cover the transfer amount.
   */
  async prepareColdStartTransfer(params) {
    const validated = this.schemas.coldStartTransferParamsSchema.safeParse(params);
    if (!validated.success) {
      throw new InvalidTransactParams(validated.error.issues[0].message);
    }
    const noteSecretsMap = this.generateNoteSecretsMap(
      params.inputCommitments,
      params.recipientEvmAddress
    );
    const recipient = {
      noteAddressHash: Array.from(noteSecretsMap.keys()),
      noteSecretsMap
    };
    return this.buildPrepareTransferResult(params, recipient, params.recipientEvmAddress);
  }
  /**
   * @inheritdoc IPoolSessionTransfer.prepareTransfer
   * @throws {InvalidTransactParams} When the parameters fail validation.
   * @throws {TransactNoteNotActive} When an input note is not ACTIVE.
   * @throws {InsufficientTransactValue} When input notes don't cover the transfer amount.
   */
  async prepareTransfer(params) {
    const validated = this.schemas.transferParamsSchema.safeParse(params);
    if (!validated.success) {
      throw new InvalidTransactParams(validated.error.issues[0].message);
    }
    const recipient = await this.resolveRecipient(params);
    return this.buildPrepareTransferResult(
      params,
      recipient,
      params.recipientDiscoveryData && "evmAddress" in params.recipientDiscoveryData ? params.recipientDiscoveryData.evmAddress : void 0
    );
  }
  /**
   * @inheritdoc IPoolSessionTransfer.relayTransfer
   * @throws {PoolSessionTransactBaseError} When relay execution fails.
   */
  async relayTransfer(params) {
    assertFeeCommitmentLive(params.selectedQuote.quote.feeCommitment.expiration);
    const quotedAsset = params.selectedQuote.quote.feeCommitment.asset;
    if (String(quotedAsset).toLowerCase() !== String(params.tokenId).toLowerCase()) {
      throw new InvalidTransactParams(
        `feeCommitment.asset ${quotedAsset} does not match transfer tokenId ${params.tokenId}`
      );
    }
    const transactParams = {
      processor: params.selectedQuote.relayerInfo.address,
      data: params.selectedQuote.quote.feeCommitment.data
    };
    const feeAmount = bigintToHex(BigInt(params.selectedQuote.quote.feeCommitment.feeAmount));
    const transact = await this.runPrepareTransact(
      { ...params, feeAmount },
      params.recipient,
      transactParams,
      params.selectedQuote.relayerInfo.address,
      params.selectedQuote.relayerInfo.address
    );
    const relayerResult = await this.relayerInteractor.relayTransfer(
      params.selectedQuote.relayerInfo,
      {
        signedFeeCommitment: params.selectedQuote.quote.feeCommitment,
        proof: transact.proof,
        noteData: transact.notesData,
        inputNullifierNumber: transact.spentNotes.length,
        outputCommitmentNumber: transact.changePendingNotes.length + transact.recipientPendingNotes.length
      }
    );
    const txReceipt = await this.rpcInteractor.waitForTransactionReceipt(relayerResult);
    return this.finalizeTransfer(
      transact.spentNotes,
      transact.spentNullifiers,
      transact.changePendingNotes,
      transact.recipientPendingNotes,
      txReceipt,
      params.recipient,
      params.recipientEvmAddress
    );
  }
  /**
   * @inheritdoc IPoolSessionTransfer.transfer
   */
  async transfer(params) {
    const result = await this.prepareTransfer(params);
    return this.executeTransfer(result.executeOptions);
  }
  /**
   * @inheritdoc IPoolSessionTransfer.executeTransfer
   */
  async executeTransfer(opts) {
    this.preparedTxVerifier.assertMatches(opts.transactTx, {
      to: this.core.poolAddress,
      operation: "transact"
    });
    const txHash = await this.core.submit(opts.transactTx);
    const txReceipt = await this.rpcInteractor.waitForTransactionReceipt(txHash);
    return this.finalizeTransfer(
      opts.spentNotes,
      opts.spentNullifiers,
      opts.changePendingNotes,
      opts.recipientPendingNotes,
      txReceipt,
      opts.recipient,
      opts.recipientEvmAddress
    );
  }
  /**
   * @inheritdoc IPoolSessionTransfer.generatePaymentRequest
   * @throws {InvalidPaymentRequestParams} When parameters fail validation.
   */
  async generatePaymentRequest(params) {
    const record = await this.paymentRequestService.generate(params);
    return {
      paymentId: record.paymentId,
      noteAddressHashes: record.noteAddressHashes,
      amount: record.amount,
      tokenId: record.tokenId,
      tag: record.tag,
      paymentPubKey: record.paymentPubKey,
      // Carried, not dropped: this is the ONLY path that produces a shareable request, so
      // omitting the stamp here would silently make every request the SDK hands out
      // unexpirable to the sender (`undefined` means "predates the policy") while the
      // recipient still drops it from the scan set shortly after `expiresAt` — reintroducing
      // the invisible-payment loss #600 exists to prevent. Spread conditionally so a legacy
      // record with no stamp yields no key at all rather than an explicit `undefined`,
      // which would survive into the QR/link encoding as a spurious field.
      ...record.expiresAt !== void 0 ? { expiresAt: record.expiresAt } : {}
    };
  }
  /**
   * @inheritdoc IPoolSessionTransfer.prepareFulfillPaymentRequest
   * @throws {InvalidTransactParams} When parameters fail validation.
   * @throws {PaymentRequestExpired} When the request's `expiresAt` has passed.
   */
  async prepareFulfillPaymentRequest(params) {
    const validated = FulfillPaymentRequestParamsSchema.safeParse(params);
    if (!validated.success) {
      throw new InvalidTransactParams(validated.error.issues[0].message);
    }
    const { paymentRequest, inputCommitments, relayAddress, feeAmount, processorAddress } = validated.data;
    if (paymentRequest.expiresAt !== void 0) {
      const nowMs = BigInt(Date.now());
      if (nowMs > BigInt(paymentRequest.expiresAt)) {
        throw new PaymentRequestExpired(paymentRequest.expiresAt, nowMs);
      }
    }
    return this.prepareTransfer({
      inputCommitments,
      amount: paymentRequest.amount,
      tokenId: paymentRequest.tokenId,
      relayAddress,
      feeAmount,
      processorAddress,
      recipientDiscoveryData: {
        publicViewingKey: paymentRequest.paymentPubKey,
        noteAddressHashes: paymentRequest.noteAddressHashes,
        hint: paymentRequest.tag
      }
    });
  }
  /**
   * Resolves the user-supplied recipient identity into the canonical
   * {@link ResolvedTransferRecipient} consumed by the orchestrator.
   *
   * For the `evmAddress` branch, an unregistered viewing key (returned as
   * `0x0` by the on-chain keystore mapping) throws
   * {@link RecipientViewingKeyUnregistered} by default. Callers can opt into
   * the silent out-of-band downgrade by setting
   * `recipientDiscoveryData.allowOutOfBandFallback = true`; when they do,
   * they are responsible for delivering `recipientNotes` to the recipient
   * — discarding them locks the funds permanently.
   * RPC errors propagate.
   */
  async resolveRecipient(params) {
    if (params.recipientNoteAddressHash) {
      this.warnDeprecatedNoteAddressHash();
      return { noteAddressHash: params.recipientNoteAddressHash };
    }
    if (params.recipientNoteAddressHashByLabel) {
      const noteAddressHashByLabel = params.recipientNoteAddressHashByLabel;
      return {
        noteAddressHash: Array.from(noteAddressHashByLabel.values()),
        noteAddressHashByLabel
      };
    }
    const data = params.recipientDiscoveryData;
    if ("publicViewingKey" in data) {
      if ("noteAddressHashes" in data) {
        return {
          noteAddressHash: data.noteAddressHashes,
          publicViewingKey: data.publicViewingKey,
          hint: data.hint
        };
      }
      return {
        noteAddressHash: Array.from(data.noteSecretsMap.keys()),
        noteSecretsMap: data.noteSecretsMap,
        publicViewingKey: data.publicViewingKey,
        hint: data.hint
      };
    }
    const noteSecretsMap = data.noteSecretsMap ?? this.generateNoteSecretsMap(params.inputCommitments, data.evmAddress);
    this.assertNoteSecretsMapBinding(noteSecretsMap, data.evmAddress);
    const noteAddressHash = Array.from(noteSecretsMap.keys());
    const resolved = await resolveRecipientViewingKey(
      data.evmAddress,
      this.keystoreInteractor,
      {
        allowOutOfBandFallback: data.allowOutOfBandFallback,
        onUnregistered: (evmAddress) => new RecipientViewingKeyUnregistered(`${evmAddress}`)
      }
    );
    if (resolved.kind === "outOfBand") {
      this.logger?.warn(
        "Recipient viewing key not registered \u2014 falling back to out-of-band (caller opted in)",
        { recipientEvmAddress: data.evmAddress }
      );
      return {
        noteAddressHash,
        noteSecretsMap
      };
    }
    return {
      noteAddressHash,
      noteSecretsMap,
      publicViewingKey: resolved.publicViewingKey
    };
  }
  /**
   * Emits a once-per-instance deprecation warning for the positional
   * `recipientNoteAddressHash: Hash[]` input. Callers should migrate to
   * {@link TransferParams.recipientNoteAddressHashByLabel}, which keys by
   * label name and removes the implicit-ordering footgun.
   */
  warnDeprecatedNoteAddressHash() {
    if (this.hasWarnedDeprecatedNoteAddressHash) return;
    this.hasWarnedDeprecatedNoteAddressHash = true;
    this.logger?.warn(
      "TransferParams.recipientNoteAddressHash is deprecated \u2014 use recipientNoteAddressHashByLabel (Map<Label, Hash>) instead. The positional array silently misaligns recipient hashes when callers do not match the SDK's internal first-occurrence label iteration order."
    );
  }
  /**
   * Single shared pipeline behind prepareTransfer and prepareColdStartTransfer:
   * fetches relayer quotes, runs the orchestrator, and bundles the executeOptions
   * + per-relayer relayOptions.
   */
  async buildPrepareTransferResult(base, recipient, recipientEvmAddress) {
    await this.core.warmMerkleCaches();
    const quotes = await this.getTransferRelayerQuotes(base.tokenId);
    const transact = await this.runPrepareTransact(base, recipient);
    return {
      executeOptions: {
        transactTx: transact.transactTx,
        spentNotes: transact.spentNotes,
        spentNullifiers: transact.spentNullifiers,
        changePendingNotes: transact.changePendingNotes,
        recipientPendingNotes: this.enrichRecipientPendingNotes(
          transact.recipientPendingNotes,
          recipient,
          recipientEvmAddress
        ),
        recipient,
        recipientEvmAddress
      },
      relayOptions: quotes.map((selectedQuote) => ({
        inputCommitments: base.inputCommitments,
        amount: base.amount,
        tokenId: base.tokenId,
        relayAddress: base.relayAddress,
        feeAmount: base.feeAmount,
        processorAddress: base.processorAddress,
        recipient,
        recipientEvmAddress,
        selectedQuote
      }))
    };
  }
  /** Wraps {@link ITransactOrchestrator.prepareTransact} with shared default-resolution. */
  async runPrepareTransact(base, recipient, transactParams, relayAddress, processorAddress) {
    const resolvedRelay = relayAddress ?? base.relayAddress ?? this.ownerAddress;
    const resolvedProcessor = processorAddress ?? base.processorAddress ?? this.ownerAddress;
    const feeAmount = base.feeAmount ?? "0x0";
    return this.core.prepareTransact({
      inputCommitments: base.inputCommitments,
      amount: base.amount,
      tokenId: base.tokenId,
      relayAddress: resolvedRelay,
      processorAddress: resolvedProcessor,
      recipientAddress: resolvedRelay,
      amountOut: feeAmount,
      feeAmount,
      transactParams,
      recipient
    });
  }
  /**
   * Persists post-tx state and, when the recipient is non-blind, returns the
   * recipient notes enriched with the on-chain block timestamp so the caller
   * can deliver them out-of-band or hand them to {@link IPoolSessionExport.importReceivedNote}.
   */
  async finalizeTransfer(spentNotes, spentNullifiers, changePendingNotes, recipientPendingNotes, txReceipt, recipient, recipientEvmAddress) {
    if (!txReceipt.status) return { txReceipt };
    const spentNullifiersConfirmed = await this.core.persistNoteUpdates(
      spentNotes,
      changePendingNotes,
      txReceipt.txHash,
      {
        expectedNullifiers: spentNullifiers,
        receiptLogs: txReceipt.logs
      }
    );
    if (!recipient.noteSecretsMap) return { txReceipt, spentNullifiersConfirmed };
    const enriched = this.enrichRecipientPendingNotes(
      recipientPendingNotes,
      recipient,
      recipientEvmAddress
    );
    const recipientNotes = await this.core.prepareRecipientNotes(enriched, txReceipt.txHash);
    return { txReceipt, recipientNotes, spentNullifiersConfirmed };
  }
  /**
   * Decorates recipient pending notes with the noteSecret from the resolved recipient
   * and the supplied address (so an out-of-band recipient can import the note
   * with a valid `ownerAddress` for downstream flows like ragequit). No-op for the
   * blind variant (no `noteSecretsMap`).
   */
  enrichRecipientPendingNotes(recipientPendingNotes, recipient, recipientEvmAddress) {
    const noteSecretsMap = recipient.noteSecretsMap;
    if (!noteSecretsMap) return recipientPendingNotes;
    const ownerAddress = recipientEvmAddress ?? EMPTY_ADDRESS;
    return recipientPendingNotes.map((note) => ({
      ...note,
      isOwned: true,
      ownerAddress,
      noteSecret: noteSecretsMap.get(note.noteAddressHash) ?? EMPTY_BYTES32
    }));
  }
  getTransferRelayerQuotes = (tokenId) => settleTransferRelayerQuotes(
    this.relayerInteractor,
    { asset: tokenId, commit: true },
    this.logger
  );
  /**
   * Throws when any (key, secret) pair in the supplied map does not satisfy
   * `key == Poseidon(evmAddress, secret)`. The recipient's discovery flow
   * recomputes the commitment from its decrypted secret; a mismatched map
   * would create on-chain commitments the recipient cannot spend.
   *
   * @throws {InvalidTransactParams} If any entry is mismatched.
   */
  assertNoteSecretsMapBinding(noteSecretsMap, evmAddress) {
    for (const [providedHash, secret] of noteSecretsMap.entries()) {
      const expected = this.noteComputationService.computeNoteAddressHash(
        this.addressFieldConverter.toField(evmAddress),
        secret
      );
      if (BigInt(expected) !== BigInt(providedHash)) {
        throw new InvalidTransactParams(
          `noteSecretsMap key ${providedHash} does not equal Poseidon(${evmAddress}, secret)`
        );
      }
    }
  }
  generateNoteSecretsMap(inputCommitments, evmAddress) {
    return new Map(
      inputCommitments.map(() => {
        const noteSecret = this.cryptoService.generateSecret();
        const noteAddressHash = this.noteComputationService.computeNoteAddressHash(
          this.addressFieldConverter.toField(evmAddress),
          noteSecret
        );
        return [noteAddressHash, noteSecret];
      })
    );
  }
};

// packages/core-sdk/src/utils/PinoLogger.ts
import pino from "pino";

// packages/core-sdk/src/utils/BigInt.ts
var bigintToHex = (value) => {
  return `0x${value.toString(16).padStart(64, "0")}`;
};

// packages/core-sdk/src/utils/NoteDataCodec.ts
var EPHEMERAL_PUBKEY_BYTES = 32;
var EPHEMERAL_PUBKEY_HEX_CHARS = EPHEMERAL_PUBKEY_BYTES * 2;

// packages/core-sdk/src/constant/KeyDerivation.ts
var PROTOCOL_SALT = "PP_V2";
var IDENTITY_DOMAIN = "IDENTITY";
var VIEWING_DOMAIN = "VIEWING";
var NULLIFYING_INFO = "NULLIFYING";
var AUTH0_REVOCABLE_PREFIX = "AUTH0:REVOCABLE";
var VIEWING_KEY_INFO = "VIEWING_KEY";
var BN254_SCALAR_MODULUS = 21888242871839275222246405745257275088548364400416034343698204186575808495617n;
var APP_IDENTIFIER = "TODO-privacy-pools-v2";
var ROOT_DERIVATION_INFO = "Standardized-Secret-Derivation-v1-Root";
var APP_DERIVATION_INFO = "Standardized-Secret-Derivation-v1-App";
var PAYMENT_REQUEST_KEY_INFO = "payment-request-key/";

// packages/core-sdk/src/errors/CryptoService.ts
var CryptoServiceBaseError = class extends Error {
  /** @param reason - Short description of the error. */
  constructor(reason) {
    super(reason);
    this.name = "CryptoServiceBaseError";
  }
};
var InvalidSecret = class extends CryptoServiceBaseError {
  /** @param reason - Short description of the error. */
  constructor(reason) {
    super(`Invalid secret: ${reason}`);
    this.name = "InvalidSecret";
  }
};
var InvalidCipherText = class extends CryptoServiceBaseError {
  /** @param reason - Short description (e.g. "too short (missing nonce or tag)"). */
  constructor(reason) {
    super(`Invalid ciphertext: ${reason}`);
    this.name = "InvalidCipherText";
  }
};
var InvalidPrivateKey = class extends CryptoServiceBaseError {
  /** @param reason - Short description (e.g. "value out of valid range"). */
  constructor(reason) {
    super(`Invalid private key: ${reason}`);
    this.name = "InvalidPrivateKey";
  }
};
var InvalidPublicKey = class extends CryptoServiceBaseError {
  /** @param reason - Short description (e.g. "point not on curve"). */
  constructor(reason) {
    super(`Invalid public key: ${reason}`);
    this.name = "InvalidPublicKey";
  }
};
var ECDHComputationError = class extends CryptoServiceBaseError {
  /** @param reason - Short description (e.g. "result is point at infinity"). */
  constructor(reason) {
    super(`ECDH computation failed: ${reason}`);
    this.name = "ECDHComputationError";
  }
};

// packages/core-sdk/src/utils/KeyDerivationHelpers.ts
function bytesToBigIntBE(bytes) {
  let result = 0n;
  for (const byte of bytes) {
    result = result << 8n | BigInt(byte);
  }
  return result;
}
function u64beCounter(n) {
  const bytes = new Uint8Array(8);
  let val = n;
  for (let i = 7; i >= 0; i--) {
    bytes[i] = Number(val & 0xffn);
    val >>= 8n;
  }
  return bytes;
}
function reduceToBN254Scalar(bytes) {
  const reduced = bytesToBigIntBE(bytes) % BN254_SCALAR_MODULUS;
  return bigintToHex(reduced);
}
function clampToCurve25519(bytes) {
  if (bytes.length !== 32) {
    throw new CryptoServiceBaseError(`clampToCurve25519 expects 32 bytes, got ${bytes.length}`);
  }
  const clamped = new Uint8Array(bytes);
  clamped[0] &= 248;
  clamped[31] &= 127;
  clamped[31] |= 64;
  const result = bigintToHex(bytesToBigIntBE(clamped));
  clamped.fill(0);
  return result;
}

// packages/core-sdk/src/utils/Rlp.ts
import { bytesToHex as bytesToHex3, hexToBytes as hexToBytes4 } from "@noble/ciphers/utils.js";
import { RLP } from "@ethereumjs/rlp";
function encodeHexListRlp(items) {
  const encoded = RLP.encode(
    items.map((item) => {
      const stripped = item.slice(2);
      return hexToBytes4(stripped.length % 2 === 0 ? stripped : `0${stripped}`);
    })
  );
  return `0x${bytesToHex3(encoded)}`;
}
function decodeHexListRlp(data) {
  const decoded = RLP.decode(hexToBytes4(data.slice(2)));
  if (!Array.isArray(decoded)) {
    throw new Error("expected an RLP list, got a single byte-string");
  }
  return decoded.map((item) => `0x${bytesToHex3(item)}`);
}

// packages/core-sdk/src/utils/RelayerQuotes.ts
async function settleRelayerQuotes(relayers, fetch2, logger) {
  const settled = await Promise.allSettled(relayers.map(fetch2));
  const result = [];
  const failures = [];
  for (const [index, outcome] of settled.entries()) {
    if (outcome.status === "fulfilled") {
      result.push(outcome.value);
    } else {
      const reason = outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason);
      failures.push(`${relayers[index].name}: ${reason}`);
    }
  }
  if (failures.length > 0) {
    logger?.warn("Some relayers failed to quote", { failures });
  }
  if (relayers.length > 0 && result.length === 0) {
    throw new RelayerRequestFailed(
      `All configured relayers failed to quote: ${failures.join("; ")}`
    );
  }
  logger?.debug("Received relayer quotes", { result });
  return result;
}
async function settleTransferRelayerQuotes(relayerInteractor, params, logger) {
  const relayers = await relayerInteractor.getRelayers();
  return settleRelayerQuotes(
    relayers,
    async (relayer) => ({
      relayerInfo: relayer,
      quote: await relayerInteractor.getTransferQuote(relayer, params)
    }),
    logger
  );
}
function assertFeeCommitmentLive(expirationMs) {
  const nowMs = Date.now();
  if (expirationMs <= nowMs) {
    throw new FeeCommitmentExpired(
      `Fee commitment expired at ${expirationMs}, current time ${nowMs}`
    );
  }
}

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

// packages/core-sdk/src/utils/RecipientKeyResolver.ts
async function resolveRecipientViewingKey(evmAddress, keystoreInteractor, opts) {
  const publicViewingKey = await keystoreInteractor.getViewingKey(evmAddress);
  if (BigInt(publicViewingKey) === 0n) {
    if (!opts.allowOutOfBandFallback) throw opts.onUnregistered(evmAddress);
    return { kind: "outOfBand" };
  }
  return { kind: "discoverable", publicViewingKey };
}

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

// packages/core-sdk/src/errors/HashService.ts
var HashServiceBaseError = class extends Error {
  constructor(reason) {
    super(reason);
    this.name = "HashServiceBaseError";
  }
};
var InvalidHashInputs = class extends HashServiceBaseError {
  constructor(message) {
    super(message);
    this.name = "InvalidHashInputs";
  }
};
var FailedToHashInputs = class extends HashServiceBaseError {
  constructor(message) {
    super(message);
    this.name = "FailedToHashInputs";
  }
};
var HashServiceNotInitialized = class extends HashServiceBaseError {
  constructor(message) {
    super(message);
    this.name = "HashServiceNotInitialized";
  }
};
var FailedToInitializePoseidon = class extends HashServiceBaseError {
  constructor(message) {
    super(message);
    this.name = "FailedToInitializePoseidon";
  }
};

// packages/core-sdk/src/errors/RelayerInteractor.ts
var RelayerInteractorBaseError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "RelayerInteractorBaseError";
  }
};
var RelayerRequestFailed = class extends RelayerInteractorBaseError {
  constructor(message) {
    super(message);
    this.name = "RelayerRequestFailed";
  }
};
var FeeCommitmentExpired = class extends RelayerInteractorBaseError {
  constructor(message) {
    super(message);
    this.name = "FeeCommitmentExpired";
  }
};

// packages/core-sdk/src/errors/PoolSessionTransact.ts
var PoolSessionTransactBaseError = class extends Error {
  /** @param reason - Short description of the error. */
  constructor(reason) {
    super(reason);
    this.name = "PoolSessionTransactBaseError";
  }
};
var InvalidTransactParams = class extends PoolSessionTransactBaseError {
  /**
   * Set only by the throw sites whose `reason` interpolates token amounts, so a
   * caller can render them instead of parsing the sentence. Absent on the many
   * sites that report an address, a chain id or a malformed field.
   */
  amounts;
  /**
   * @param reason - Validation failure detail.
   * @param amounts - The token figures inside `reason`, when it carries any.
   */
  constructor(reason, amounts) {
    super(`Invalid transact params: ${reason}`);
    this.name = "InvalidTransactParams";
    this.amounts = amounts;
  }
};
var RecipientViewingKeyUnregistered = class extends PoolSessionTransactBaseError {
  constructor(recipient) {
    super(
      `Recipient ${recipient} has no on-chain viewing key \u2014 pass allowOutOfBandFallback to opt into out-of-band delivery`
    );
    this.name = "RecipientViewingKeyUnregistered";
  }
};

// packages/core-sdk/src/errors/NoteComputationService.ts
var NoteComputationServiceBaseError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "NoteComputationServiceBaseError";
  }
};
var PayloadDecodeError = class extends NoteComputationServiceBaseError {
  constructor(message) {
    super(message);
    this.name = "PayloadDecodeError";
  }
};

// packages/core-sdk/src/errors/KeyDerivation.ts
var KeyDerivationBaseError = class extends CryptoServiceBaseError {
  constructor(reason) {
    super(reason);
    this.name = "KeyDerivationBaseError";
  }
};
var InvalidSignature = class extends KeyDerivationBaseError {
  /** @param reason - Short description (e.g. "must be 65 bytes (130 hex chars)"). */
  constructor(reason) {
    super(`Invalid signature: ${reason}`);
    this.name = "InvalidSignature";
  }
};
var InvalidAddress = class extends KeyDerivationBaseError {
  /** @param reason - Short description (e.g. "must be 20 bytes (40 hex chars)"). */
  constructor(reason) {
    super(`Invalid address: ${reason}`);
    this.name = "InvalidAddress";
  }
};
var PayloadAddressHashMismatch = class extends KeyDerivationBaseError {
  constructor(reason) {
    super(`Payload addressHash mismatch: ${reason}`);
    this.name = "PayloadAddressHashMismatch";
  }
};

// packages/core-sdk/src/errors/PaymentRequest.ts
var PaymentRequestBaseError = class extends Error {
  /** @param reason - Short description of the error. */
  constructor(reason) {
    super(reason);
    this.name = "PaymentRequestBaseError";
  }
};
var InvalidPaymentRequestParams = class extends PaymentRequestBaseError {
  /** @param message - Description of the validation failure. */
  constructor(message) {
    super(`Invalid payment request params: ${message}`);
    this.name = "InvalidPaymentRequestParams";
  }
};
var PaymentRequestNotFoundError = class extends PaymentRequestBaseError {
  /** @param paymentId - The paymentId that was not found. */
  constructor(paymentId) {
    super(`Payment request not found: ${paymentId}`);
    this.name = "PaymentRequestNotFoundError";
  }
};
var InvalidPaymentRequestState = class extends PaymentRequestBaseError {
  /** @param message - Description of the validation failure. */
  constructor(message) {
    super(`Invalid payment request state: ${message}`);
    this.name = "InvalidPaymentRequestState";
  }
};
var PaymentRequestExpired = class extends PaymentRequestBaseError {
  /**
   * @param expiresAt - The request's expiry timestamp (unix ms, hex).
   * @param nowMs - The current time (unix ms).
   */
  constructor(expiresAt, nowMs) {
    super(
      `Payment request expired at ${BigInt(expiresAt)} (now ${nowMs}); the recipient stops scanning for it shortly after, so a payment may not be discovered. Ask for a new request.`
    );
    this.name = "PaymentRequestExpired";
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
var AUTH_TYPE_DIRECT_KEY = "0x0";
var METADATA_STANDARD = "0x0";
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
var KIND_FULL = 1;
var KIND_FULL_HEX = "0x01";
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
var EMPTY_BYTES32 = "0x0000000000000000000000000000000000000000000000000000000000000000";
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

// packages/evm-sdk/src/services/CryptoService.ts
import { bytesToHex as bytesToHex9, hexToBytes as hexToBytes8, utf8ToBytes as utf8ToBytes4 } from "@noble/ciphers/utils.js";
import { x25519 as x255192 } from "@noble/curves/ed25519.js";
import { hkdf as hkdf2 } from "@noble/hashes/hkdf.js";
import { sha256 as sha2564 } from "@noble/hashes/sha2.js";
import { keccak256, parseSignature, toBytes } from "viem";
var CryptoService = class extends AbstractCryptoService {
  /**
   * @inheritdoc ICryptoService.ecdh
   * @throws {InvalidPrivateKey} When private key format is invalid.
   * @throws {InvalidPublicKey} When public key format is invalid or point not on curve.
   * @throws {ECDHComputationError} When ECDH computation fails or yields an
   *   all-zero shared secret (contributory check per RFC 7748 §6.1).
   */
  ecdh(privateKey, publicKey) {
    const validatedPrivKey = ViewingPrivateKeySchema.safeParse(privateKey);
    if (!validatedPrivKey.success) {
      throw new InvalidPrivateKey(
        `Invalid Private Key: ${validatedPrivKey.error.issues[0].message}`
      );
    }
    const validatedPubKey = PublicKeySchema.safeParse(publicKey);
    if (!validatedPubKey.success) {
      throw new InvalidPublicKey(
        `Invalid Public Key: ${validatedPubKey.error.issues[0].message}`
      );
    }
    let sharedSecret;
    try {
      sharedSecret = x255192.getSharedSecret(validatedPrivKey.data, validatedPubKey.data);
    } catch (error) {
      throw new ECDHComputationError(error instanceof Error ? error.message : String(error));
    }
    if (sharedSecret.every((byte) => byte === 0)) {
      throw new ECDHComputationError(
        "ECDH produced all-zero shared secret \u2014 public key is low-order or non-contributory"
      );
    }
    return "0x" + bytesToHex9(sharedSecret);
  }
  /** @inheritdoc ICryptoService.generateEphemeralKeyPair */
  generateEphemeralKeyPair() {
    const { publicKey, secretKey } = x255192.keygen();
    const privateKeyHex = "0x" + bytesToHex9(secretKey);
    secretKey.fill(0);
    const publicKeyHex = "0x" + bytesToHex9(publicKey);
    return { privateKey: privateKeyHex, publicKey: publicKeyHex };
  }
  /**
   * @inheritdoc ICryptoService.deriveKeysFromSignature
   * @throws {InvalidSignature} When the signature is not 65 bytes.
   * @throws {InvalidAddress} When the signer address is not 20 bytes.
   * @throws {PayloadAddressHashMismatch} When `config.addressHash` does not equal
   *   `keccak256(signerAddress)`.
   */
  deriveKeysFromSignature(config) {
    const rootSecret = this.deriveRootSecret(config);
    const appSecretBytes = this.deriveAppSecret(rootSecret, utf8ToBytes4(APP_IDENTIFIER));
    try {
      return this.deriveKeys(appSecretBytes, BigInt(config.revocableKeyIndex));
    } finally {
      rootSecret.fill(0);
      appSecretBytes.fill(0);
    }
  }
  /**
   * Stage 1 of the signature-based derivation: validates the signature/address, binds the
   * signature to `config.signerAddress` (spec Step 4), extracts the ECDSA `r` value as IKM,
   * then rootSecret = HKDF-SHA256(ikm=r, salt=signerAddress, info=ROOT_DERIVATION_INFO, L=32).
   * Output is ephemeral and MUST be zeroized by the caller.
   */
  deriveRootSecret(config) {
    const sigValidation = SignatureSchema.safeParse(config.signature);
    if (!sigValidation.success) {
      throw new InvalidSignature(sigValidation.error.issues[0].message);
    }
    const addrValidation = AddressSchema.safeParse(config.signerAddress);
    if (!addrValidation.success) {
      throw new InvalidAddress(addrValidation.error.issues[0].message);
    }
    const expectedAddressHash = keccak256(toBytes(config.signerAddress));
    if (config.addressHash !== expectedAddressHash) {
      throw new PayloadAddressHashMismatch(
        "EIP-712 message.addressHash does not equal keccak256(signerAddress)"
      );
    }
    const sig = parseSignature(config.signature);
    const rValue = sig.r;
    sig.s = null;
    sig.v = null;
    const rBytes = hexToBytes8(rValue.slice(2));
    const saltBytes = hexToBytes8(config.signerAddress.slice(2));
    const infoBytes = utf8ToBytes4(ROOT_DERIVATION_INFO);
    try {
      return hkdf2(sha2564, rBytes, saltBytes, infoBytes, 32);
    } finally {
      rBytes.fill(0);
    }
  }
  /**
   * Turns 32 raw HKDF-derived bytes into an X25519 keypair (RFC 7748 clamping).
   */
  keyPairFromBytes(rawBytes) {
    const privateKey = clampToCurve25519(rawBytes);
    const privBytes = hexToBytes8(privateKey.slice(2));
    const publicKeyBytes = x255192.getPublicKey(privBytes);
    const publicKey = "0x" + bytesToHex9(publicKeyBytes);
    privBytes.fill(0);
    return { privateKey, publicKey };
  }
};
export {
  AddressSchema,
  CryptoService,
  NoteComputationService,
  PaymentRequestService,
  PoolSessionTransfer,
  PoseidonHashService
};

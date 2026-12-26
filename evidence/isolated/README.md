# Two receipts, four claims

This folder separates an experiment on a **read-only BNB fork** from a full **isolated local transfer**. Its proofs use synthetic inputs. The experiments here did not send public transactions, use real money, obtain a production ASP decision or demonstrate a live private transfer. A separate proof-checking contract can replay the fixtures without moving assets.

## Check the recorded cases offline

Install the parent project's locked dependencies with `npm ci` once. From this folder run the following command.

```sh
node --test records.test.mjs standalone/verify.test.mjs
```

The five tests include two that recompute Groth16 verification with snarkjs 0.7.5 for **two deposit proofs and two transfer proofs**. Each individual public input is also changed in turn. All 24 changed versions must fail. The other checks compare the saved records and public signal layouts. No wallet connection, API token or private opening is needed.

## What each record establishes

1. [BNB fork](fork-result.json). The [BNB deployment guide](https://docs.privacypools.com/deployments/bnb) documents production chain 56. [Sepolia](https://docs.privacypools.com/deployments/sepolia) is the documented test environment. SDK 1.0.2 carries a default deployment for 11155111 only. We found no official chain 97 pool deployment in those sources.
2. **Verifier compatibility.** Anvil forked BNB at [block 141,594,982](https://bscscan.com/block/141594982). The [vault](https://bscscan.com/address/0x0eb42804bf897662af851370eaeadcdbec1b97ed) routed deposit and 1×1 verification to different contracts from the guide. Fresh proofs from the released circuits passed both active verifiers and failed at both earlier addresses on that fork. A changed public signal failed at each active verifier. The data supports compatibility for these cases only. It does not explain when or why the addresses changed. A 50-unit simulated native BNB deposit went through the existing Entrypoint on the local fork. The emitted encrypted Note was decrypted locally and its commitment matched the vault. No private transfer was submitted to the fork's original vault.
3. [Clean development chain](devnet-result.json). A separate instance of chain 31337 used the official AccessRouter, Keystore, Entrypoint, ASPRegistry and PoolVault sources, two public BNB verifier runtimes checked by code hash, a local TEST token and a local association-set operator. The two synthetic invoice requests reserved four slots. Two deposits of 50 TEST each funded two 1×1 transfers. The contract rejected a transfer before a local association root existed, an altered hint and both repeated transfers. Two original transfers succeeded and both nullifiers were recorded. The SDK discovered the two notes from emitted events. The wrong request and a changed discovery hint each returned zero matches. A local root is a fixture and makes no statement about actual ASP screening.
4. **The claim decision.** [The test adapter](ledger.mjs) loads this project's request signing and SQLite claim flow, sets the chain, vault and token to the development deployment, uses the released SDK and exposes the generated request records to the SDK scanner in memory. Confirmed commitment lookups use data read from the local vault. A submitted against B leaves zero approvals. A submitted against A produces one. Reusing A leaves one. A separate receipt for B brings the total to two.
5. [Standalone validation](standalone/verification.json). We generated the two GPL Solidity verifiers from the released proving keys with snarkjs and checked them in another isolated Anvil instance. All four original proofs passed and all 24 single-signal changes failed. The generated runtimes need not have the same bytecode as contracts deployed with other compilers. Recorded gas is local execution data.

## Public signals and disclosure limits

[proofs.json](standalone/proofs.json) holds the two 1×1 transfers. [funding.json](standalone/funding.json) holds the corresponding local deposits. Each object has A and B, each with decimal-string arrays `pA`, `pB`, `pC` and `pubSignals`. The B coordinates are **already in Solidity order**. Only snarkjs needs the reverse transformation. See [the SDK formatter](https://github.com/0xbow-io/privacy-pools-v2-monorepo/blob/61fac03acd1fc306164ddc234f7fac4147d04493/packages/evm-sdk/src/services/ProofService.ts) and [the contract layout](https://github.com/0xbow-io/privacy-pools-v2-monorepo/blob/61fac03acd1fc306164ddc234f7fac4147d04493/packages/contracts/src/interfaces/IGroth16Verifier.sol).

| Index | Deposit | 1×1 transfer |
|---:|---|---|
| 0 | Deposit commitment | Input nullifier hash |
| 1 | Test token ID | Output commitment |
| 2 | Deposit amount in base units | State root |
| 3 | Context | Keystore root |
| 4 | — | Association set root |
| 5 | — | Amount out, zero |
| 6 | — | Token ID out, zero |
| 7 | — | Context bound to processor, data and note payload |

Both transfers reference the same three local roots. Their nullifiers, output commitments and contexts differ. The zero fields mean no external withdrawal. They do not reveal the transfer amount. Matching an invoice requires the recipient's independently established request and commitment association. The public transfer proof alone cannot identify the destination slot or prove an invoice amount. Public proof fixtures can be copied, so a demonstration using them must never authorize a real benefit. No private note key, wallet credential or plaintext event payload is included.

## Reproduce with fresh synthetic inputs

Use a disposable checkout and a fresh copy of this folder under the same repository so the installed Node dependencies and `scripts/sdk.mjs` resolve normally. Set `RECEIPT_PROJECT` to the absolute repository path if needed. We used Node 25.9, Anvil 1.7.1, Python 3 and curl. The local RPC binds only to 127.0.0.1 on port 18534. Set `ANVIL` to the executable if it is outside PATH. No commands here require a wallet.

```sh
python3 -B fetch.py
npm ci --prefix compiler --ignore-scripts --no-audit --no-fund
node sdk-build.mjs
node check-source.mjs
node compile.mjs
node proof.mjs --sdk-only
node proof.mjs --cache
node devnet.mjs
node check-verifiers.mjs
```

The download step verifies SHA-256 before unpacking [SDK 1.0.2](https://github.com/0xbow-io/privacy-pools-v2-monorepo/releases/tag/v1.0.2), [the two 1.0.0 circuit archives](https://github.com/0xbow-io/privacy-pools-v2-monorepo/releases/tag/v1.0.0) and the [pinned contract source](https://github.com/0xbow-io/privacy-pools-v2-monorepo/tree/61fac03acd1fc306164ddc234f7fac4147d04493). The build selects the published SDK exports used here. It omits unused cross-chain routing imports. The compiler uses solc 0.8.32 with the official dependency versions, Cancun, via IR and 200 optimizer runs. Local TEST is the only custom token. No core contract source or built core contract is bundled here.

The cache step queries a fresh finalized public block, runs the deposit on the local fork only and saves the two verifier runtimes locally if their hashes still match. Historical or current public RPC limits can interrupt this step. A changed verifier requires review. The remaining development and Solidity checks use no outside RPC. Fresh proofs, test identities, timings and gas costs vary. The published fixtures remain unchanged unless explicitly recording replacements. Keep the downloaded sources, proving artifacts, compiled contracts and runtime cache in the disposable checkout.

The [generated verifier sources](standalone/Transact1x1.sol) retain their snarkjs notices. See [COPYING](standalone/COPYING) and [NOTICE](standalone/NOTICE) for the upstream licensing information. The parent application's signing and ledger logic is separate.

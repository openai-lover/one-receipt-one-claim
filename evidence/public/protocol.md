# Public BNB check • live proofs remain on hold

On December 25, 2026 at 11:27 UTC, three of four BNB Chain observations completed. Both public RPCs agreed at finalized block 141400358. PublicNode reproduced the historical block 141392236 from the [original observation](bnb.json). The second provider returned a contract call error for that historical block. The cause was not established. All three complete observations reported the same two verifier differences.

The [BNB deployment guide](https://docs.privacypools.com/deployments/bnb) describes a September 22 snapshot. Finding deployed bytecode at the documented verifier addresses did not establish that the vault still referenced them. We separately checked the vault’s current routing and the bytecode hashes at both sets of addresses. The address pairs below are public protocol contracts.

| Role | Deployment guide | Vault read |
|---|---|---|
| Deposit | `0x49ab3f48ff9fa603ee81e5f28eb4214798e29862` | `0x60969d067270ea8538ae83344d941a57e30e11c9` |
| Transact 1×1 | `0x1c838ca4bb05838907e99a3e328e14d87a6859c1` | `0xa2c80617578d02b0865ef3b9246ce9fe7c51d23a` |

The code hashes at the documented addresses still matched the earlier record. Each active address returned a different code hash from its documented counterpart. This observation cannot explain the change or establish a protocol defect. Do not substitute the observed addresses into a proving setup. Obtain a confirmed matching release of the SDK, circuits, proving artifacts and deployed contracts first. No real proof was generated or submitted. These checks do not fulfill the [competition](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon) requirement for a private operation on BNB.

## What the four SDK adapters checked

- The Entrypoint adapter resolved the expected PoolVault. Its ppUSDT configuration matched the original read, including 18 decimals from the token contract, a 10-share minimum and a zero vetting fee. The implementation slot and ASP registry address also matched.
- The ASP registry adapter saw a nonzero public root and a nonempty association set identifier. Only digests were saved. This says nothing about the status of any user note.
- The vault adapter recognized the current public root. For a negative control, the core SDK recomputed a fictitious commitment using fixed integers 1, 2 and 3, the public asset and 50 shares. The vault returned zero for that constant at both block heights. No real opening was supplied. The check never accepts a user commitment, retrieves logs or investigates an account.
- The yield-token adapter previewed redemption and redeposit at each height. At block 141400358, 50 shares corresponded to 50.322951707734315533 units of the underlying token. The reverse preview returned 49.999999999999999999 shares. This one-unit rounding difference is why an auditor compares the exact share count on the invoice. Both operations were view calls. No yield position was opened.

The [recorded results](protocol-state.json) preserve block hashes, public configuration, verifier differences, errors and elapsed times. The original video and browser replay use the earlier synthetic claim exercise.

## Reproduce

After `npm ci --ignore-scripts`, run `npm run verify:records` offline. It checks the recorded mismatch, the SDK control calculation and failure handling. A passing regression test means the hold was preserved.

For fresh public reads use `npm run verify:public`. The command checks both chain IDs, takes the earlier of their finalized heads, and pins reads by height with a block hash check before and after. It repeats the original historical height. The two providers may differ in archive coverage. Exit 2 means the public verifier mismatch was detected. Exit 1 indicates an incomplete required read or inconsistent response. Even exit 0 would establish only metadata consistency. To save a recheck alongside the original record, append `-- --record`.

The [SDK source](https://github.com/0xbow-io/privacy-pools-v2-monorepo/tree/61fac03acd1fc306164ddc234f7fac4147d04493/packages/evm-sdk/src/services/contractInteractors) supplies the four MIT adapters. To rebuild the vendored module, run `node scripts/bundle-readers.mjs /absolute/path/to/pinned-checkout`. The build narrows the package export barrel to core and the two ABI modules. It leaves the adapter methods unchanged. The read transport permits only selected view functions. The verifier lookup uses the published [router key calculation](https://github.com/0xbow-io/privacy-pools-v2-monorepo/blob/61fac03acd1fc306164ddc234f7fac4147d04493/packages/contracts/src/abstracts/TransactVerifierRouter.sol). No contract implementation is bundled.

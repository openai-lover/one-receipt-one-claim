# One Receipt, One Claim

Two bills ask for the same amount. One Receipt, One Claim checks which bill a private payment belongs to before granting credit.

[Try the app](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [Watch the English demo](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4) · [Read the captions](media/captions.en.srt) · [Check the files](deployments/walkthrough.json)

## Interactive edition

Select Audit first claim, then Check BSC proofs and Verify with BSC.

The Privacy Pools v2 SDK completed two transfers on an isolated chain. A BSC testnet contract verified both proofs and rejected two altered outputs. Four claims left 0, 1, 1 and 2 approvals. The assignments were preset. The public BNB pool did not process a private transfer.

[Film and reproduction](media/README.md) · [Browser capture](media/capture.json) · [Media checks](media/qc.json) · [Submission links](submission/links.json)

## Technical record

The notes below preserve earlier experiments and their limitations. Some controls had different names in those builds. Use the interactive edition above for the current walkthrough.

[Try the demo](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [Watch the English walkthrough](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4) · [Read the captions](media/script.en.md) · [Judge guide](submission/judge.en.md)

## New evidence · two proofs and four claims

Select **Check BSC proofs**, then **Verify with BSC** for a read-only PublicNode check of the BSC testnet receipt, deployed code, final count, both proofs and two changed outputs. No wallet connection is needed.

- [BSC testnet trial](evidence/claims97/README.md). The self-deployed contract checked synthetic proof statements. The wrong first invoice left zero claims. Correcting it produced one claim. A replay left one. A separate receipt raised the count to two.
- [Private transfer experiment](evidence/isolated/README.md). The isolated v2 deployment processed two synthetic deposits and two transfers. The recipient SDK found both intended notes. The BNB fork was a separate read-only source for a local deposit and verifier comparison.
- No live private transfer on an official BNB pool has been established. The [English video](media/README.md) separates local transfers from the BSC proof checks.

## Rehearse the wrong claim

KYUMIN KIM is the solo builder of One Receipt, One Claim. I designed the use case and used OpenAI Codex for implementation, tests and English demo production.

[Replay the audit](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [SDK calls](scripts/sdk.mjs) · [Public contract reads](evidence/public/bnb.json)

1. Choose **Audit first claim**. Submit A’s unused receipt to B.
2. Verify that a matching amount leaves zero approvals. B reserved a different destination.
3. Watch A settle, its replay fail, then B settle independently. Disconnect the verifier.
4. Select **Run v2 SDK** to create fresh synthetic notes and inspect the actual SDK comparison.


The browser illustrates local results with short, synthetic labels. It handles no private data. In the standalone experiment the official Privacy Pools v2 core SDK and EVM crypto service create two requests, derive note addresses and recompute Poseidon commitments. A pinned local issuer signs the domain, reference, asset, network, pool and complete request after reserving every slot. Ed25519 keys and note openings are ephemeral and never exported. A duplicate-only database misses the very first wrong claim.

## BNB verifier addresses and the local fork

On a [local BNB fork](evidence/isolated/README.md) at block 141594982, both active verifiers accepted fresh proofs and rejected changed public inputs. The two earlier addresses failed those proof checks. This narrows the discrepancy below to a specific snapshot. The separate chain 97 trial uses an independent verifier. Neither experiment settles a private transfer on the public pool.

Two independent BNB RPCs agreed on the vault configuration at finalized block 141400358. The vault referenced different deposit and 1×1 transaction verifier addresses and code hashes from those in the deployment guide. The proxy implementation and ppUSDT configuration matched. A third observation at an earlier block reproduced the discrepancy. The other historical read failed.

[Findings and reproduction](evidence/public/protocol.md) · [Recorded reads](evidence/public/protocol-state.json) · [Official EVM adapters in use](scripts/metadata.mjs)

Run `npm run verify:records` for the offline regression checks. Run `npm run verify:public` for public contract reads without a wallet. **Exit 2 means the verifier mismatch is still present.** The four SDK adapters check public state and previews only. No live payment is claimed.

## Reproduce with Node 24.12 or newer

Run npm ci, npm run lint, npm test, npm run verify:case, npm run build and npm run preview. The verifier uses a fresh in-memory SQLite database and synthetic commitment set. It requires neither a wallet nor a network connection. npm run probe separately queries the official [BNB deployment](https://docs.privacypools.com/deployments/bnb), relayer and ASP and prints the public observation. Add `-- --record` to save a separate recheck. The browser never initiates this probe.

The upstream [MIT SDK at 61fac03](https://github.com/0xbow-io/privacy-pools-v2-monorepo/tree/61fac03acd1fc306164ddc234f7fac4147d04493) is marked private on npm. To rebuild the tree-shaken modules run node scripts/bundle.mjs followed by the absolute path of that checkout. The script resolves EVM crypto imports to equivalent core exports. MIT notices are under vendor. The browser SDK bundle contains no prover or BUSL pool deployment. Public Sans and IBM Plex Mono are served locally under their included licenses.

## Boundaries

A single transaction commits unique payment and invoice keys. A rejected mismatch consumes neither. A second payment for an already paid invoice goes to review. Two unique matching outputs need the exact sum and explicit approval. Tags help discovery. They cannot establish attribution. Local issuance timestamps do not prove prior delivery to a third party. A production ledger would need durable recipient key enrollment, legacy conflict quarantine, ASP acceptance, authenticated device storage and an authorized transfer. The optional finality reader checks only pool membership and is untested on an actual receipt. A remote RPC could learn a commitment. No claim of identity, intent or unspent status follows.

[Request binding](https://docs.privacypools.com/recipes/payment-request) · [Receipt verification](https://docs.privacypools.com/operations/verify-receipt)

Built by KYUMIN KIM with Codex. Demo software, no real funds. No actual BNB private transfer, relay or discovery was performed.

## Reproducibility

[Browser measurements](evidence/browser/README.md) · [Video and captions](media/README.md) · [Review decisions](review/decisions.md) · [Submission evidence](submission/requirements.md)

The [walkthrough manifest](deployments/walkthrough.json) identifies the build and English video. The separate release record describes earlier tests.

## Run the v2 SDK on fresh browser data

Choose **Run v2 SDK** on the first screen, then **Issue new requests** to
repeat with different local inputs. This independently executes the pinned
[SDK subset](vendor/requests.mjs) and its Poseidon WebAssembly dependency on
demand. The experiment creates two SDK payment requests with two destination
hashes each, checks uniqueness, constructs two synthetic notes, recomputes
their full commitments and verifies two local LeanIMT paths using Poseidon. The
same commitment is checked against B, A and A again. Finally B receives a
separate matching note. The expected ledger sizes are 0, 1, 1 and 2.
A changed value must fail and an unavailable membership check must hold
before the result is reported. The abbreviated IDs are for display only.
The measured time starts after loading the code and includes SDK setup.

The [browser experiment](src/experiment.mjs) uses volatile maps, no wallet,
no storage and no RPC. An ephemeral Ed25519 issuer signs a local envelope
for each request. The [Node experiment](scripts/sdk.mjs) tests the separate
SQLite ledger and its durable reservation records. Neither establishes pool inclusion, an actual transfer or an
on-chain claim. The live proof compatibility issue above is unresolved.
The public site permits WebAssembly compilation for the SDK. Its
[build configuration](vite.config.ts) resolves circomlibjs to the same
buildPoseidon export to avoid browser imports of unrelated Node routines.
Run the fresh-data tests with `node --test tests/experiment.test.mjs tests/proof.test.mjs`.

On 26 December 2026 Chrome checks of the earlier set-based version returned the expected
0, 1, 1, 2 ledger sequence and both controls passed. One measurement at
1440×720 took 87 ms and another at 390×844 took 83 ms. These are browser
viewport checks on the same desktop, using synthetic inputs and no outgoing
network traffic. They exclude the newer signature and path checks and cannot measure transfer latency.

### Which root can the payment claim use?

A local Ed25519 signature binds the chain, vault, token, amount, SDK payment ID, expiry, reference and ordered destination slots. Reversing the two slots or changing the invoice must fail. Both signatures use a new local issuer per run, so they cannot establish a merchant identity. The [path checks](src/proof.mjs) verify each local note commitment against the chosen two-leaf root, reject a changed sibling and keep a missing proof pending. A valid proof for another tree cannot approve a claim.

The [public record](evidence/public/root-window.json) captures two independent RPC responses at [BNB block 141,571,291](https://bscscan.com/block/141571291). The SDK queried [the vault](https://bscscan.com/address/0x0eb42804bf897662af851370eaeadcdbec1b97ed) on both providers. Each recognized its current root and returned false for the fixed LeanIMT root of leaves 1 and 2. The browser recomputes the fixed control and checks the recorded observations. Its random local notes never leave the page. The browser rejects a local path if asked to use the public root instead.

Recheck the public control with `node scripts/root-window.mjs` or verify the saved capture and synthetic exercise offline with `npm run verify:case`. The public call uses only fixed numbers and public contract metadata. No real note, user address or claim is sent. A local inclusion path cannot establish a deposit, ASP eligibility, a spend proof, a successful relay or a BNB transfer. The earlier verifier address differences still place live compatibility on hold.

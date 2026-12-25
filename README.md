# One Receipt, One Claim

KYUMIN KIM is the solo builder of One Receipt, One Claim. I designed the use case and used OpenAI Codex for implementation, tests and English demo production.

[Interactive demo](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [English pitch](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4) · [Sponsor integration](https://github.com/openai-lover/one-receipt-one-claim/blob/f5a4c23e40baab9b942c75989be8fad90d561be9/scripts/sdk.mjs) · [Release checks](deployments/release.json)

[Replay the audit](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [SDK calls](scripts/sdk.mjs) · [Public contract reads](evidence/public/bnb.json)

1. Choose **Audit first claim**. Submit A’s unused receipt to B.
2. Verify that a matching amount leaves zero approvals. B reserved a different destination.
3. Watch A settle, its replay fail, then B settle independently. Disconnect the verifier.

The browser illustrates local results with short, synthetic labels. It handles no private data. In the standalone experiment the official Privacy Pools v2 core SDK and EVM crypto service create two requests, derive note addresses and recompute Poseidon commitments. A pinned local issuer signs the domain, reference, asset, network, pool and complete request after reserving every slot. Ed25519 keys and note openings are ephemeral and never exported. A duplicate-only database misses the very first wrong claim.

## Live proof compatibility is on hold

Two independent BNB RPCs agreed on the vault configuration at finalized block 141400358. The vault referenced different deposit and 1×1 transaction verifier addresses and code hashes from those in the deployment guide. The proxy implementation and ppUSDT configuration matched. A third observation at an earlier block reproduced the discrepancy. The other historical read failed.

[Findings and reproduction](evidence/public/protocol.md) · [Recorded reads](evidence/public/protocol-state.json) · [Official EVM adapters in use](scripts/metadata.mjs)

Run `npm run verify:records` for the offline regression checks. Run `npm run verify:public` for public contract reads without a wallet. **Exit 2 means the verifier mismatch is still present.** The four SDK adapters check public state and previews only. No live payment is claimed.

## Reproduce with Node 24.12 or newer

Run npm ci, npm run lint, npm test, npm run verify:case, npm run build and npm run preview. The verifier uses a fresh in-memory SQLite database and synthetic commitment set. It requires neither a wallet nor a network connection. npm run probe separately queries the official [BNB deployment](https://docs.privacypools.com/deployments/bnb), relayer and ASP and prints the public observation. Add `-- --record` to save a separate recheck. The browser never initiates this probe.

The upstream [MIT SDK at 61fac03](https://github.com/0xbow-io/privacy-pools-v2-monorepo/tree/61fac03acd1fc306164ddc234f7fac4147d04493) is marked private on npm. To rebuild the tree-shaken modules run node scripts/bundle.mjs followed by the absolute path of that checkout. The script resolves EVM crypto imports to equivalent core exports. MIT notices are under vendor. No prover, circuit or BUSL contract is deployed. Public Sans and IBM Plex Mono are served locally under their included licenses.

## Boundaries

A single transaction commits unique payment and invoice keys. A rejected mismatch consumes neither. A second payment for an already paid invoice goes to review. Two unique matching outputs need the exact sum and explicit approval. Tags help discovery. They cannot establish attribution. Local issuance timestamps do not prove prior delivery to a third party. A production ledger would need durable recipient key enrollment, legacy conflict quarantine, ASP acceptance, authenticated device storage and an authorized transfer. The optional finality reader checks only pool membership and is untested on an actual receipt. A remote RPC could learn a commitment. No claim of identity, intent or unspent status follows.

[Request binding](https://docs.privacypools.com/recipes/payment-request) · [Receipt verification](https://docs.privacypools.com/operations/verify-receipt)

Built by KYUMIN KIM with Codex. Demo software, no real funds. No actual BNB private transfer, relay or discovery was performed.

## Reproducibility

[Browser measurements](evidence/browser/README.md) · [Video and captions](media/README.md) · [Review decisions](review/decisions.md) · [Submission evidence](submission/requirements.md)

The signed-out checks in the release record cover a browser demonstration and playback. They cannot establish live settlement, sponsor approval or acceptance by the event. To reproduce the web release, check out the source commit recorded there, install with npm ci, run npm run build and copy media/pitch.mp4, media/captions.en.srt and media/thumbnail.png into dist. Serve dist over HTTPS with the repository's headers when provided. Keep the prior build for rollback.

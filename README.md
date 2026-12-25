# One Receipt, One Claim

[Replay the audit](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [SDK calls](scripts/sdk.mjs) · [Public contract reads](evidence/public/bnb.json)

1. Choose **Audit first claim**. Submit A’s unused receipt to B.
2. Verify that a matching amount leaves zero approvals. B reserved a different destination.
3. Watch A settle, its replay fail, then B settle independently. Disconnect the verifier.

The browser illustrates local results with short, synthetic labels. It handles no private data. In the standalone experiment the official Privacy Pools v2 core SDK and EVM crypto service create two requests, derive note addresses and recompute Poseidon commitments. A pinned local issuer signs the domain, reference, asset, network, pool and complete request after reserving every slot. Ed25519 keys and note openings are ephemeral and never exported. A duplicate-only database misses the very first wrong claim.

## Reproduce with Node 24.12 or newer

Run npm ci, npm run lint, npm test, npm run verify:case, npm run build and npm run preview. The verifier uses a fresh in-memory SQLite database and synthetic commitment set. It requires neither a wallet nor a network connection. npm run probe separately queries the official [BNB deployment](https://docs.privacypools.com/deployments/bnb), relayer and ASP and replaces the public observation. The browser never initiates this probe.

The upstream [MIT SDK at 61fac03](https://github.com/0xbow-io/privacy-pools-v2-monorepo/tree/61fac03acd1fc306164ddc234f7fac4147d04493) is marked private on npm. To rebuild the tree-shaken modules run node scripts/bundle.mjs followed by the absolute path of that checkout. The script resolves EVM crypto imports to equivalent core exports. MIT notices are under vendor. No prover, circuit or BUSL contract is deployed. Public Sans and IBM Plex Mono are served locally under their included licenses.

## Boundaries

A single transaction commits unique payment and invoice keys. A rejected mismatch consumes neither. A second payment for an already paid invoice goes to review. Two unique matching outputs need the exact sum and explicit approval. Tags help discovery. They cannot establish attribution. Local issuance timestamps do not prove prior delivery to a third party. A production ledger would need durable recipient key enrollment, legacy conflict quarantine, ASP acceptance, authenticated device storage and an authorized transfer. The optional finality reader checks only pool membership and is untested on an actual receipt. A remote RPC could learn a commitment. No claim of identity, intent or unspent status follows.

[Request binding](https://docs.privacypools.com/recipes/payment-request) · [Receipt verification](https://docs.privacypools.com/operations/verify-receipt)

Built by KYUMIN KIM with Codex. Demo software, no real funds. No actual BNB private transfer, relay or discovery was performed.

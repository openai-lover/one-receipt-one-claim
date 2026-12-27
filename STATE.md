# SUBMITTED · One Receipt, One Claim

## Interactive walkthrough

Select Audit first claim, then Check BSC proofs and Verify with BSC.

The Privacy Pools v2 SDK completed two transfers on an isolated chain. A BSC testnet contract verified both proofs and rejected two altered outputs. Four claims left 0, 1, 1 and 2 approvals. The assignments were preset. The public BNB pool did not process a private transfer.

[Project](https://www.hackquest.io/ko/projects/One-Receipt-One-Claim) · [Website](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [English video](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4) · [X introduction](https://x.com/AlphaGgang/status/2137177802650919191) · [Submission records](submission/links.json)

## Earlier checks

These records describe prior checks and controls. See the [current guide](submission/judge.en.md) for this edition.

Check BSC proofs opens four BSC testnet claim decisions. Verify with BSC rechecks two v2 proofs, then changes one output per proof. The SDK transfers and note discovery ran in an isolated devnet. The independent public contract verifies synthetic proof statements. It does not transfer public pool funds.

[Try the demo](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [Watch the English walkthrough](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4) · [Read the captions](media/script.en.md) · [Judge guide](submission/judge.en.md)

[Media checks](media/qc.json) · [Release manifest](deployments/walkthrough.json) · [Submission links](submission/links.json)

## Earlier submissions and checks

These notes describe the original release. The testnet evidence above supersedes its earlier limits.

2026-12-26 UTC · Privacy Pools · KYUMIN KIM

The [project profile](https://www.hackquest.io/ko/projects/One-Receipt-One-Claim) is public. On 25 December 2026 at 12:36 UTC, the submission dialog reported failure. The profile and project picker subsequently indicated submission. The reopened form matched both Privacy Pools track selections and all four URLs. At 16:14 UTC the [event gallery](https://www.hackquest.io/ko/hackathons/BNB-Privacy-Hackathon) listed the project under the Privacy Pools filter. At 16:15 UTC the account dashboard still lacked its event entry.

HackQuest showed a successful submission at 2026-12-26T03:55:29.889Z. The dashboard listed One Receipt, One Claim alongside the eight earlier entries and offered the option to edit this submission. At 2026-12-26T03:55:42.883Z, reopening the same entry confirmed Privacy Pools in both track fields. The codebase, app, X post and video URLs all matched the saved values. Judging eligibility and awards remain unconfirmed.

Three of four read-only BNB checks completed. Both providers agreed on the finalized block. Two active verifiers differed from the deployment table. Compatibility is on hold. No private operation was submitted. [Protocol evidence](evidence/public/protocol.md).

See [form fields](submission/form.en.md), [actual links](submission/links.json), [event requirements](submission/requirements.md) and [published app checks](deployments/release.json). No public chain write or real payment. The announced deadline is 2027-01-15 23:59 UTC.

## Earlier development notes


Updated 2026-12-25 at 10:44 UTC. The [public app](https://one-receipt-one-claim-kyuminkim.vercel.app/) is available. The required private BNB operation remains unverified. The announced deadline is 2027-01-15 at 23:59 UTC, or 2027-01-16 at 08:59 KST.

## Confirmed work

- At 10:26 UTC the read-only BSC 56 probe recorded finalized block 141392236. The vault implementation matched, ppUSDT was enabled, the relayer listed the asset and the ASP key matched. This establishes configuration only.
- At 10:31 UTC the local SDK exercise recorded approval counts of 0, 1, 1 and 2 for the mistaken first claim, correction, replay and independent payment. All 30 repeated mismatch checks rejected the wrong attribution. The test set was synthetic.
- The [clean build](evidence/browser/clean-checkout.json) at revision a6a7f55296fbeba9d47ffe0def98b08add28fe01 passed installation, type checking, lint, three tests, the verifier and production build. The signed-out site was exercised at desktop and mobile widths. The [local browser report](evidence/browser/report.json) covers four viewports.
- The local English pitch at media/pitch.mp4 runs 135 seconds. The [media checks](media/qc.json) record 4,050 frames and 26 captions. Consult [publication links](submission/links.json) for verified public destinations.

## Resume

Use the existing HackQuest entry for future edits. Reproduce the laboratory run with `npm run verify:case`. Confirm a supported network, SDK, circuits, relayer, ASP and an authorized test account before an actual private operation. No live funds or transaction approvals are assumed. A real deposit or transfer, receipt discovery and finalized pool check were not performed. Keep note openings, keys and request mappings out of public evidence.

Review [requirements](submission/requirements.md), [entry copy](submission/form.en.md) and [X copy](submission/x.en.md) against the live fields. The submission confirmation and saved field checks are recorded above.

# One Receipt, One Claim

## HackQuest update · 26 December 2026

### Description

Two invoices have the same amount. Can an unused payment for A settle B? One Receipt, One Claim checks the reserved destination first, so a mismatch leaves the receipt available for A.

### Progress

On an isolated chain, the Privacy Pools v2 TypeScript SDK found two intended notes and none for the wrong request. A BSC testnet contract checked both proofs. A mismatch, correction, replay and separate claim left 0, 1, 1 and 2 approvals.

### Deployment

BSC testnet (97) · ClaimTrial 0x854dfb8bf5d2ba2c4e63e166a4f4f1005c3789df checks proofs for two preset test invoices. Only isolated chain 31337 handled deposits and transfers. A private operation on a public BNB pool remains outstanding.

[Deployment](https://testnet.bscscan.com/tx/0xe835001ff4294fefb9d2ab2f4e8dd36d1a045d9ddbfc30593a0b6185538b5718) · [Decisions](https://testnet.bscscan.com/tx/0xf6e7abf7a3d4a14a239202e3f482ea9b43a86d0c8d6fef6506d445ad486f69a8) · [Reproduce the local transfers](../evidence/isolated/README.md)

## How to judge the claim

Choose **Check BSC proofs** in the [live app](https://one-receipt-one-claim-kyuminkim.vercel.app/). **Verify with BSC** reads the public receipt, deployed code and final count. It asks the contract to check both proofs again, then changes an output in each. If the RPC is unavailable, the app labels the live check incomplete.

Duplicate detection alone cannot catch a wrong first claim. The issuer signs a separate request for each invoice and reserves every permitted destination. In the local experiment the SDK discovered two notes from emitted events. The ledger recorded the matching invoice and receipt together. The public trial reused those proofs with fixed assignments and blocked reuse of the output and nullifier. A separate [BNB fork experiment](../evidence/isolated/fork-result.json) tested verifier compatibility on a local copy of chain state.

## Privacy and trust

The public statements use synthetic inputs. A real reviewer who receives a note and its signed request could learn payment details. This approach depends on a trusted invoice assignment. It cannot establish payer intent or a live screening decision. The isolated chain used test tokens and a local association set.

## Submission history

On 27 December 2026, HackQuest confirmed the update to the existing entry. Reopening the submission showed the new X link alongside the original repository, app and video URLs. Both track selections remained intact. The video URL serves the new English walkthrough.

## HackQuest entry fields

BNB Privacy Hackathon · SUBMITTED · Updated 2026-12-27 UTC

Project — One Receipt, One Claim

Prize track — Privacy Pools

Codebase URL — https://github.com/openai-lover/one-receipt-one-claim

App website URL — https://one-receipt-one-claim-kyuminkim.vercel.app/

URL of your X post introducing the product — https://x.com/AlphaGgang/status/2137124322481434667

Video pitch URL — https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4

Custom Track — Privacy Pools

The [project profile](https://www.hackquest.io/ko/projects/One-Receipt-One-Claim) is public. On 25 December 2026 at 12:36 UTC, the submission dialog reported failure. The profile and project picker subsequently indicated submission. The reopened form matched both Privacy Pools track selections and all four URLs. At 16:14 UTC the [event gallery](https://www.hackquest.io/ko/hackathons/BNB-Privacy-Hackathon) listed the project under the Privacy Pools filter. At 16:15 UTC the account dashboard still lacked its event entry.

HackQuest showed a successful submission at 2026-12-26T03:55:29.889Z. The dashboard listed One Receipt, One Claim alongside the eight earlier entries and offered the option to edit this submission. At 2026-12-26T03:55:42.883Z, reopening the same entry confirmed Privacy Pools in both track fields. The codebase, app, X post and video URLs all matched the saved values. Judging eligibility and awards remain unconfirmed.

## Credits

KYUMIN KIM created the concept and used Codex for implementation, testing, design and English media preparation. The codebase records [prior work](../PREEXISTING.md). The bundled SDK modules retain upstream MIT notices and the local fonts retain their license files. No additional license grant for original material is asserted here.

## Review links

[Website](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [Pitch](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4) · [Source](https://github.com/openai-lover/one-receipt-one-claim) · [Verification](https://github.com/openai-lover/one-receipt-one-claim/blob/main/submission/requirements.md)

OpenAI tools assisted with implementation and media.

# One Receipt, One Claim · submission and evidence

## Interactive walkthrough

Select Audit first claim, then Check BSC proofs and Verify with BSC.

The Privacy Pools v2 SDK completed two transfers on an isolated chain. A BSC testnet contract verified both proofs and rejected two altered outputs. Four claims left 0, 1, 1 and 2 approvals. The assignments were preset. The public BNB pool did not process a private transfer.

[Project](https://www.hackquest.io/ko/projects/One-Receipt-One-Claim) · [Website](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [English video](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4) · [X introduction](https://x.com/AlphaGgang/status/2137177802650919191) · [Submission records](../submission/links.json)

## Earlier checks

These records describe prior checks and controls. See the [current guide](../submission/judge.en.md) for this edition.

## Submission receipt · SUBMITTED

The 27 December update changed the X field only. The same submission reopened with the new post, both track selections and the other three links intact. Award eligibility remains subject to review.

2026-12-27 UTC · [Website](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [Pitch](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4) · X introduction listed above · [Event](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon)

The [project profile](https://www.hackquest.io/ko/projects/One-Receipt-One-Claim) is public. On 25 December 2026 at 12:36 UTC, the submission dialog reported failure. The profile and project picker subsequently indicated submission. The reopened form matched both Privacy Pools track selections and all four URLs. At 16:14 UTC the [event gallery](https://www.hackquest.io/ko/hackathons/BNB-Privacy-Hackathon) listed the project under the Privacy Pools filter. At 16:15 UTC the account dashboard still lacked its event entry.

HackQuest showed a successful submission at 2026-12-26T03:55:29.889Z. The dashboard listed One Receipt, One Claim alongside the eight earlier entries and offered the option to edit this submission. At 2026-12-26T03:55:42.883Z, reopening the same entry confirmed Privacy Pools in both track fields. The codebase, app, X post and video URLs all matched the saved values. Judging eligibility and awards remain unconfirmed.

[Form fields](form.en.md) · [Saved URLs](links.json) · [Judge walkthrough](judge.en.md)

The [HackQuest partner brief](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon) requires a private operation through the Privacy Pools v2 TypeScript SDK on BNB mainnet or testnet. A deposit, transfer, withdrawal, swap or yield operation can qualify. **The public BNB operation remains outstanding.** HackQuest accepted the submission. Only the organizer can determine award eligibility.

## What was tested

| Environment | Evidence | Result and boundary |
| --- | --- | --- |
| BSC testnet, chain 97 | [ClaimTrial](https://testnet.bscscan.com/address/0x854dfb8bf5d2ba2c4e63e166a4f4f1005c3789df), [deployment and decisions](../evidence/claims97/README.md), [record](../evidence/claims97/live97.json) | A self-deployed contract checked two v2 proofs with fixed invoice assignments. The count went from 0 to 1, stayed at 1 on replay and ended at 2. The verifier rejected both altered outputs in read-only checks. No pool or token movement occurred here. |
| Isolated chain 31337 | [SDK experiment](../evidence/isolated/devnet-result.json), [reproduction](../evidence/isolated/README.md) | Two deposits funded two transfers. The SDK discovered both intended notes. The wrong request found none. The token, invoice data and association set were local test inputs. |
| Local BNB fork | [Verifier experiment](../evidence/isolated/fork-result.json), [earlier discrepancy](../evidence/public/protocol.md) | At fork block 141594982 the active deposit and transfer verifiers accepted the tested proofs. The earlier addresses from the deployment guide rejected them. The simulated deposit affected only the fork. These observations are specific to the tested cases. |

The [BNB deployment guide](https://docs.privacypools.com/deployments/bnb) describes chain 56. The test environment in the [Sepolia guide](https://docs.privacypools.com/deployments/sepolia) is a different network. This project does not claim an official pool deployment on chain 97.

## Delivery checklist

- [Source](https://github.com/openai-lover/one-receipt-one-claim), [setup](../README.md), [short project write-up](form.en.md) and [public verifier instructions](../evidence/claims97/README.md) include the deployment and its scope.
- The live app, source, introductory X post and pitch URL are recorded above. Anonymous X access can vary.
- The partner requests a private-flow walkthrough of at most three minutes. See the [English walkthrough](../media/README.md) and [video checks](../media/qc.json). The private transfers used isolated test assets. Public BSC evidence covers the verification contract only.
- The [BNB Chain announcement](https://www.bnbchain.org/en/blog/introducing-the-bnb-chain-privacy-hackathon-with-65-000-in-base-prizes) gives the submission deadline as 15 January 2027 at 23:59 UTC. The [general submission guide](https://www.hackquest.io/blog/Best-Practices-for-Successful-Web3-Hackathon-Project-Submissions) is separate from the track requirements.

[Upstream SDK revision](https://github.com/0xbow-io/privacy-pools-v2-monorepo/tree/61fac03acd1fc306164ddc234f7fac4147d04493) · [Payment requests](https://docs.privacypools.com/recipes/payment-request) · [Receipt checks](https://docs.privacypools.com/operations/verify-receipt)

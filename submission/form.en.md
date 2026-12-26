# One Receipt, One Claim

## Judge walkthrough · 26 December 2026

Run v2 SDK signs two practice requests, checks reserved slots and tests local membership paths. A wrong claim, correction, replay and separate receipt leave 0, 1, 1 and 2 approvals. Two BNB nodes recognized a recorded pool root and rejected a control. The notes are synthetic. No private transfer or live note discovery was verified.

[Open the interactive check](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [Watch the new pitch](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4) · [Verification capture](../media/capture.json)

## Previous submission record

## HackQuest entry fields

BNB Privacy Hackathon · SUBMITTED · 2026-12-26 UTC

Project — One Receipt, One Claim

Prize track — Privacy Pools

Codebase URL — https://github.com/openai-lover/one-receipt-one-claim

App website URL — https://one-receipt-one-claim-kyuminkim.vercel.app/

URL of your X post introducing the product — https://x.com/AlphaGgang/status/2136672093987368997

Video pitch URL — https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4

Custom Track — Privacy Pools

The [project profile](https://www.hackquest.io/ko/projects/One-Receipt-One-Claim) is public. On 25 December 2026 at 12:36 UTC, the submission dialog reported failure. The profile and project picker subsequently indicated submission. The reopened form matched both Privacy Pools track selections and all four URLs. At 16:14 UTC the [event gallery](https://www.hackquest.io/ko/hackathons/BNB-Privacy-Hackathon) listed the project under the Privacy Pools filter. At 16:15 UTC the account dashboard still lacked its event entry.

HackQuest showed a successful submission at 2026-12-26T03:55:29.889Z. The dashboard listed One Receipt, One Claim alongside the eight earlier entries and offered the option to edit this submission. At 2026-12-26T03:55:42.883Z, reopening the same entry confirmed Privacy Pools in both track fields. The codebase, app, X post and video URLs all matched the saved values. Judging eligibility and awards remain unconfirmed.

Three of four read-only BNB checks completed. Both providers agreed on the finalized block. Two active verifiers differed from the deployment table. Compatibility is on hold. No private operation was submitted. [Protocol evidence](../evidence/public/protocol.md).

## Public profile text

Two invoices have the same amount. One unused receipt belongs to only one of them. Try the first claim, then test a repeat.

One Receipt, One Claim compares a receipt with a pre-agreed destination. Start by claiming B with A’s unused payment. Correct the claim and try it again. The Privacy Pools v2 SDK builds the test request and the local ledger prevents a second credit. This is a synthetic audit exercise.

One of twenty concurrent attempts was accepted. Three of four BNB checks completed with official EVM adapters. At a finalized height both providers agreed on two verifier addresses that differed from the published deployment table. Proof compatibility remains open. No private operation ran on BNB.

## Supporting project description

**A real payment can still be the wrong claim.**

Privacy Pools — Private Payments, Swaps, and Yield  
KYUMIN KIM · Solo project

## Short description

An auditor receives two equal invoices and one unused receipt. The payment appears in the test set. Does it belong to invoice B? One Receipt, One Claim checks the destination agreed before payment, rejects a mismatch and leaves the receipt available for invoice A.

## How it works

A duplicate check alone would let the first wrong claim through. The recipient creates a separate Privacy Pools v2 payment request for each invoice. The issuer reserves every destination hash before signing the complete request, including the reference, chain, pool and asset. One overlapping destination stops issuance.

The local verifier recomputes the note commitment and checks it against a synthetic set. It separately checks the signed request and the destination. When both checks succeed, one SQLite transaction records the payment key and invoice key. A mismatch consumes neither. Multiple outputs require a review of distinct commitments and their exact sum before approval.

## Try the audit

1. Open [the demo](https://one-receipt-one-claim-kyuminkim.vercel.app/) and select **Audit first claim**. Submit A’s unused sample receipt to B.
2. Watch the destination mismatch leave the ledger at zero. Change only the invoice to A. The count rises to one and stays there on replay.
3. Let B settle with its own payment. Inspect the two entries, then disconnect the verifier to see why missing evidence pauses a fresh claim.

[Review the code](https://github.com/openai-lover/one-receipt-one-claim) and run `npm run verify:case` after installation to repeat the independent local check.

## What was demonstrated

The project used the official v2 TypeScript SDK source for payment requests, note addresses and commitment calculations. A separate read of BNB Smart Chain at finalized block 141392236 checked the [existing PoolVault](https://bscscan.com/address/0x0eb42804bf897662af851370eaeadcdbec1b97ed), its implementation, asset settings and service configuration. No new contracts were deployed.

The browser uses short synthetic labels. The laboratory uses synthetic notes and local membership. No private BNB transfer, proof submission, relayed payment, recipient note discovery or live receipt verification took place. The required on-chain operation remains outstanding.

## Privacy and trust

The auditor can focus on one disclosed note and its signed request without requesting full account history. That note can still reveal sensitive payment details to the reviewer. An RPC provider could observe a queried commitment. The issuer's key and the timing of request delivery require independent trust. A commitment does not prove the payer’s identity, intent or current unspent status. The public demo never asks for notes, keys or funds.

## Credits

KYUMIN KIM created the concept and used Codex for implementation, testing, design and English media preparation. The codebase records [prior work](../PREEXISTING.md). The bundled SDK modules retain upstream MIT notices and the local fonts retain their license files. No additional license grant for original material is asserted here.

## Review links

[Website](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [Pitch](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4) · [Source](https://github.com/openai-lover/one-receipt-one-claim) · [Verification](https://github.com/openai-lover/one-receipt-one-claim/blob/main/submission/requirements.md)

OpenAI tools assisted with implementation and media.

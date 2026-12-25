# Internal AI review

The weights follow the [Privacy Pools partner brief](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon) checked on 25 December 2026. These are retrospective AI judgments on a ten-point scale. The baseline considers the first-use example alone. The revised assessment includes the local SDK verifier, signed request checks, concurrency exercise, separate BNB read and labeled replay. Neither assessment measures user comprehension or predicts an official result.

| Criterion | Weight | Baseline | Revised | Reason |
| --- | ---: | ---: | ---: | --- |
| Real-world usefulness | 30% | 5 | 7 | A reviewer can correct an attribution error without consuming the payment. No customer trial has measured saved time. |
| Use of v2 features | 25% | 3 | 4 | Real SDK request generation and commitment arithmetic ran locally. The required BNB operation is missing. |
| User experience | 20% | 5 | 8 | One action shows mismatch, correction and the independent payment. Evidence and outage controls are available on mobile. |
| Privacy design | 15% | 4 | 6 | The public flow uses synthetic identifiers. Device storage, key enrollment and third-party timing remain untested. |
| Technical execution | 10% | 4 | 6 | Atomic ledger tests cover races and interrupted writes. No real note was verified against a finalized commitment. |

Weighted totals are **42.5 before and 62 after**, out of 100. The missing private operation is still the largest eligibility risk.

## Three challenges

- **First-time viewer.** A payment marked valid could look like a reason to approve any invoice of that amount. Keep payment existence and invoice match in separate columns. In the [reversal capture](../evidence/browser/1440x900-reversal.png) the approval count remains zero. The [final capture](../evidence/browser/1440x900-final.png) shows the independent settlements.
- **Implementation reviewer.** A browser animation cannot establish uniqueness. The separate [verifier](../scripts/verify.mjs) recalculates the example. The [test run](../evidence/browser/clean-checkout.json) covered rollback and 20 competing clients. One claim was accepted and 19 were rejected as duplicates.
- **Sponsor reviewer.** A deployment lookup cannot stand in for a private payment. The evidence view and English pitch distinguish synthetic membership from the BNB read. A qualifying SDK operation and matching receipt on an accepted network remain necessary.

## Verification to repeat

Recheck the same first-use mismatch, correction, replay, independent payment and outage after an authorized live operation. Keep note secrets and invoice mappings local. The original 30 synthetic mismatch checks measured a median of 0.311 ms and p95 of 0.423 ms. They provide no estimate for live proof, relay, finality or discovery.

**Not tested with users.** Ask independent viewers why the first submission failed and what the auditor learned. A correct answer identifies the earlier destination reserved for B and explains why the payment can still settle A. Measure mistaken rejection of valid corrected claims and time to resolve them.

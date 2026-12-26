# One Receipt, One Claim

[Open the live app](https://one-receipt-one-claim-kyuminkim.vercel.app/) · [Pitch URL](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4) · [Submission checks](requirements.md)

**A receipt can be unused and still belong to the wrong invoice.**

1. Choose **Check BSC proofs**. The [BSC testnet transaction](https://testnet.bscscan.com/tx/0xf6e7abf7a3d4a14a239202e3f482ea9b43a86d0c8d6fef6506d445ad486f69a8) emitted four decisions for two synthetic receipts.
2. Read the first two rows together. Receipt A fails against B and succeeds against A. A replay leaves one approval. Receipt B raises the count to two.
3. Choose **Verify with BSC**. The browser reads chain 97 through PublicNode. It checks the transaction receipt, four events, code hash, final count and both proofs. Changing one public output in each proof should make both fail. If the request fails, only the saved result is available.
4. Compare the [isolated transfer evidence](../evidence/isolated/README.md). The Privacy Pools v2 SDK discovered both intended notes from local events. The wrong request and changed discovery hint yielded zero matches.

The public [ClaimTrial contract](../evidence/claims97/ClaimTrial.sol) binds two test statements to invoices at deployment. It checks proofs and records claims. It never calls a public pool or moves assets. The transfers used test tokens and a local association set on chain 31337. The [BNB fork](../evidence/isolated/fork-result.json) checked the active verifier code on a local copy of state.

Use the [public recheck instructions](../evidence/claims97/README.md) to repeat the proof checks without signing or connecting a wallet. The earlier **Run v2 SDK** exercise, [browser capture](../media/capture.json) and [release record](../deployments/walkthrough.json) cover a separate local rehearsal.

# One Receipt, One Claim

00:00:00  Two invoices. Same amount. Can a valid receipt fail on its first use?

00:00:06  This example is synthetic.

00:00:09  The payment exists in our test set. The amount matches.

00:00:14  But B asked for a different destination before payment.

00:00:19  Open Check BSC proofs to see all four decisions.

00:00:24  Our testnet contract has two fixed invoice assignments.

00:00:29  Click Verify with BSC to read the receipt and check both proofs.

00:00:34  Both proofs pass. Change either output commitment and the check fails.

00:00:39  Where did these proofs come from? We ran Privacy Pools version two.

00:00:44  Both transfers used test tokens on an isolated local chain.

00:00:49  The SDK found two encrypted notes for the matching requests.

00:00:54  The wrong requests found neither note.

00:00:58  The testnet only verifies proofs. We moved no funds through a public pool.

00:01:04  No duplicate check would catch this. The ledger is empty.

00:01:09  The receipt stays available.

00:01:12  Keep this receipt and change just the invoice.

00:01:16  A matches. Record it once.

00:01:19  Try it again. The count stays at one.

00:01:24  B gets its own payment. Two invoices, two valid claims.

00:01:30  How did we decide? Look at the two destination codes.

00:01:35  The browser signs two practice requests and builds fresh test notes.

00:01:40  Change one link in the membership proof. The check fails.

00:01:46  Audit the first claim and watch the ledger stay at zero.

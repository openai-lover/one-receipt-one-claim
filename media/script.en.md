# One Receipt, One Claim

00:00:00  Two invoices. Same amount. Can a valid receipt fail on its first use?

00:00:06  This example is synthetic.

00:00:09  The payment exists in our test set. The amount matches.

00:00:14  But B asked for a different destination before payment.

00:00:19  No duplicate check would catch this. The ledger is empty.

00:00:24  The receipt stays available.

00:00:27  Keep this receipt and change just the invoice.

00:00:31  A matches. Record it once.

00:00:34  Try it again. The count stays at one.

00:00:39  B gets its own payment. Two invoices, two valid claims.

00:00:45  How did we decide? Look at the two destination codes.

00:00:50  The recipient created a separate Privacy Pools request for each invoice.

00:00:56  We reserved each destination hash before signing.

00:01:00  One overlapping slot stops the second request.

00:01:05  We ran the version two software on synthetic notes.

00:01:10  It calculated the commitment from the note and its value.

00:01:15  For this exercise we checked membership in a local test set.

00:01:20  On BNB Chain, we read the deployed pool and its asset settings.

00:01:26  That read does not establish a private transfer.

00:01:31  A live audit needs a disclosed note and a matching entry in the pool.

00:01:37  The reviewer can check one payment without asking for account history.

00:01:43  The signed request supplies the missing invoice context.

00:01:49  If the verifier goes offline, the claim waits.

00:01:55  Multiple notes go to review. Check their total before approval.

00:02:02  The pool establishes payment. The request identifies the invoice.

00:02:08  Audit the first claim and watch the ledger stay at zero.

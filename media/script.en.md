# One Receipt, One Claim

**00:00 · Equal amounts, different bills**  
Both invoices ask for fifty. Can a valid receipt fail on its very first use?  
_Synthetic receipts_

**00:09 · Check the destination**  
Change only the bill. The receipt matches A, and the ledger records one payment.  
_Synthetic receipts_

**00:18 · A second try**  
Present the same receipt again. It adds nothing. B needs its own payment.  
_Synthetic receipts_

**00:27 · Two bills paid**  
Now B has a separate receipt. Two different destinations, two valid claims.  
_Synthetic receipts_

**00:36 · What the seller learns**  
With Privacy Pools, a seller can check one payment without seeing other purchases.  
_Design goal_

**00:45 · Who supplied the record?**  
Remove the trusted record. Matching numbers alone cannot settle the bill.  
_Missing record test_

**00:54 · An easy mistake**  
Checking only for payment would credit the wrong bill. Our check prevents it.  
_Comparison test_

**01:03 · Two signed requests**  
The browser signs two practice requests and makes fresh notes with Privacy Pools.  
_Local SDK test_

**01:12 · Changing one detail**  
Each request has its own destinations. Swapping them breaks the check.  
_Local SDK test_

**01:21 · Four decisions**  
We assigned each bill a destination before checking the first claim.  
_Recorded testnet case_

**01:30 · Change either output**  
Both proofs pass. Change either output and the testnet verifier rejects it.  
_BSC testnet read_

**01:39 · Where funds moved**  
We moved test assets on an isolated chain. The testnet checked proofs only.  
_Isolated test chain_

**01:48 · Finding the right note**  
A tag helps find a note. The software checks its contents against the request.  
_Local SDK test_

**01:57 · What remains untested**  
We inspected the public pool. We did not send a private payment through it.  
_BNB chain snapshot_

**02:06 · Try the first claim**  
Choose Audit first claim. Watch the ledger stay empty until the destination matches.  
_Interactive demo_

[Try the app](https://one-receipt-one-claim-kyuminkim.vercel.app/)

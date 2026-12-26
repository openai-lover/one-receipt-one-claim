# An invoice trial on BSC testnet

[Deployment](https://testnet.bscscan.com/tx/0xe835001ff4294fefb9d2ab2f4e8dd36d1a045d9ddbfc30593a0b6185538b5718) · [Decisions](https://testnet.bscscan.com/tx/0xf6e7abf7a3d4a14a239202e3f482ea9b43a86d0c8d6fef6506d445ad486f69a8) · [Receipt record](live97.json) · [Isolated transfer](../isolated/README.md)

The test operator pins the two synthetic statements in the constructor. Each statement includes its transaction nullifier, output commitment, three test roots, public exit amount and token, and context. A fresh invoice mapping is a trusted test input. The operator cannot change it between attempts. The contract runs the standalone generated v2 1×1 verifier for each eligible statement. The four events mean wrong invoice, approved, already used and approved. The final count is two. This is an experiment with a closed set of fixtures, not a permissionless claims system. The BSC trial never handles tokens or calls a live pool.

Run the following commands from this directory with Node 25.9 and npm 11. The first command installs the two pinned tools. The second recompiles the test contract and compares its runtime, transaction inputs, events, state and public proofs to BSC chain 97. The third command tests with a separate local Anvil binary on PATH. No wallet, signer or API key is required.

```sh
npm ci --ignore-scripts
npm run check
npm test
```

The trial verifier is generated with snarkjs 0.7.5 using the [published 1×1 setup](https://github.com/0xbow-io/privacy-pools-v2-monorepo/releases/tag/v1.0.0). See [COPYING](COPYING), [NOTICE](NOTICE), [circuit source](SOURCE.txt) and [full reproduction](../isolated/README.md). The public synthetic proofs are byte-for-byte copies of the [devnet proof pair](../isolated/standalone/proofs.json). No pool contracts are deployed by the public trial. BSC does not establish the validity of a real-world invoice, the production screening policy, funding or actual settlement.

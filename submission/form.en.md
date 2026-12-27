# One Receipt, One Claim

[HackQuest project](https://www.hackquest.io/ko/projects/One-Receipt-One-Claim) · [Event](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon) · Privacy Pools

## Introduction

Two bills ask for the same amount. One Receipt, One Claim checks which bill a private payment belongs to before granting credit.

## Description

Try paying invoice B with an unused receipt for A. The amount matches but the reserved destination differs. A rejected claim leaves the receipt available for A. A second use fails. B needs its own payment. The reviewer checks the assigned destination without asking for a full purchase history.

## Progress

The Privacy Pools v2 SDK completed two transfers on an isolated chain. A BSC testnet contract verified both proofs and rejected two altered outputs. Four claims left 0, 1, 1 and 2 approvals. The assignments were preset. The public BNB pool did not process a private transfer.

## Submitted links

- [Source code](https://github.com/openai-lover/one-receipt-one-claim)
- [Interactive website](https://one-receipt-one-claim-kyuminkim.vercel.app/)
- [X introduction](https://x.com/AlphaGgang/status/2137177802650919191)
- [English video](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4)

[Complete X copy](x.en.md) · [Technical notes](../README.md) · [Demo checks](../media/qc.json)

# One Receipt, One Claim · English walkthrough

[Watch the 1:53 video](https://one-receipt-one-claim-kyuminkim.vercel.app/pitch.mp4) · [Read the transcript](script.en.md) · [English subtitles](captions.en.srt) · [Browser observations](capture.json) · [Media checks](qc.json)

An unused receipt matches the price and fails its first claim. The invoice fixes a destination before payment. Selecting the right invoice lets the ledger credit that receipt once.

| Time | What to look for |
| --- | --- |
| 00:00 | A synthetic invoice replay distinguishes ownership from duplicate detection. |
| 00:19 | **Check BSC proofs** shows four decisions in [one BSC testnet receipt](https://testnet.bscscan.com/tx/0xf6e7abf7a3d4a14a239202e3f482ea9b43a86d0c8d6fef6506d445ad486f69a8). The count goes from zero to one, stays at one and reaches two. |
| 00:29 | **Verify with BSC** checks the deployed trial contract and both proofs. Changing either output commitment fails its check. |
| 00:39 | An [isolated Privacy Pools v2 trial](../evidence/isolated/README.md) generated the two proofs with test assets. The SDK discovered both matching notes and zero for the wrong requests. |
| 01:04 | The synthetic replay corrects the first claim, retries it and credits the other invoice. |
| 01:34 | **Run v2 SDK** builds local requests and demonstrates the altered membership path control. |

The [chain 97 trial](../evidence/claims97/README.md) checks proof statements against two preset invoice assignments. The deposits and private transfers ran only on isolated chain 31337. This recording establishes no public pool transfer or live screening decision.

## Reading the measurements

Chrome captured the deployed app. The public trial was recorded at block 150721787. The read-only check observed block 150724790 and took 563 ms from click to measured result. A separate SDK check took 642 ms in the browser, including 282 ms reported inside the app. Both are single observations. Network conditions and local timing vary.

The synthetic replay uses a presentation clock. The proof and SDK checks use a separate real clock. The edit adds close-ups and holds frames for readability. Use the browser observations above for timings. English captions are burned in. The narration combines edited English speech from OpenAI Sound. The published MP4 contains the audio. No voice source file or credential is included.

## Reproduction

Use Node 25, Chrome, FFmpeg with libass and libx264, and ffprobe. Optional native installers target Apple silicon. Other platforms can set FFMPEG and FFPROBE to absolute executable paths. From a copy of the repository, run the following commands.

```sh
cd media/editor
npm ci
node qc.mjs ../timeline.json
```

The renderer overwrites the media files. Run it from that same directory for a silent take, or append a path to an authorized narration WAV.

```sh
node render.mjs ../timeline.json https://one-receipt-one-claim-kyuminkim.vercel.app/
```

A new take requires access to the BSC testnet RPC. The recorder checks the measured state and the expected read calls. It stops if the network check is incomplete. Inspect any new frames and captions before publishing.

# Time-Lock Puzzles

An interactive, browser-only demonstration of the **Rivest–Shamir–Wagner (RSW) time-lock puzzle** — part of the [Crypto Lab](https://systemslibrarian.github.io/crypto-lab/) suite.

## 1. What It Is

A **time-lock puzzle** seals a message under a key that anyone can try to derive. This demo uses the Rivest–Shamir–Wagner construction. Given an RSA-style modulus `N = p·q` and a base `a`, the ordinary solver calculates `b = a^(2^t) mod N` by squaring `t` times in order (`xᵢ₊₁ = xᵢ² mod N`). For suitable parameters, the construction assumes there is no substantially faster route without a trapdoor. The factorisation of `N` gives its holder a shortcut. The step count sets the work for the squaring algorithm. Its duration depends on the hardware.

The demo seals the message with **AES-256-GCM** under `SHA-256(b)`. Successful authentication checks the sealed message under that derived key. The demo does not include puzzle metadata such as the displayed step count as GCM associated data, and success alone provides no evidence about how the solver obtained the key.

> **Scope.** Not production crypto — a teaching demo. BigInt squaring and WebCrypto AES-GCM are real; the default 1024-bit modulus and this implementation are not a production security claim. Use invented messages. The creator retains a trapdoor, and a measured browser delay is not a guarantee about an attacker's hardware.

## 2. When to Use It

- **Sending data into the future / delayed disclosure** — escrow or dead-man switches where openability must not depend on trusting a custodian.
- **Sealed-bid auctions** — a protocol can make early opening costly if its setup and hardware assumptions hold.
- **Randomness beacons & commit-reveal** — a VDF can make it harder to test many candidate outputs after fixing an input.
- **As the engine of a Verifiable Delay Function (VDF)** — the same squaring chain underlies Pietrzak/Wesolowski VDFs. Their fast-to-check proofs establish an output for a given input and work parameter.
- **Deadline-sensitive uses** need their own timing, hardware and setup assumptions. The step count alone provides no calendar guarantee.

See [Rivest, Shamir and Wagner, §2](https://people.csail.mit.edu/rivest/pubs/RSW96.pdf#page=2) for the timing assumptions and [Boneh et al.](https://crypto.stanford.edu/~dabo/pubs/abstracts/VDF.html) for the VDF definition.

## 3. Live Demo

**[systemslibrarian.github.io/crypto-lab-time-lock-puzzle](https://systemslibrarian.github.io/crypto-lab-time-lock-puzzle/)**

Type a secret, choose a difficulty (number of sequential squarings `t`) and modulus size — each size is labelled with its security status: 512-bit is **broken** (factorable in hours), 1024-bit is **deprecated** (NIST-disallowed for new use since 2013, and the demo default only because generating the two primes for a 2048-bit modulus in-browser is slower), 2048-bit is the current minimum for real use — and generate a puzzle. Then solve it: watch the squarings accumulate in a Web Worker with live progress and a per-device time estimate. Contrast three openings — the **honest sequential solve**, a **cheat** that skips the work (rejected by AES-GCM, failing closed), and the **creator's trapdoor**, which computes `e = 2^t mod φ(N)` and then `b = a^e mod N`. All cryptography runs in your browser with JavaScript `BigInt` + WebCrypto; nothing is sent to a server.

## 4. How to Run Locally

```bash
git clone https://github.com/systemslibrarian/crypto-lab-time-lock-puzzle
cd crypto-lab-time-lock-puzzle
npm install
npm run dev
```

Run `npm test` to check the math and message handling, including that the sequential solve and trapdoor shortcut derive the same key. No environment variables are required.

## 5. Part of the Crypto-Lab Suite

> One of the live browser demos at
> [systemslibrarian.github.io/crypto-lab](https://systemslibrarian.github.io/crypto-lab/)
> — spanning Atbash (600 BCE) through NIST FIPS 203/204/205 (2024).

---

*"Whether you eat or drink, or whatever you do, do all to the glory of God." — 1 Corinthians 10:31*

## Further reading

<!-- BEGIN GENERATED FURTHER READING -->

- **AES component.** National Institute of Standards and Technology (US). Advanced Encryption Standard (AES). FIPS 197, updated 2023. [doi:10.6028/NIST.FIPS.197-upd1](https://doi.org/10.6028/NIST.FIPS.197-upd1). The defining AES construction specification for the component named in the lab.
- **SHA-2 component.** National Institute of Standards and Technology (US). Secure Hash Standard (SHS). FIPS 180-4, NIST, 2015. [doi:10.6028/NIST.FIPS.180-4](https://doi.org/10.6028/NIST.FIPS.180-4). The defining SHA-256 and SHA-512 function specification for the hash component.

<!-- END GENERATED FURTHER READING -->

The page and this list share `src/reading.json`. Run `npm run reading:write` in the application directory after editing it; the build runs `npm run reading:check`. [The verification record](docs/doi-verification.json) records bibliographic metadata and editions. Existing cryptographic code and dated research claims are unchanged.

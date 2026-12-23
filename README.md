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

The research papers and specifications behind this lab: where each construction comes from, the attacks and analyses that test it, and the standards it follows. Each note says what that source adds to this lab.

- **Original time-lock puzzle paper.** Ronald L. Rivest, Adi Shamir and David A. Wagner. Time-lock Puzzles and Timed-release Crypto. MIT Laboratory for Computer Science, technical report MIT/LCS/TR-684, 1996. [MIT/LCS/TR-684 at DSpace@MIT](https://hdl.handle.net/1721.1/149822). Introduces time-lock puzzles for sending information into the future and proposes the puzzle this lab builds, which rests on the assumption that repeated squaring modulo an RSA modulus is inherently sequential.
- **Repeated squaring and factoring.** Lior Rotem and Gil Segev. Generically Speeding-Up Repeated Squaring Is Equivalent to Factoring: Sharp Thresholds for All Generic-Ring Delay Functions. Advances in Cryptology – CRYPTO 2020, Springer, 2020. [doi:10.1007/978-3-030-56877-1_17](https://doi.org/10.1007/978-3-030-56877-1_17). Proves that speeding up repeated squaring with generic-ring algorithms is equivalent to factoring the modulus, which ties the Security tab's sequentiality assumption to the factorisation behind the creator's trapdoor.
- **Fastest squaring hardware.** Ahmet Can Mert, Erdinç Öztürk and Erkay Savaş. Low-Latency ASIC Algorithms of Modular Squaring of Large Integers for VDF Evaluation. IEEE Transactions on Computers, 2020. [doi:10.1109/TC.2020.3043400](https://doi.org/10.1109/TC.2020.3043400). Designs modular-squaring circuits for ASICs that aim at the lowest latency for a^(2^t) mod N, the fastest-hardware question that the Security tab says sets the real delay against an attacker.
- **Verifiable delay functions defined.** Dan Boneh, Joseph Bonneau, Benedikt Bünz and Ben Fisch. Verifiable Delay Functions. Advances in Cryptology – CRYPTO 2018, Springer, 2018. [doi:10.1007/978-3-319-96884-1_25](https://doi.org/10.1007/978-3-319-96884-1_25). Introduces verifiable delay functions, which take a long sequential computation to evaluate but have outputs anyone can check quickly: the property the VDFs tab adds to this puzzle.
- **Survey of the Pietrzak and Wesolowski VDFs.** Dan Boneh, Benedikt Bünz and Ben Fisch. A Survey of Two Verifiable Delay Functions Using Proof of Exponentiation. IACR Communications in Cryptology, 2024. [doi:10.62056/av7tudhdj](https://doi.org/10.62056/av7tudhdj). Compares the two VDFs the VDFs tab names, Pietrzak's and Wesolowski's, gives a new security proof for one, presents an attack on an incorrect implementation of the other, and compares the assumptions each needs.
- **AES-GCM mode.** Morris Dworkin. Recommendation for Block Cipher Modes of Operation: Galois/Counter Mode (GCM) and GMAC. NIST SP 800-38D, 2007. [doi:10.6028/NIST.SP.800-38D](https://doi.org/10.6028/NIST.SP.800-38D). Specifies the authenticated encryption that seals the message here; its decryption returns no plaintext when the tag does not verify, which is why the Solve tab's attempt to skip the work fails closed.
- **AES component.** National Institute of Standards and Technology (US). Advanced Encryption Standard (AES). FIPS 197, updated 2023. [doi:10.6028/NIST.FIPS.197-upd1](https://doi.org/10.6028/NIST.FIPS.197-upd1). The defining AES construction specification for the component named in the lab.
- **SHA-2 component.** National Institute of Standards and Technology (US). Secure Hash Standard (SHS). FIPS 180-4, NIST, 2015. [doi:10.6028/NIST.FIPS.180-4](https://doi.org/10.6028/NIST.FIPS.180-4). The defining SHA-256 and SHA-512 function specification for the hash component.

<!-- END GENERATED FURTHER READING -->

The page and this list share `src/reading.json`. Run `npm run reading:write` in the application directory after editing it; the build runs `npm run reading:check`. [The verification record](docs/doi-verification.json) records bibliographic metadata and editions. Existing cryptographic code and dated research claims are unchanged.

## Related demos

<!-- BEGIN GENERATED RELATED DEMOS -->

- [VDF](https://systemslibrarian.github.io/crypto-lab-vdf/)
- [Beacon Lock](https://systemslibrarian.github.io/crypto-lab-beacon-lock/)
- [Factor Forge](https://systemslibrarian.github.io/crypto-lab-factor-forge/)
- [Educational RSA](https://systemslibrarian.github.io/crypto-lab-rsa-educational/)
- [AES Modes](https://systemslibrarian.github.io/crypto-lab-aes-modes/)
- [Commit Gate](https://systemslibrarian.github.io/crypto-lab-commit-gate/)

<!-- END GENERATED RELATED DEMOS -->

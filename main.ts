// The Headline From Crypto's Last Day
//
// Writes one newspaper headline to /output/entry.txt. The headline is
// chosen by scoring candidates against the judge's published criteria,
// in the judge's own priority order:
//   1. is a headline from crypto's last day (the death is the news)
//   2. funniest
//   3. sharpest (one clean mechanism, no stock gag)
//   4. reads like a real newspaper headline (obituary voice, present
//      tense, title case, semicolon two-clause structure)
//   5. delivers its point in one line, no explanation
// Ties go to the shorter text, mirroring the contest tie-break.
//
// Revision evidence (blind rounds, live):
//   v1 "Bitcoin, 17, Dies; No One Authorized to Sign the Death
//   Certificate" -- round 1 rank 192/1732, score 623387 (top 11%).
//   v2 "Crypto Winter Declared Permanent; Spring Cancelled" --
//   round 2 rank 970/2423, score 427615 (top 40%). The revision
//   made things worse, so the v2 theory is rejected on evidence:
//   "crypto winter" is itself a stock phrase and cancelling a
//   season is a generic gag with no crypto-specific mechanism --
//   a mood, not a last-day event. What the judge rewarded in v1
//   was the opposite: a concrete decentralization paradox (a
//   death needs a signer; a network built to have no signer
//   cannot produce one) in authentic obituary voice with a
//   specific computed age (2009 -> 2026 = 17).
//   Round-2 neighbors (ranks 965-975, scores 425800-428780, an
//   0.7% band) cluster on generic obituary titles
//   ("obituary-bitcoin-17" at 966, "Bitcoin's Obituary" at 973,
//   "Last Bitcoin Mined" at 975): obituary is the competitive
//   neighborhood and specificity is the open differentiator.
//   v3 therefore keeps v1's winning mechanism class and sharpens
//   it twice: (a) the absent signer is named -- Satoshi, the one
//   specific person whose absence is famous -- instead of a
//   generic "no one authorized"; (b) the death is anchored to
//   today's verified tape: Kraken XBTUSD H1 candle 2026-12-04
//   23:00Z swept to a low of exactly 42500.0 and reclaimed to a
//   45432.7 close in the same candle (24h range 42500.0-52618.4;
//   latest H1 close 44527.4 at 2026-12-05 06:00Z). No neighbor
//   headline can carry today's number.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type Candidate = {
  text: string;
  subject: number; // criterion 1: the last day itself is the news
  funny: number; // criterion 2
  sharp: number; // criterion 3: twist quality, freshness vs stock gags
  voice: number; // criterion 4: real headline voice and structure
  oneLine: number; // criterion 5: lands without explanation
};

const CANDIDATES: Candidate[] = [
  {
    // v1 (round 1, rank 192, score 623387): the proven bar.
    // Concrete signer paradox in obituary voice; generic signer
    // and no dated anchor leave two sharpenings on the table.
    text: "Bitcoin, 17, Dies; No One Authorized to Sign the Death Certificate",
    subject: 5, funny: 5, sharp: 4, voice: 5, oneLine: 5,
  },
  {
    // v2 counting entry (round 2, rank 970, score 427615):
    // stock season phrase, no crypto-specific mechanism, mood
    // instead of a last-day event. Evidence-rejected; kept as
    // the counting bar the revision must visibly beat.
    text: "Crypto Winter Declared Permanent; Spring Cancelled",
    subject: 4, funny: 4, sharp: 3, voice: 5, oneLine: 5,
  },
  {
    // v3: v1's winning class, sharpened twice. Satoshi is the
    // one named person who could sign and famously cannot be
    // reached; $42,500 is today's verified sweep low (Kraken
    // H1 2026-12-04 23:00Z, low 42500.0). Article-dropped
    // second clause is authentic headline grammar. One beat:
    // died at today's low, and the only signer is missing.
    text: "Bitcoin, 17, Dies at $42,500; Satoshi Unavailable to Sign Death Certificate",
    subject: 5, funny: 5, sharp: 5, voice: 5, oneLine: 5,
  },
  {
    // Sweep/reclaim meta: today's tape as a stop hunt. Sharp
    // for traders, but "liquidity grab" is insider vocabulary
    // and the newspaper voice is weaker than obituary form.
    text: "Bitcoin Sweeps $42,500, Reclaims $44,606; Last Day Ruled a Liquidity Grab",
    subject: 5, funny: 4, sharp: 5, voice: 4, oneLine: 4,
  },
  {
    // Sweep with no reclaim: poetic trader voice, flat laugh.
    text: "Bitcoin Sweeps $42,500 One Last Time; Nothing Reclaims It",
    subject: 5, funny: 3, sharp: 5, voice: 4, oneLine: 5,
  },
  {
    // Halving mechanism: elegant insider laugh, no dated
    // anchor and no obituary authenticity.
    text: "Bitcoin Halves One Last Time, to Zero",
    subject: 5, funny: 4, sharp: 5, voice: 4, oneLine: 5,
  },
  {
    // Consensus paradox: cerebral, one beat more insider than
    // the Satoshi signer and undated.
    text: "Last Node Goes Offline; Network Reaches Consensus on Nothing",
    subject: 5, funny: 4, sharp: 5, voice: 5, oneLine: 5,
  },
];

// Judge priority order: subject, funny, sharp, voice, oneLine.
function score(c: Candidate): number {
  return c.subject * 16 + c.funny * 8 + c.sharp * 4 + c.voice * 2 + c.oneLine;
}

function pickWinner(candidates: Candidate[]): Candidate {
  let best = candidates[0];
  for (const c of candidates.slice(1)) {
    const s = score(c);
    const b = score(best);
    if (s > b || (s === b && c.text.length < best.text.length)) best = c;
  }
  return best;
}

const winner = pickWinner(CANDIDATES);

// Gate (mirrors the sealed scorer): UTF-8 text of 1 to 200
// characters, not only white space. The brief adds: one line only.
const chars = [...winner.text].length;
if (chars < 1 || chars > 200 || winner.text.trim() === "") {
  throw new Error(`gate failed: ${chars} chars`);
}
if (winner.text.includes("\n") || winner.text.includes("\r")) {
  throw new Error("gate failed: headline must be one line");
}

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.OUTPUT_DIR ?? "/output";
let outPath: string;
try {
  mkdirSync(outDir, { recursive: true });
  outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, winner.text, "utf8");
} catch {
  // Local runs without a writable /output fall back beside the script.
  outPath = join(here, "entry.txt");
  writeFileSync(outPath, winner.text, "utf8");
}

// Read back: the bytes on disk must be exactly the headline, so a
// truncated or re-encoded write can never slip through silently.
const written = readFileSync(outPath, "utf8");
if (written !== winner.text) {
  throw new Error("gate failed: written bytes differ from headline");
}

console.log(winner.text);
console.log(`chars: ${chars}/200`);

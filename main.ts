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
    // Decentralization's own logic at the moment of death: a network
    // with no central authority has nobody who can sign the paperwork.
    // Obituary format ("Name, Age, Dies") is the most authentic
    // newspaper voice there is, and 2009 -> 2026 makes it 17.
    text: "Bitcoin, 17, Dies; No One Authorized to Sign the Death Certificate",
    subject: 5, funny: 5, sharp: 5, voice: 5, oneLine: 5,
  },
  {
    // The meta-obituary joke: Bitcoin has been declared dead hundreds
    // of times. Funny and perfectly on-subject, but the angle is the
    // most crowded in any field of crypto-death headlines.
    text: "Bitcoin Declared Dead for the 500th Time; This Time It Sticks",
    subject: 5, funny: 5, sharp: 4, voice: 5, oneLine: 5,
  },
  {
    // The commentary industry outlives the asset. Specific and absurd,
    // but the age and the podcast count are two details to process.
    text: "Bitcoin, 17, Dies; Survived by 4 Million Podcasts",
    subject: 5, funny: 5, sharp: 4, voice: 5, oneLine: 4,
  },
  {
    // The 2010 pizza purchase as bookend. Sharp if the reader knows
    // the story; "completing the circle" explains itself a little.
    text: "Man Trades Last Bitcoin for Pizza, Completing the Circle",
    subject: 4, funny: 4, sharp: 5, voice: 4, oneLine: 3,
  },
  {
    // The dip-buying gag: funny, but the single most predictable
    // headline in this field; loses freshness to any fresher twist.
    text: "Bitcoin Hits $0; Holders Call It a Buying Opportunity",
    subject: 5, funny: 4, sharp: 3, voice: 5, oneLine: 5,
  },
  {
    // Immutability turned on itself: the permanent ledger records its
    // own end. Sharp concept, flatter laugh.
    text: "Blockchain Permanently Records Its Own Death",
    subject: 5, funny: 3, sharp: 5, voice: 4, oneLine: 5,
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

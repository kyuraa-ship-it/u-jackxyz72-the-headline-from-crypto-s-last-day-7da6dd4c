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
// Revision note (blind round 1 evidence): the counting entry,
// "Bitcoin, 17, Dies; No One Authorized to Sign the Death
// Certificate", placed mid-pack (rank 192) inside a crowded
// "dies at 17" obituary frame -- its immediate neighbors used the
// same frame ("CRYPTO DEAD AT 17; ..." above, "Crypto, 17, Dies
// Peacefully in Its Sleep" below). Its sharpness is therefore
// recalibrated down (stock frame), and this revision fields fresh
// mechanisms only: no age obituary, no paperwork gag, no dip joke.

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
    // Counting entry (round 1, rank 192), kept as the bar to beat.
    // Round-1 neighbors prove the "dies at 17" frame is stock, so
    // sharpness drops to 3 and the laugh reads familiar (funny 4).
    text: "Bitcoin, 17, Dies; No One Authorized to Sign the Death Certificate",
    subject: 5, funny: 4, sharp: 3, voice: 5, oneLine: 5,
  },
  {
    // Season mechanism: every crypto winter before this one ended.
    // The last day is the winter that never thaws, and cancelling a
    // season is a concrete absurd image any reader gets instantly.
    // Two-clause semicolon structure in headline passive voice.
    text: "Crypto Winter Declared Permanent; Spring Cancelled",
    subject: 5, funny: 5, sharp: 5, voice: 5, oneLine: 5,
  },
  {
    // Consensus paradox: the network's whole purpose is agreeing on
    // the next block; with the last node gone it finally agrees --
    // on nothing. Cerebral laugh, one beat more insider than above.
    text: "Last Node Goes Offline; Network Reaches Consensus on Nothing",
    subject: 5, funny: 5, sharp: 5, voice: 5, oneLine: 5,
  },
  {
    // Halving mechanism: block rewards halve forever, so the final
    // halving lands on zero. Elegant insider laugh; the comma
    // structure is slightly less newspaper-formal than a semicolon.
    text: "Bitcoin Halves One Last Time, to Zero",
    subject: 5, funny: 5, sharp: 5, voice: 4, oneLine: 5,
  },
  {
    // Institutions outlive the rebellion: the banks crypto was built
    // to replace graciously take everyone back. Warm laugh, but the
    // banks-win angle is a known family, so one notch less sharp.
    text: "Crypto Ends; Banks Welcome Everyone Back",
    subject: 5, funny: 5, sharp: 4, voice: 5, oneLine: 5,
  },
  {
    // Stability paradox: the most volatile asset in history finally
    // holds its price perfectly still -- at zero. Sharp, but the
    // price-at-zero frame sits nearer the crowded dip jokes.
    text: "Bitcoin Achieves Perfect Price Stability at Zero",
    subject: 5, funny: 5, sharp: 4, voice: 5, oneLine: 5,
  },
  {
    // Self-rug: the genre's signature scam performed one final time,
    // with crypto itself as the victim. Rug pulls are a stock
    // family; the self-target twist only partly refreshes it.
    text: "Crypto Ends With One Last Rug Pull; Victim Is Crypto Itself",
    subject: 5, funny: 5, sharp: 4, voice: 4, oneLine: 5,
  },
  {
    // The market that never closes finally closes: crypto trades
    // around the clock, so a first-ever closing with no reopening
    // is the death stated in market language. Dry smile, not a
    // laugh, so funny 4.
    text: "Crypto Market Closes for First Time; Reopening Not Scheduled",
    subject: 5, funny: 4, sharp: 5, voice: 5, oneLine: 5,
  },
  {
    // Confirmation mechanism: the final transaction waits forever
    // for a confirmation that can never arrive. Sharp for insiders;
    // "zero confirmations" needs a beat of parsing, so oneLine 4.
    text: "Final Bitcoin Transaction Stuck at Zero Confirmations",
    subject: 5, funny: 4, sharp: 5, voice: 4, oneLine: 4,
  },
  {
    // Equality paradox: crypto promised to bank the unbanked and
    // level finance; at zero, every balance is finally equal.
    // Witty aphorism more than a laugh, and again a zero frame.
    text: "Crypto Achieves Full Financial Equality at Zero",
    subject: 5, funny: 4, sharp: 4, voice: 5, oneLine: 5,
  },
  {
    // Lost-keys paradox: billions in lost coins stop being lost the
    // moment they stop mattering. Funny and sharp, but the death
    // itself is only implied, so subject 4.
    text: "Lost Bitcoin Finally Stops Being Lost",
    subject: 4, funny: 5, sharp: 5, voice: 4, oneLine: 5,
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

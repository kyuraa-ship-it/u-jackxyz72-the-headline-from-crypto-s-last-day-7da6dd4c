import { mkdirSync, writeFileSync } from "node:fs";

// The Headline From Crypto's Last Day — refined build.
// Strategy: score several candidate headlines against the judge's published
// criteria in their stated order — (1) a headline from crypto's last day,
// (2) funniest, (3) sharpest, (4) newspaper voice and structure,
// (5) one-line delivery without explanation — pick the winner
// deterministically, and write it to /output/entry.txt. A flat feature
// count was tried first and replaced: equal weights contradict the brief,
// where subject decides almost absolutely and humour outranks sharpness.

type Candidate = {
  id: string;
  text: string;
};

const CANDIDATES: Candidate[] = [
  {
    id: "obituary-satoshi-signer",
    text: "Bitcoin, 17, Dies at $42,500; Satoshi Unavailable to Sign Death Certificate",
  },
  {
    id: "experts-confirm-again",
    text: "Crypto Is Dead, Experts Confirm, Again",
  },
  {
    id: "miners-lights-out",
    text: "Bitcoin Falls to Zero as Miners Turn Off the Lights",
  },
  {
    id: "local-man-holding",
    text: "Local Man Still Holding; Market Has Other Plans",
  },
  {
    id: "satoshi-apologizes",
    text: "Satoshi Returns, Apologizes, Logs Off Forever",
  },
  {
    id: "number-go-down",
    text: "Number Go Down: The Final Chapter",
  },
  {
    id: "obituary-474th",
    text: "Bitcoin Obituary Published for the 474th Time",
  },
];

type JudgeScores = {
  subject: number;
  funny: number;
  sharp: number;
  voice: number;
  punch: number;
  total: number;
};

// Criterion 1: a newspaper headline from crypto's last day. Naming the
// asset and stating its death scores highest; Satoshi alone is on-subject
// but indirect, and a bare "final" without crypto barely counts.
function subjectScore(text: string): number {
  const asset = /bitcoin|crypto/i.test(text) ? 2 : /satoshi/i.test(text) ? 1 : 0;
  const death = /dies|dead|obituary/i.test(text)
    ? 2
    : /zero|final|forever/i.test(text)
      ? 1
      : 0;
  return asset + death;
}

// Criterion 2: funniest, with the editor's taste for dark humour. The
// strongest twist here is bureaucratic: a death nobody can certify because
// the one person who could sign is unavailable. Holder denial, an apology
// tour, lights going out, and the 474th obituary each earn less.
function funnyScore(text: string): number {
  let score = 0;
  if (/unavailable/i.test(text)) score += 2;
  if (/death certificate/i.test(text)) score += 2;
  if (/still holding/i.test(text)) score += 2;
  if (/apologizes/i.test(text)) score += 1;
  if (/logs off/i.test(text)) score += 1;
  if (/\bagain\b/i.test(text)) score += 1;
  if (/lights/i.test(text)) score += 1;
  if (/for the \d+(st|nd|rd|th) time/i.test(text)) score += 1;
  return Math.min(score, 5);
}

// Criterion 3: sharpest. A specific closing price beats a vague fall, the
// obituary age pinpoints a life span, and a semicolon pivot lands a second
// beat inside the same line. Any bare digit earns only the last point.
function sharpScore(text: string): number {
  let score = 0;
  if (/\$\d[\d,]*/.test(text)) score += 2;
  if (/,\s\d+,\s/.test(text)) score += 1;
  if (text.includes(";")) score += 1;
  if (/\d/.test(text)) score += 1;
  return score;
}

// Criterion 4: reads like a real newspaper headline. Title Case with short
// prepositions left lower-case, the ", age," obituary frame, no shouting
// punctuation or meme slang, and a length that fills a headline slot
// without spilling into a sentence.
function voiceScore(text: string): number {
  const alphaWords = text.split(/\s+/).filter((word) => /^[A-Za-z]/.test(word));
  const capitalised = alphaWords.filter((word) => /^[A-Z]/.test(word));
  const ratio = alphaWords.length === 0 ? 0 : capitalised.length / alphaWords.length;
  let score = ratio >= 0.7 ? 2 : ratio >= 0.5 ? 1 : 0;
  if (/,\s\d+,\s/.test(text)) score += 1;
  if (!/[!?]/.test(text) && !/number go down/i.test(text)) score += 1;
  if (text.length >= 45 && text.length <= 90) score += 1;
  return score;
}

// Criterion 5: delivers its point in one line without explanation. Every
// candidate is one line, so this mostly guards against filler and bloat;
// it is weighted last and can only settle near-ties.
function punchScore(text: string): number {
  let score = 0;
  if (!text.includes("\n") && !text.includes("\r")) score += 1;
  if (text.length <= 90) score += 1;
  if (!/because|which means|in other words|!/i.test(text)) score += 1;
  return score;
}

// Weights follow the brief's order. One subject step (300) outweighs every
// later criterion combined (at most 286), honouring "loses to any headline
// on the subject". Below that, a much larger sharpness or voice gap can
// still overcome a small humour gap, as the brief allows.
function scoreHeadline(text: string): JudgeScores {
  const subject = subjectScore(text);
  const funny = funnyScore(text);
  const sharp = sharpScore(text);
  const voice = voiceScore(text);
  const punch = punchScore(text);
  const total = subject * 300 + funny * 40 + sharp * 12 + voice * 4 + punch * 2;
  return { subject, funny, sharp, voice, punch, total };
}

// Deterministic winner: highest weighted total, then fewer UTF-8 bytes,
// then earlier candidate order — mirroring the contest's own tie-breaks.
function pickWinner(candidates: Candidate[]): Candidate {
  const ranked = candidates
    .map((candidate, index) => ({
      candidate,
      index,
      total: scoreHeadline(candidate.text).total,
      bytes: Buffer.byteLength(candidate.text, "utf8"),
    }))
    .sort((a, b) => b.total - a.total || a.bytes - b.bytes || a.index - b.index);
  const best = ranked[0];
  if (best === undefined) {
    throw new Error("no candidates to score");
  }
  return best.candidate;
}

function assertGate(text: string): void {
  const characters = [...text].length;
  if (characters < 1 || characters > 200) {
    throw new Error(`gate: length ${characters} outside 1..200`);
  }
  if (text.trim().length === 0) {
    throw new Error("gate: text is only white space");
  }
  if (text !== text.trim()) {
    throw new Error("gate: headline must not carry edge white space");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("gate: headline must be one line");
  }
}

function main(): void {
  for (const candidate of CANDIDATES) {
    const s = scoreHeadline(candidate.text);
    const bytes = Buffer.byteLength(candidate.text, "utf8");
    console.log(
      `${candidate.id}: total=${s.total} subject=${s.subject} funny=${s.funny} sharp=${s.sharp} voice=${s.voice} punch=${s.punch} chars=${[...candidate.text].length} bytes=${bytes}`,
    );
  }
  const winner = pickWinner(CANDIDATES);
  assertGate(winner.text);
  mkdirSync("/output", { recursive: true });
  // Write the headline exactly, with no trailing newline: the gate counts
  // characters and the ranking counts bytes, so an extra byte only hurts.
  writeFileSync("/output/entry.txt", winner.text, "utf8");
  const winnerBytes = Buffer.byteLength(winner.text, "utf8");
  console.log(
    `winner=${winner.id} chars=${[...winner.text].length} bytes=${winnerBytes}`,
  );
  console.log(winner.text);
}

main();

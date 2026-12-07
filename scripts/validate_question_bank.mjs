import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (path) => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
const questions = readJson('src/data/questions.json');
const explanations = readJson('src/data/explanations.json');
const mnemonics = readJson('src/data/mnemonics.json');
const errors = [];
const expectedChapterCounts = { 1: 180, 2: 25, 3: 58, 4: 37, 5: 185, 6: 115 };
const expectedCriticalByChapter = { 1: 47, 2: 2, 3: 11, 4: 0, 5: 0, 6: 0 };
const chapterCounts = Object.fromEntries(Object.keys(expectedChapterCounts).map((id) => [id, 0]));
const criticalCounts = Object.fromEntries(Object.keys(expectedChapterCounts).map((id) => [id, 0]));
const seenIds = new Set();
const figurePaths = new Set();

if (questions.length !== 600) errors.push(`Expected 600 questions; found ${questions.length}.`);

for (const question of questions) {
  if (!Number.isInteger(question.id) || question.id < 1 || question.id > 600) {
    errors.push(`Invalid question id: ${question.id}.`);
    continue;
  }
  if (seenIds.has(question.id)) errors.push(`Duplicate question id: ${question.id}.`);
  seenIds.add(question.id);

  const expectedChapter = expectedChapterCounts[question.chapter];
  if (!expectedChapter) errors.push(`Question ${question.id} has invalid chapter ${question.chapter}.`);
  else chapterCounts[question.chapter] += 1;

  const optionIds = new Set(question.options.map((option) => option.id));
  if (optionIds.size !== question.options.length || !optionIds.has(question.correctOption)) {
    errors.push(`Question ${question.id} has duplicate options or an invalid correctOption.`);
  }

  if (question.critical) criticalCounts[question.chapter] += 1;

  if (question.figure) {
    const figurePath = resolve(root, 'public', question.figure.replace(/^\//, ''));
    figurePaths.add(figurePath);
    if (!existsSync(figurePath)) errors.push(`Question ${question.id} references missing image ${question.figure}.`);
  }
}

for (let id = 1; id <= 600; id += 1) {
  if (!seenIds.has(id)) errors.push(`Missing question id ${id}.`);
  const explanation = explanations[String(id)];
  if (!explanation?.whyCorrect?.trim() || !explanation?.principle?.trim()) {
    errors.push(`Question ${id} is missing a useful explanation or principle.`);
    continue;
  }
  if (explanation.whyCorrect.length < 25) errors.push(`Question ${id} explanation is too short.`);
  if (/Lựa chọn này trả lời trực tiếp|Câu hỏi yêu cầu: “/.test(explanation.whyCorrect)) {
    errors.push(`Question ${id} still contains a generic fallback explanation.`);
  }
}

const explanationIds = Object.keys(explanations);
if (explanationIds.length !== 600) errors.push(`Expected 600 explanations; found ${explanationIds.length}.`);
if (new Set(Object.values(explanations).map((item) => item.whyCorrect)).size !== 600) {
  errors.push('Question-specific explanations contain duplicate whyCorrect text.');
}

for (const [chapter, expected] of Object.entries(expectedChapterCounts)) {
  if (chapterCounts[chapter] !== expected) {
    errors.push(`Chapter ${chapter}: expected ${expected} questions; found ${chapterCounts[chapter]}.`);
  }
  if (criticalCounts[chapter] !== expectedCriticalByChapter[chapter]) {
    errors.push(`Chapter ${chapter}: expected ${expectedCriticalByChapter[chapter]} critical questions; found ${criticalCounts[chapter]}.`);
  }
}

if (mnemonics.length !== 6) errors.push(`Expected tips for 6 chapters; found ${mnemonics.length}.`);
for (const chapter of mnemonics) {
  if (!chapter.tips?.length) errors.push(`Chapter ${chapter.chapter} has no memory tips.`);
  for (const tip of chapter.tips ?? []) {
    if (!tip.scope?.trim() || !tip.exceptions?.trim()) {
      errors.push(`Tip ${tip.id} is missing its scope or exception notes.`);
    }
    for (const id of tip.exampleIds ?? []) {
      if (!seenIds.has(id)) errors.push(`Tip ${tip.id} references unknown question ${id}.`);
    }
  }
}

const imageCount = readdirSync(resolve(root, 'public/figures')).filter((name) => name.endsWith('.webp')).length;
if (imageCount !== 318 || figurePaths.size !== 318) {
  errors.push(`Expected 318 referenced WebP figures; found ${figurePaths.size} referenced paths and ${imageCount} files.`);
}

if (errors.length) {
  console.error(`Data check failed with ${errors.length} issue(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log('Data check passed: 600 questions, 60 critical questions, 600 specific explanations, 6 mnemonic chapters, and 318 linked figures.');
}

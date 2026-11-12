/**
 * Replaces the crawl-space.jpg image (and its alt text) inside every
 * <picture class="cs-picture"> block on index.html and all location hub pages.
 *
 * Usage (from the project root, with this file saved in /scripts):
 *   node scripts/replace-crawlspace-image.js            # apply changes
 *   node scripts/replace-crawlspace-image.js --dry-run  # preview only
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DRY_RUN = process.argv.includes('--dry-run');

const OLD_IMAGE = 'crawl-space.jpg';
const NEW_IMAGE = 'staff-outside-green-van.jpg';
const NEW_ALT = 'Company worker posing outside company vehicle professionally';

const INDEX_FILE = path.join(ROOT, 'src', 'index.html');
const HUBS_DIR = path.join(ROOT, 'src', 'content', 'pages', 'location-hubs');

// Matches each <picture class="cs-picture"> ... </picture> block
const PICTURE_REGEX = /<picture\b[^>]*class="[^"]*\bcs-picture\b[^"]*"[^>]*>[\s\S]*?<\/picture>/g;

function getTargetFiles() {
  const files = [];

  if (fs.existsSync(INDEX_FILE)) {
    files.push(INDEX_FILE);
  } else {
    console.warn(`! Not found: ${path.relative(ROOT, INDEX_FILE)}`);
  }

  if (fs.existsSync(HUBS_DIR)) {
    for (const name of fs.readdirSync(HUBS_DIR)) {
      if (name.endsWith('.html')) files.push(path.join(HUBS_DIR, name));
    }
  } else {
    console.warn(`! Not found: ${path.relative(ROOT, HUBS_DIR)}`);
  }

  return files;
}

function updatePictureBlock(block) {
  // Only touch blocks that actually use the old image
  if (!block.includes(OLD_IMAGE)) return block;

  return block
    .split(OLD_IMAGE).join(NEW_IMAGE)
    // Replace the alt attribute on the <img> tag inside the picture
    .replace(/(<img\b[^>]*?\balt=)"[^"]*"/, `$1"${NEW_ALT}"`);
}

let changedFiles = 0;
let changedBlocks = 0;

for (const file of getTargetFiles()) {
  const original = fs.readFileSync(file, 'utf8');
  let blocksInFile = 0;

  const updated = original.replace(PICTURE_REGEX, (block) => {
    const next = updatePictureBlock(block);
    if (next !== block) blocksInFile++;
    return next;
  });

  const rel = path.relative(ROOT, file);

  if (blocksInFile === 0) {
    console.log(`- skipped (no match): ${rel}`);
    continue;
  }

  if (!DRY_RUN) fs.writeFileSync(file, updated, 'utf8');

  changedFiles++;
  changedBlocks += blocksInFile;
  console.log(`${DRY_RUN ? '[dry run] would update' : '✓ updated'}: ${rel}`);
}

console.log(
  `\n${DRY_RUN ? 'Would update' : 'Updated'} ${changedBlocks} picture block(s) across ${changedFiles} file(s).`
);

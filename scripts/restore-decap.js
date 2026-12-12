const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

// Usage: node scripts/restore-decap.js [git-ref]
// git-ref is any commit made BEFORE the removal script ran (default: HEAD).
const ref = process.argv[2] || "HEAD";
const deletedDir = path.join(process.cwd(), "scripts", "deleted");

// [name inside scripts/deleted, original location]
const movedItems = [
	["admin", "src/admin"],
	["blog", "src/content/blog"],
	["blog-page.html", "src/content/pages/blog.html"],
	["post-layout.html", "src/_includes/layouts/post.html"],
	["featured-posts.html", "src/_includes/components/featured-posts.html"],
	["post-schema.html", "src/_includes/components/post-schema.html"],
	["blog.scss", "src/assets/sass/blog.scss"],
	["images-blog", "src/assets/images/blog"],
	["cabinets.jpg", "src/assets/images/cabinets.jpg"],
];

// The same edits the removal script makes. Applying them to the old version of a
// file shows whether anything else has changed in that file since.
const replace = (pattern, replacement) => (text) => text.replace(pattern, replacement);

const edits = {
	".eleventy.js": replace(/\s*eleventyConfig\.addPassthroughCopy\("\.\/src\/admin"\);\s*\/\/.*\n?/, "\n"),
	"package.json": (text) => {
		const pkg = JSON.parse(text);
		let changed = false;
		if (pkg.scripts?.["watch:cms"]) {
			delete pkg.scripts["watch:cms"];
			changed = true;
		}
		if (pkg.scripts?.start?.includes("run-p watch:*")) {
			pkg.scripts.start = "npm run watch:eleventy";
			changed = true;
		}
		for (const key of ["dependencies", "devDependencies"]) {
			if (pkg[key]?.["decap-server"]) {
				delete pkg[key]["decap-server"];
				changed = true;
			}
		}
		return changed ? JSON.stringify(pkg, null, "\t") + "\n" : text;
	},
	"src/robots.html": replace(/Disallow: \/admin\/\n?/, ""),
	"src/_redirects": replace(/.*\/admin.*\n?/g, ""),
	"src/_includes/sections/header.html": replace(
		/\s*<li class="cs-li">\s*<a href="\/blog\/"[^>]*>[\s\S]*?Blog[\s\S]*?<\/a>\s*<\/li>/,
		""
	),
	"src/_includes/sections/footer.html": replace(
		/\s*<li class="cs-nav-li">\s*<a class="cs-nav-link" href="\/blog\/">Blog<\/a>\s*<\/li>/,
		""
	),
};

function git(args) {
	return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function restoreMovedItems() {
	console.log("\n--- Moving files back ---\n");

	for (const [name, target] of movedItems) {
		const src = path.join(deletedDir, name);
		const dest = path.join(process.cwd(), target);

		if (!fs.existsSync(src)) continue;
		if (fs.existsSync(dest)) {
			console.log(`Skipped ${target}: it already exists`);
			continue;
		}
		fs.mkdirSync(path.dirname(dest), { recursive: true });
		fs.renameSync(src, dest);
		console.log(`Restored ${target}`);
	}
}

function restoreEditedFiles() {
	console.log(`\n--- Restoring edited files from ${ref} ---\n`);
	const manual = [];
	const normalise = (text) => text.replace(/\r\n/g, "\n");

	for (const [file, edit] of Object.entries(edits)) {
		try {
			const original = git(["show", `${ref}:./${file}`]);
			const current = fs.readFileSync(path.join(process.cwd(), file), "utf8");

			if (normalise(current) === normalise(original)) {
				console.log(`Already matches ${ref}: ${file}`);
			} else if (normalise(current) === normalise(edit(original))) {
				git(["restore", `--source=${ref}`, "--worktree", "--", file]);
				console.log(`Restored ${file}`);
			} else {
				manual.push(file);
			}
		} catch (error) {
			console.log(`Could not check ${file}: ${error.message.split("\n")[0]}`);
			manual.push(file);
		}
	}
	return manual;
}

restoreMovedItems();
const manual = restoreEditedFiles();

if (manual.length > 0) {
	console.log("\nLeft untouched, please merge by hand:");
	manual.forEach((file) => console.log(`   git diff ${ref} -- ${file}`));
}
console.log("\nNext: run npm install, then your build.\n");
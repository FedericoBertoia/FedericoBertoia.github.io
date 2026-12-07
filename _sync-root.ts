// Post-render step: GitHub Pages serves this site from the repository root,
// so mirror the rendered output in docs/ to the root after every render.
// Also removes theme CSS files that no page uses any more, so old versions don't pile up.
const outDir = Deno.env.get("QUARTO_PROJECT_OUTPUT_DIR") ?? "docs";

// 1. Prune unused hashed Bootstrap CSS files from the output folder
const pages: string[] = [];
for await (const entry of Deno.readDir(outDir)) {
  if (entry.isFile && entry.name.endsWith(".html")) {
    pages.push(await Deno.readTextFile(`${outDir}/${entry.name}`));
  }
}
const cssDir = `${outDir}/site_libs/bootstrap`;
for await (const entry of Deno.readDir(cssDir)) {
  const hashed = /^bootstrap(-dark)?-[0-9a-f]+\.min\.css$/.test(entry.name);
  if (hashed && !pages.some((html) => html.includes(entry.name))) {
    await Deno.remove(`${cssDir}/${entry.name}`);
  }
}

// 2. Replace the root site_libs/ and copy the rendered site to the root

try {
  await Deno.remove("site_libs", { recursive: true });
} catch (_) {
  // nothing to remove
}

async function copyDir(src: string, dest: string) {
  await Deno.mkdir(dest, { recursive: true });
  for await (const entry of Deno.readDir(src)) {
    const from = `${src}/${entry.name}`;
    const to = `${dest}/${entry.name}`;
    if (entry.isDirectory) {
      await copyDir(from, to);
    } else {
      await Deno.copyFile(from, to);
    }
  }
}

await copyDir(outDir, ".");
console.log(`Copied ${outDir}/ to the repository root.`);

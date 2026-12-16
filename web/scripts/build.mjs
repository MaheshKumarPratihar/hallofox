import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { extname, join, relative, resolve, sep } from "node:path";
import { build } from "esbuild";
import sharp from "sharp";

const web = resolve(import.meta.dirname, "..");
const out = join(web, "out");
const dist = join(web, "dist");
const read = (path) => readFileSync(path, "utf8");

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith("."))
    .flatMap((entry) => {
      const file = join(dir, entry.name);
      return entry.isDirectory() ? walk(file) : entry.isFile() ? [file] : [];
    });
}

const logo = readFileSync(join(out, "assets/fox.svg"));
for (const [name, size, scale] of [
  ["icon-192", 192, 0.8],
  ["icon-512", 512, 0.8],
  ["icon-maskable", 512, 0.6],
]) {
  const fox = await sharp(logo, { density: 768 })
    .resize(Math.round(size * scale))
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 3, background: "#ccecff" },
  })
    .composite([{ input: fox, gravity: "centre" }])
    .png()
    .toFile(join(out, name + ".png"));
}

// Follow the stylesheet order of the exported page. This preserves the actual
// PostCSS/Tailwind result and avoids a second, subtly different CSS pipeline.
const origin = "https://hallofox.invalid";
function localPath(value, base = origin) {
  const url = new URL(value, base);
  if (url.origin !== origin)
    throw new Error("External asset in portable build: " + value);
  return url.pathname;
}
function inlineAsset(path) {
  const mime = {
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".png": "image/png",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".mp3": "audio/mpeg",
  }[extname(path)];
  if (!mime) throw new Error("Unknown asset in portable build: " + path);
  return (
    "data:" +
    mime +
    ";base64," +
    readFileSync(join(out, path)).toString("base64")
  );
}

const exported = read(join(out, "index.html"));
const links = [...exported.matchAll(/<link\b[^>]*>/gi)].map(
  (match) => match[0],
);
const styles = links
  .filter((link) => /\brel=["']stylesheet["']/.test(link))
  .map((link) => {
    const href = link.match(/\bhref=["']([^"']+)["']/)[1];
    const path = localPath(href);
    return read(join(out, path)).replace(
      /url\(\s*["']?([^)"']+)["']?\s*\)/g,
      (original, url) => {
        if (/^(data:|#)/.test(url)) return original;
        return (
          'url("' + inlineAsset(localPath(url.trim(), origin + path)) + '")'
        );
      },
    );
  });
if (!styles.length)
  throw new Error("Missing stylesheets. Run the Next static export first.");

// The personal file cannot inherit a hosted build's OAuth, sync or push settings.
const define = {
  "process.env": "{}",
  "process.env.NODE_ENV": JSON.stringify("production"),
};
for (const file of walk(join(web, "app")).filter((path) =>
  /\.tsx?$/.test(path),
)) {
  for (const [variable] of read(file).matchAll(
    /process\.env\.NEXT_PUBLIC_\w+/g,
  )) {
    define[variable] = '""';
  }
}
const bundle = await build({
  absWorkingDir: web,
  stdin: {
    loader: "tsx",
    resolveDir: web,
    contents: `
      import {createRoot} from "react-dom/client";
      import App from "./app/page";
      createRoot(document.getElementById("app")).render(<App/>);
    `,
  },
  define,
  jsx: "automatic",
  target: "es2020",
  platform: "browser",
  format: "iife",
  loader: { ".css": "empty" },
  bundle: true,
  minify: true,
  write: false,
  metafile: true,
  legalComments: "inline",
});
const foxUri = inlineAsset("/assets/fox.svg");
// Non-executable data blocks let the player open just the selected track.
const tracks = walk(join(out, "assets/voices"))
  .filter((file) => file.endsWith(".mp3"))
  .map((file) => {
    const path = "/" + relative(out, file).split(sep).join("/");
    return `<script type="audio/mpeg" id="${path}">${inlineAsset(path)}</script>`;
  });
const js = bundle.outputFiles[0].text.replaceAll("/assets/fox.svg", foxUri);

const packages = new Map([["tailwindcss", "node_modules/tailwindcss"]]);
for (const input of Object.keys(bundle.metafile.inputs)) {
  const pkg = input.match(/^(?:.*\/)?node_modules\/((?:@[^/]+\/)?[^/]+)/);
  if (pkg) packages.set(pkg[1], pkg[0]);
}
const notices = [read(join(out, "assets/nunito-license.txt"))];
for (const [name, folder] of [...packages].sort()) {
  const dir = join(web, folder);
  const license = readdirSync(dir).find((file) =>
    /^license(?:\.(?:txt|md))?$/i.test(file),
  );
  if (license) notices.push(name + "\n" + read(join(dir, license)));
}
const credits = notices.join("\n\n");
writeFileSync(join(out, "assets/notices.txt"), credits);
const escapeMarkup = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const escapeClosingTag = (text) =>
  text.replace(/<\/(?=script|style)/gi, "<\\/");
const portable = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src blob: data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f8fafc">
<title>Hallofox · German practice</title>
<link rel="icon" href="${foxUri}">
<style>${escapeClosingTag(styles.join("\n"))}</style>
</head><body>
<div id="app"></div>
<noscript>Enable JavaScript to practise German with Hallofox.</noscript>
<template id="licenses"><pre>${escapeMarkup(credits)}</pre></template>
${tracks.join("\n")}
<script>${escapeClosingTag(js)}</script>
</body></html>`;

// Only ship the public application shell. Error pages and host control files
// can redirect or fail on a static host, which would abort the whole install.
const template = read(join(web, "scripts/sw.js"));
const hash = createHash("sha256").update(template);
const files = [];
for (const file of walk(out).sort()) {
  const path = "/" + relative(out, file).split(sep).join("/");
  if (
    !/^\/(?:index\.html$|_next\/static\/|assets\/|icon-[\w-]+\.png$|manifest\.webmanifest$|push\.js$)/.test(
      path,
    ) ||
    path.endsWith(".map")
  )
    continue;
  files.push(path === "/index.html" ? "/" : path);
  hash.update(path).update("\0").update(readFileSync(file));
}
for (const required of ["/", "/push.js", "/manifest.webmanifest"]) {
  if (!files.includes(required))
    throw new Error("Missing offline file: " + required);
}
const version = hash.digest("hex").slice(0, 20);
writeFileSync(
  join(out, "sw.js"),
  `const version = "${version}";\nconst files = ${JSON.stringify(files)};\n${template}`,
);
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, "Hallofox.html"), portable);
console.log(
  `Offline release ${version} · ${files.length} assets · dist/Hallofox.html (${Math.ceil(Buffer.byteLength(portable) / 1024)} KiB)`,
);

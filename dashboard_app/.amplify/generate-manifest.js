// ESM module (dashboard_app/package.json has "type": "module"). Invoked as
// `node .amplify/generate-manifest.js` after `next build` (output: standalone).
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const outputDir = path.join(__dirname, "..", ".amplify-hosting");
const nextDir = path.join(__dirname, "..", ".next");
const standaloneDir = path.join(nextDir, "standalone");
const staticDir = path.join(nextDir, "static");
const publicDir = path.join(__dirname, "..", "public");

// Clean and create output directories
if (fs.existsSync(outputDir)) {
  fs.rmSync(outputDir, { recursive: true });
}
fs.mkdirSync(path.join(outputDir, "compute", "default"), { recursive: true });
fs.mkdirSync(path.join(outputDir, "static"), { recursive: true });

// Copy standalone output to compute/default
copyDirSync(standaloneDir, path.join(outputDir, "compute", "default"));

// Copy static assets (.next/static -> .amplify-hosting/static/_next/static)
const staticDest = path.join(outputDir, "static", "_next", "static");
fs.mkdirSync(staticDest, { recursive: true });
copyDirSync(staticDir, staticDest);

// Copy public assets to static root
if (fs.existsSync(publicDir)) {
  copyDirSync(publicDir, path.join(outputDir, "static"));
}

// Generate deploy-manifest.json
const deployManifest = {
  version: 1,
  routes: [
    {
      path: "/_next/static/*",
      target: {
        kind: "Static",
        cacheControl: "public, max-age=31536000, immutable",
      },
    },
    {
      path: "/*.*",
      target: {
        kind: "Static",
      },
      fallback: {
        kind: "Compute",
        src: "default",
      },
    },
    {
      path: "/*",
      target: {
        kind: "Compute",
        src: "default",
      },
    },
  ],
  computeResources: [
    {
      name: "default",
      runtime: "nodejs22.x",
      entrypoint: "server.js",
    },
  ],
  framework: {
    name: "next",
    version: getNextVersion(),
  },
};

fs.writeFileSync(
  path.join(outputDir, "deploy-manifest.json"),
  JSON.stringify(deployManifest, null, 2),
);

console.log("Generated .amplify-hosting directory successfully");

function getNextVersion() {
  try {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(__dirname, "..", "node_modules", "next", "package.json"), "utf8"),
    );
    return pkg.version;
  } catch {
    return "unknown";
  }
}

function copyDirSync(src, dest) {
  if (!fs.existsSync(src)) {
    return;
  }
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

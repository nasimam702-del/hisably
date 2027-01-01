const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const src = path.join(root, "dist", "public");
const dest = path.join(root, "electron", "app");

fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(src, dest, { recursive: true });

// The Manus platform config script only exists on the hosted web version.
// Inside the packaged app it is unnecessary (Hisably stores data locally),
// so point the tag at a harmless empty file to avoid a missing-file error.
const configStub = path.join(dest, "api", "platform", "config.js");
fs.mkdirSync(path.dirname(configStub), { recursive: true });
fs.writeFileSync(configStub, "// Hisably packaged app: no platform config needed.\n");

console.log("Electron app files prepared at", dest);

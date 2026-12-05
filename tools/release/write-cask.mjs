// Update the cask after the universal Mac zip is attached to a published GitHub release.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [version, sha256] = process.argv.slice(2);
if (!/^\d+\.\d+\.\d+$/.test(version || '') || !/^[0-9a-f]{64}$/.test(sha256 || '')) {
  console.error('usage: node tools/release/write-cask.mjs <version> <sha256>');
  process.exit(2);
}

const token = 'riddickburke-toaster-tweaks';
const cask = `cask "${token}" do
  version "${version}"
  sha256 "${sha256}"

  url "https://github.com/riddickburke/toaster-tweaks/releases/download/v#{version}/Toaster-#{version}-mac-universal.zip"
  name "Toaster Tweaks"
  desc "Live audio visualizer and Strudel music sketcher"
  homepage "https://github.com/riddickburke/toaster-tweaks"

  auto_updates true
  app "Toaster.app", target: "Toaster Tweaks.app"

  caveats "On first launch, macOS may ask you to confirm this community build."
end
`;
const file = path.join(root, 'Casks', `${token}.rb`);
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, cask);
console.log(`Updated ${path.relative(root, file)} for ${version}`);

# Publishing Toaster Tweaks

This checkout is prepared for the public repository `riddickburke/toaster-tweaks`. The updater, issue links, README, package metadata and Homebrew cask all point there. If you choose another GitHub repository name, update those references before publishing.

## First GitHub release

1. Create the public repository `riddickburke/toaster-tweaks` and push this branch to its `main` branch.
2. In the repository's **Settings → Actions → General**, enable Actions and allow the release workflows to write release assets and the Homebrew cask (`contents: write`).
3. Create a GitHub Release with tag `v0.5.14` from `main` and publish it.
4. Wait for **Mac build**, **Windows build**, and the Mac workflow's `homebrew` job to finish. The release gets Mac and Windows archives; the cask file is then committed to `main` with the Mac archive's SHA-256.

Subsequent releases should use a new matching version in `package.json` and a tag in the form `vX.Y.Z`. The Mac workflow refuses a tag that does not match the app version.

## Installing

People can download the Mac universal zip or Windows zip from the GitHub Releases page. Mac users can also tap this repository and install its cask:

```sh
brew tap riddickburke/toaster-tweaks https://github.com/riddickburke/toaster-tweaks.git
brew install --cask riddickburke/toaster-tweaks/riddickburke-toaster-tweaks
```

The cask is added automatically after the first release. It pins the versioned Mac archive and its verified SHA-256. The installed app updates itself from this repository's latest GitHub release.

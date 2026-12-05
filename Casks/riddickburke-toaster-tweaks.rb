cask "riddickburke-toaster-tweaks" do
  version "0.5.15"
  sha256 "377f8db9e9572f34b9e48eed6750ac09c9b5dc6e792691b3aa893fb93cb38544"

  url "https://github.com/riddickburke/toaster-tweaks/releases/download/v#{version}/Toaster-#{version}-mac-universal.zip"
  name "Toaster Tweaks"
  desc "Live audio visualizer and Strudel music sketcher"
  homepage "https://github.com/riddickburke/toaster-tweaks"

  auto_updates true
  app "Toaster.app", target: "Toaster Tweaks.app"

  caveats "On first launch, macOS may ask you to confirm this community build."
end

cask "riddickburke-toaster-tweaks" do
  version "0.5.14"
  sha256 "227fcd075d587f3d9054a5f6f6b6fbf7608357f94617c7636d977240c6ed8f7f"

  url "https://github.com/riddickburke/toaster-tweaks/releases/download/v#{version}/Toaster-#{version}-mac-universal.zip"
  name "Toaster Tweaks"
  desc "Live audio visualizer and Strudel music sketcher"
  homepage "https://github.com/riddickburke/toaster-tweaks"

  auto_updates true
  app "Toaster.app", target: "Toaster Tweaks.app"

  caveats "On first launch, macOS may ask you to confirm this community build."
end

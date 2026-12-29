const base = "https://horizon-rust.github.io/linux-packages";
const key = `curl -fsSL ${base}/horizon.asc -o horizon.asc &&
echo 'fc6f00de00faa205d7b51966baab95fd3317faad4685798610e3ae78141f50cd  horizon.asc' | sha256sum -c - &&`;

const repository = "https://github.com/horizon-rust/linux-packages.git";
const packages = [
  {
    label: "Debian and Ubuntu (APT)",
    commands: `${key}
sudo install -Dm644 horizon.asc /etc/apt/keyrings/horizon.asc &&
echo 'deb [arch=amd64 signed-by=/etc/apt/keyrings/horizon.asc] ${base}/apt/ ./' | sudo tee /etc/apt/sources.list.d/horizon.list &&
sudo apt update &&
sudo apt install horizon-launcher`,
  },
  {
    label: "Fedora (DNF)",
    commands: `${key}
sudo install -Dm644 horizon.asc /etc/pki/rpm-gpg/horizon.asc &&
echo '[horizon]
name=Horizon
baseurl=${base}/rpm/
enabled=1
gpgcheck=1
repo_gpgcheck=1
gpgkey=file:///etc/pki/rpm-gpg/horizon.asc' | sudo tee /etc/yum.repos.d/horizon.repo &&
sudo dnf install horizon-launcher`,
  },
  { label: "Arch Linux (AUR)", commands: "yay -S horizon-launcher-bin" },
  { label: "AM (AppImage)", commands: "am -i horizon-launcher" },
  { label: "AppMan (AppImage)", commands: "appman -i horizon-launcher" },
  {
    label: "Homebrew on Linux",
    commands: `brew tap horizon-rust/linux-packages ${repository}
brew install horizon-rust/linux-packages/horizon-launcher`,
  },
  {
    label: "Nix (project package)",
    commands: `git clone ${repository}
cd linux-packages
nix-build default.nix
./result/bin/horizon-launcher
# To update, run git pull --ff-only and repeat the build.`,
  },
  {
    label: "Flatpak (Horizon repository)",
    commands: `flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak remote-add --user --if-not-exists horizon ${base}/horizon.flatpakrepo
flatpak install --user horizon dev.playhorizon.Horizon
flatpak run dev.playhorizon.Horizon`,
  },
  {
    label: "Pacstall (Horizon repository)",
    commands: `pacstall -A https://github.com/horizon-rust/linux-packages/tree/main
pacstall -I horizon-launcher-bin`,
  },
  {
    label: "Gentoo (testing overlay)",
    commands: `sudo eselect repository add horizon-linux git ${repository}
sudo emaint sync -r horizon-linux
sudo emerge --ask games-action/horizon-launcher-bin::horizon-linux`,
  },
];

export function LinuxPackages() {
  return (
    <section id="linux" aria-labelledby="linux-title" className="mt-12 scroll-mt-24">
      <h2 id="linux-title" className="font-display text-[1.6rem] leading-tight font-semibold tracking-[-0.02em] text-white">
        Linux packages
      </h2>
      <p className="mt-3">
        On x86-64 Linux, you can install and update Horizon with your package manager.
        The APT and DNF commands use curl to download Horizon&apos;s signing key and check its
        checksum before adding the repository. The Arch command uses the yay AUR helper. The Gentoo package requires ~amd64.
      </p>
      <div className="mt-4 divide-y divide-white/10 border-y border-white/10">
        {packages.map(({ label, commands }) => (
          <details key={label} className="min-w-0 py-3">
            <summary className="cursor-pointer font-medium text-white hover:text-accent">{label}</summary>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-black/30 p-4 text-sm text-white/90" tabIndex={0}>
              <code>{commands}</code>
            </pre>
          </details>
        ))}
      </div>
    </section>
  );
}

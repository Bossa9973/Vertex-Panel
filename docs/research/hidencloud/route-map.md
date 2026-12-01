# HidenCloud Clone — Source-to-Local Route & Asset Map

## Route Map
| Source URL | Local Route | Owning Files | Outbound Handling |
| :--- | :--- | :--- | :--- |
| `https://www.hidencloud.com/` | `/hidencloud` | `vertex-website/app/hidencloud/layout.tsx`, `vertex-website/app/hidencloud/page.tsx`, `vertex-website/components/sites/hidencloud/HidenCloudLanding.tsx`, `vertex-website/components/sites/hidencloud/hidencloud.css` | Logo & active Game Server tab point to `/hidencloud`; all out-of-scope subpages (`/service/*`, `/partners`, `/about`, `/news`, `/contact`, `/legal/*`, language routes `/es`, `/fr`, `/ca`, `/de`) and external hubs (`dash.hidencloud.com`, `docs.hidencloud.com`, `status.hidencloud.com`) point to `https://www.hidencloud.com/...` or their exact live URLs. `/service/free-server` is never fetched/bypassed. |

## Local Assets (`public/sites/hidencloud/`)
| Source URL | Local Path | Size |
| :--- | :--- | :--- |
| `https://www.hidencloud.com/assets/brands/ovh.png` | `/sites/hidencloud/brands/ovh.png` | 1.9 KB |
| `https://www.hidencloud.com/assets/games/terraria.png` | `/sites/hidencloud/games/terraria.png` | 10.5 KB |
| `https://www.hidencloud.com/assets/images/swap.svg` | `/sites/hidencloud/images/swap.svg` | 1.3 KB |
| `https://www.hidencloud.com/assets/brands/cloud.png` | `/sites/hidencloud/brands/cloud.png` | 3.0 KB |
| `https://www.hidencloud.com/assets/flags/es.svg` | `/sites/hidencloud/flags/es.svg` | 2.4 KB |
| `https://www.hidencloud.com/assets/images/database.svg` | `/sites/hidencloud/images/database.svg` | 1.4 KB |
| `https://www.hidencloud.com/assets/games/palworld.png` | `/sites/hidencloud/games/palworld.png` | 4.5 KB |
| `https://www.hidencloud.com/assets/games/minecraft.png` | `/sites/hidencloud/games/minecraft.png` | 8.8 KB |
| `https://www.hidencloud.com/assets/games/7daystodie.png` | `/sites/hidencloud/games/7daystodie.png` | 9.6 KB |
| `https://www.hidencloud.com/assets/flags/de.svg` | `/sites/hidencloud/flags/de.svg` | 0.3 KB |
| `https://www.hidencloud.com/assets/games/v-rising.png` | `/sites/hidencloud/games/v-rising.png` | 3.8 KB |
| `https://www.hidencloud.com/assets/banners/game-server.png` | `/sites/hidencloud/banners/game-server.png` | 238.9 KB |
| `https://www.hidencloud.com/assets/games/fivem.png` | `/sites/hidencloud/games/fivem.png` | 2.1 KB |
| `https://www.hidencloud.com/assets/games/cs2.png` | `/sites/hidencloud/games/cs2.png` | 4.1 KB |
| `https://www.hidencloud.com/assets/games/enshrouded.png` | `/sites/hidencloud/games/enshrouded.png` | 9.6 KB |
| `https://www.hidencloud.com/assets/games/theforest.png` | `/sites/hidencloud/games/theforest.png` | 9.7 KB |
| `https://www.hidencloud.com/assets/brands/aws.png` | `/sites/hidencloud/brands/aws.png` | 1.2 KB |
| `https://www.hidencloud.com/assets/games/dayz.png` | `/sites/hidencloud/games/dayz.png` | 5.1 KB |
| `https://www.hidencloud.com/assets/games/ark-asa.png` | `/sites/hidencloud/games/ark-asa.png` | 22.2 KB |
| `https://www.hidencloud.com/assets/brands/hetzner.png` | `/sites/hidencloud/brands/hetzner.png` | 2.0 KB |
| `https://www.hidencloud.com/assets/games/valheim.png` | `/sites/hidencloud/games/valheim.png` | 22.5 KB |
| `https://www.hidencloud.com/assets/brands/azure.png` | `/sites/hidencloud/brands/azure.png` | 2.9 KB |
| `https://www.hidencloud.com/assets/games/arma-reforger.png` | `/sites/hidencloud/games/arma-reforger.png` | 4.7 KB |
| `https://www.hidencloud.com/assets/brands/tebex.png` | `/sites/hidencloud/brands/tebex.png` | 6.3 KB |
| `https://www.hidencloud.com/assets/games/core-keeper.png` | `/sites/hidencloud/games/core-keeper.png` | 11.6 KB |
| `https://www.hidencloud.com/assets/games/sons-of-the-forest.png` | `/sites/hidencloud/games/sons-of-the-forest.png` | 9.3 KB |
| `https://www.hidencloud.com/assets/games/ark.png` | `/sites/hidencloud/games/ark.png` | 10.1 KB |
| `https://www.hidencloud.com/assets/games/rust.png` | `/sites/hidencloud/games/rust.png` | 2.8 KB |
| `https://www.hidencloud.com/assets/games/squad.png` | `/sites/hidencloud/games/squad.png` | 6.3 KB |
| `https://www.hidencloud.com/assets/games/conan-exiles.png` | `/sites/hidencloud/games/conan-exiles.png` | 313.8 KB |
| `https://www.hidencloud.com/assets/games/garrysmod.png` | `/sites/hidencloud/games/garrysmod.png` | 1.8 KB |
| `https://www.hidencloud.com/assets/games/bannerlord.png` | `/sites/hidencloud/games/bannerlord.png` | 17.7 KB |
| `https://www.hidencloud.com/assets/games/tf2.png` | `/sites/hidencloud/games/tf2.png` | 6.1 KB |
| `https://www.hidencloud.com/assets/games/beam-mp.png` | `/sites/hidencloud/games/beam-mp.png` | 3.0 KB |
| `https://www.hidencloud.com/assets/games/dont-starve-together.png` | `/sites/hidencloud/games/dont-starve-together.png` | 6.0 KB |
| `https://www.hidencloud.com/assets/games/soulmask.png` | `/sites/hidencloud/games/soulmask.png` | 9.1 KB |
| `https://www.hidencloud.com/assets/games/foundry.png` | `/sites/hidencloud/games/foundry.png` | 4.3 KB |
| `https://www.hidencloud.com/assets/games/mordhau.png` | `/sites/hidencloud/games/mordhau.png` | 12.2 KB |
| `https://www.hidencloud.com/assets/games/path-of-titans.png` | `/sites/hidencloud/games/path-of-titans.png` | 20.0 KB |
| `https://www.hidencloud.com/assets/images/star.svg` | `/sites/hidencloud/images/star.svg` | 2.6 KB |
| `https://www.hidencloud.com/assets/images/cpu.svg` | `/sites/hidencloud/images/cpu.svg` | 3.1 KB |
| `https://www.hidencloud.com/assets/flags/fr.svg` | `/sites/hidencloud/flags/fr.svg` | 0.3 KB |
| `https://www.hidencloud.com/assets/images/ram.svg` | `/sites/hidencloud/images/ram.svg` | 0.7 KB |
| `https://www.hidencloud.com/assets/images/fire.svg` | `/sites/hidencloud/images/fire.svg` | 0.8 KB |
| `https://www.hidencloud.com/assets/images/backup.svg` | `/sites/hidencloud/images/backup.svg` | 1.0 KB |
| `https://www.hidencloud.com/assets/flags/us.svg` | `/sites/hidencloud/flags/us.svg` | 0.7 KB |
| `https://www.hidencloud.com/assets/images/ports.svg` | `/sites/hidencloud/images/ports.svg` | 2.7 KB |
| `https://www.hidencloud.com/assets/images/logo.webp` | `/sites/hidencloud/images/logo.webp` | 99.7 KB |
| `https://www.hidencloud.com/assets/games/multi-theft-auto.png` | `/sites/hidencloud/games/multi-theft-auto.png` | 4.3 KB |
| `https://www.hidencloud.com/assets/games/assetto-corsa.png` | `/sites/hidencloud/games/assetto-corsa.png` | 31.4 KB |
| `https://www.hidencloud.com/assets/images/performance.svg` | `/sites/hidencloud/images/performance.svg` | 1.2 KB |
| `https://www.hidencloud.com/assets/images/lightning.svg` | `/sites/hidencloud/images/lightning.svg` | 0.6 KB |
| `https://www.hidencloud.com/assets/flags/es-ct.svg` | `/sites/hidencloud/flags/es-ct.svg` | 0.4 KB |
| `https://www.hidencloud.com/assets/images/storage.svg` | `/sites/hidencloud/images/storage.svg` | 0.9 KB |
| `https://www.hidencloud.com/assets/games/amongus.png` | `/sites/hidencloud/games/amongus.png` | 6.0 KB |
| `https://www.hidencloud.com/assets/games/scpsl.png` | `/sites/hidencloud/games/scpsl.png` | 3.3 KB |
| `https://www.hidencloud.com/assets/games/factorio.png` | `/sites/hidencloud/games/factorio.png` | 9.1 KB |
| `https://www.hidencloud.com/assets/games/space-engineers.png` | `/sites/hidencloud/games/space-engineers.png` | 3.8 KB |
| `https://www.hidencloud.com/assets/games/satisfactory.png` | `/sites/hidencloud/games/satisfactory.png` | 11.4 KB |
| `https://www.hidencloud.com/assets/games/vintage-story.png` | `/sites/hidencloud/games/vintage-story.png` | 4.1 KB |
| `https://www.hidencloud.com/assets/games/sourcengine.png` | `/sites/hidencloud/games/sourcengine.png` | 3.4 KB |
| `https://www.hidencloud.com/assets/games/csgo.png` | `/sites/hidencloud/games/csgo.png` | 2.0 KB |
| `https://www.hidencloud.com/assets/games/unturned.png` | `/sites/hidencloud/games/unturned.png` | 1.1 KB |
| `https://www.hidencloud.com/assets/games/hytale.png` | `/sites/hidencloud/games/hytale.png` | 32.2 KB |
| `https://www.hidencloud.com/assets/games/insurgency.webp` | `/sites/hidencloud/games/insurgency.webp` | 215.1 KB |
| `https://www.hidencloud.com/assets/images/panel.png` | `/sites/hidencloud/images/panel.png` | 321.2 KB |
| `https://www.hidencloud.com/assets/socials/x.jpg` | `/sites/hidencloud/socials/x.jpg` | 32.4 KB |
| `https://www.hidencloud.com/assets/theme/hidencloud.css?v=1` | `/sites/hidencloud/theme/hidencloud.css` | 3.5 KB |
| `https://www.hidencloud.com/assets/socials/tiktok.png` | `/sites/hidencloud/socials/tiktok.png` | 18.9 KB |
| `https://www.hidencloud.com/assets/socials/youtube.png` | `/sites/hidencloud/socials/youtube.png` | 8.3 KB |
| `https://www.hidencloud.com/assets/images/favicon.ico` | `/sites/hidencloud/images/favicon.ico` | 14.7 KB |
| `https://www.hidencloud.com/assets/socials/instagram.png` | `/sites/hidencloud/socials/instagram.png` | 1195.2 KB |
| `https://www.hidencloud.com/assets/css/style.css` | `/sites/hidencloud/css/style.css` | 12.4 KB |
| `https://www.hidencloud.com/assets/js/script.js` | `/sites/hidencloud/js/script.js` | 8.3 KB |
| `https://www.hidencloud.com/assets/videos/trailer.mp4` | `/sites/hidencloud/videos/trailer.mp4` | 55696.3 KB |
| `https://www.hidencloud.com/assets/videos/trailer.mp4` | `/sites/hidencloud/videos/trailer.mp4` | Compressed MP4 (H.264 720p) |

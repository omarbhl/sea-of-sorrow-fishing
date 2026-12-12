<div align="center">

<img src="images/ui/hornet-icon.png" alt="Hornet from Hollow Knight" width="96" height="96">

# Sea of Sorrow Fishing Checklist

**All 60 Reelbugs. Every spot, every lure, one journal.**

A free fan-made fishing checklist for the Sea of Sorrow expansion in
Hollow Knight: Silksong. Tick fish as you catch them, open a spot guide for
each one, and import your progress straight from your save file.

[**Open the checklist**](https://omarbhl.github.io/sea-of-sorrow-fishing/)

![GitHub Pages](https://img.shields.io/badge/hosted%20on-GitHub%20Pages-081114?style=flat-square&logo=github)
![HTML CSS JS](https://img.shields.io/badge/HTML%20%2F%20CSS%20%2F%20JS-no%20build%20step-c9a86a?style=flat-square)
![Fan-made](https://img.shields.io/badge/fan--made-not%20affiliated-a93226?style=flat-square)

<img src="og-image.png" alt="Sea of Sorrow Fishing Checklist preview" width="720">

</div>

## Features

- **All 60 Reelbugs** with picture, journal number, fishing spot, and lure
- **Map guide per fish**: tap a picture to see the in-game map with the circled spot, no watermarks
- **Save file import**: drop in `user1.dat` and your caught fish tick themselves.
  Decryption happens in your browser only, nothing is uploaded, your save is never modified
- **Progress that sticks**: ticks, filters, and guide steps save in your browser (localStorage)
- **Milestone tracker**: rewards at 12, 22, 36, and 60 species, with a silk thread progress bar
- **Filters and search**: missing, caught, by lure, sea or base game, search by fish, place, or number
- **Group by spot** so you can clear one pool at a time, or journal order if you prefer
- **Built-in guide**: Linecaster unlock steps, how to fish, best order, stuck-fish tips, Plasmidia boss
- **Phone friendly**: compact layout next to the game, big tap targets, keyboard accessible
- **Zero dependencies**: plain HTML, CSS, and JavaScript. No build step, no npm install

## How to use

1. Open the [checklist](https://omarbhl.github.io/sea-of-sorrow-fishing/).
2. Tap a fish card to tick it caught. Tap its picture for the spot guide.
3. Or press **Read my save** and drop in your save file to import everything at once.

<details>
<summary><strong>Where is my save file?</strong></summary>

Quit the game first, then look here:

| Platform | Save folder |
| --- | --- |
| Windows | `%USERPROFILE%\AppData\LocalLow\Team Cherry\Hollow Knight Silksong\` then the numbered profile folder |
| macOS | `~/Library/Application Support/unity.Team-Cherry.Silksong/` |
| Linux / Steam Deck | `~/.config/unity3d/Team Cherry/Hollow Knight Silksong/` |

`user1.dat` is slot 1, `user2.dat` is slot 2, and so on. Restore point files
and decrypted JSON exports work too.

The import preview splits fish into deposited with Scratch and still in your
bag, and lets you correct any uncertain name mapping before applying.

</details>

## Milestones

Deliver new species to Saltservant Scratch at Saltbreak Manor:

| Species | Reward |
| ---: | --- |
| 12 | Reeler's Rite done: Memory Locket and Rosaries |
| 22 | Lava Lure |
| 36 | Bedchamber Key, Lifeblood Lure inside |
| 60 | Reeler's Memento and the Angler achievement |

> Tip: clear standard-lure sea and base-game waters first. That pool alone
> passes both 22 and 36. Mop up Lava and Lifeblood species last.

## Run locally

Open `index.html`. That is it.

## Publish on GitHub Pages

1. Push this folder to the `main` branch of a public repo named `sea-of-sorrow-fishing`.
2. In the repo, go to **Settings, Pages** and set **Source** to **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) deploys on every push.
4. Your site goes live at `https://omarbhl.github.io/sea-of-sorrow-fishing/`.

## Project layout

Plain files, readable top to bottom. No bundler, no framework.

```text
index.html          Page shell, SEO meta, crawlable list of all 60 fish
css/
  style.css         Whole visual system, sectioned with comments
js/
  data.js           60 fish, spots, lures, milestones, guide text, codenames
  app.js            Everything else, in labelled sections
images/
  fish/             Per fish: <id>-icon.webp and <id>-shot.webp (120 files)
  maps/             Per fish location map: <id>.webp (60 files)
  ui/               Hornet art, lure icons, Memory Locket
og-image.png        Social preview image
robots.txt          Crawler rules with sitemap pointer
sitemap.xml         Sitemap for search engines
```

Pictures are named after the fish id, so `images/maps/squibble.webp` is
Squibble's map and `images/fish/squibble-icon.webp` is its icon. To swap a
map for your own screenshot, replace that one file. No code change needed.

## Credits and disclaimer

Fan-made checklist, **not affiliated with Team Cherry**. Hollow Knight,
Silksong, Hornet, and all game art belong to Team Cherry. Fish and location data and icons via [Game Checklists](https://game-checklists.com/silksong/all-fish.html).
Launch-week guides disagree on three lures; those fish are flagged in the app.

## License

Code in this repo is free to reuse for your own fan tools. Game art remains the property of Team Cherry,
so do not reuse those commercially.

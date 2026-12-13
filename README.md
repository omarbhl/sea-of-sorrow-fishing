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

<img src="og-image-65df97c3e00e.png" alt="Sea of Sorrow Fishing Checklist preview" width="720">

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
- **Built-in guide**: Linecaster unlock steps, how to fish, best order, stuck-fish tips, and a secret encounter behind a spoiler warning
- **Phone friendly**: compact layout next to the game, big tap targets, keyboard accessible
- **Zero dependencies**: plain HTML, CSS, and JavaScript. No build step, no npm install

## How to use

1. Open the [checklist](https://omarbhl.github.io/sea-of-sorrow-fishing/).
2. Use a fish's **Catch** button to mark it caught. Tap its picture for the spot guide.
3. Or press **Read from save** and drop in your save file to import everything at once.
4. Combine **Missing**, a lure, and a region to plan your next fishing spot.

The import preview shows how many catches will be added or removed. Uncertain
fish names appear for review; **Review all mappings** opens the full list.
After applying an import, **Undo import** restores your previous catches and
name corrections. Undo stays available in the current tab until you dismiss
the message, edit a catch, apply another import, or receive changes from another tab.

To start fresh, open **Read from save** and choose **Reset local data** at the
bottom. After confirmation, it removes this checklist's browser record,
including catches, guide checks, filters, name corrections and import history.
It leaves your game saves and other sites' data untouched. Reset cannot be undone.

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

> Tip: catch all Standard-lure fish first, then Lava, then Lifeblood.
> Work region by region within each lure type to reduce backtracking.
> Use **Group by spot** and **Missing** to finish nearby fishing spots before moving on.

Standard Lures cannot be used in lava. Shardfin is confirmed in the Far Fields
Fourth Chorus arena lava with the Lava Lure; Smelg uses the Lava Lure in the
Cauldron, Underworks. Scutter is confirmed in Shellwood with Standard.
Grand Sea Gel uses Standard, confirmed by Zemira's comment, with its location
unchanged. Online cross-checking now supports Skurklin in the Fourth Chorus
arena lava with the Lava Lure. Chask also has a Standard-lure route in Moss
Grotto water; its Lava-lure route remains valid in lava.

See the [location evidence review](docs/fishing-evidence.md) for the accepted
alternate locations and sources. Whitewing's exact Sprintmaster Swift cave
location remains unconfirmed; Pale Lake is the recommended route.

## Run locally

Open `index.html`. That is it.

Progress is stored per browser and site address. Use the same address each time;
opening the file directly and visiting the hosted site use separate storage.
If saving is blocked or storage is full, the checklist shows a warning and a
**Retry saving** button. Keep the tab open until the retry succeeds.

Run the persistence and save-reader regression checks with Node.js:

```sh
node --test tests/storage.test.cjs
```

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
og-image.png        Source social preview image
og-image-*.png      Versioned image used by social previews
robots.txt          Crawler rules with sitemap pointer
sitemap.xml         Sitemap for search engines
```

Pictures are named after the fish id, so `images/maps/squibble.webp` is
Squibble's map and `images/fish/squibble-icon.webp` is its icon. To swap a
map for your own screenshot, replace that one file. No code change needed.

## Credits and disclaimer

Fan-made checklist, **not affiliated with Team Cherry**. Hollow Knight,
Silksong, Hornet, and all game art belong to Team Cherry. Fish and location data and icons via [Game Checklists](https://game-checklists.com/silksong/all-fish.html).
Unconfirmed alternate locations are flagged separately from supported routes.
The current reviewed example is Whitewing's exact Sprintmaster Swift cave pool.

## License

Code in this repo is free to reuse for your own fan tools. Game art remains the property of Team Cherry,
so do not reuse those commercially.

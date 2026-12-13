// data.js: everything the checklist knows, no logic.
// Fish, spots, lures, milestones, guide text and the save-file codename map.
// Image paths are derived from the fish id, see fishIcon/fishShot/fishMap below.

const LURE_LABEL = { standard: "Linecaster Lure", lava: "Lava Lure", lifeblood: "Lifeblood Lure" };
const LURE_BADGE = { standard: "Standard lure", lava: "Lava lure", lifeblood: "Lifeblood lure" };
const LURE_ICON = {
  standard: "images/ui/linecaster-lure-icon.webp",
  lava: "images/ui/lava-lure-icon.webp",
  lifeblood: "images/ui/lifeblood-lure-icon.webp",
};

// Rewards Saltservant Scratch hands over at Saltbreak Manor.
const MILESTONES = [
  { count: 12, reward: "Reeler's Rite done: Memory Locket and Rosaries", short: "Memory Locket" },
  { count: 22, reward: "Lava Lure", short: "Lava Lure" },
  { count: 36, reward: "Bedchamber Key, Lifeblood Lure inside", short: "Bedchamber Key" },
  { count: 60, reward: "Reeler's Memento and Angler achievement", short: "Reeler's Memento" },
];

// All 60 Reelbugs in journal order. Lure options overlap for Chask:
// 47 Standard, 9 Lava, 5 Lifeblood; still 60 distinct species.
// Evidence for the reviewed locations is recorded in docs/fishing-evidence.md.
const FISH = [
  { id: "spindlefin", num: 1, name: "Spindlefin", spot: "The Pillars and Twin Isles",
    location: "The Pillars, or Twin Isles shore / submarine spot", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "slig", num: 2, name: "Slig", spot: "Pharloom Bay",
    location: "Pharloom Bay, water next to the submarine. Also Drowned Depths submarine spot", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "squibble", num: 3, name: "Squibble", spot: "Saltbreak Manor gazebo",
    location: "Saltbreak Manor right-end gazebo. Also Scourer's Fort shore, Pharloom Bay or Twin Isles submarine", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "flinnlin", num: 4, name: "Flinnlin", spot: "Saltbreak Manor gazebo",
    location: "Saltbreak Manor gazebo. Also open sea from the boat / Reeler's Raft", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "sea-criggle", num: 5, name: "Sea Criggle", spot: "Pharloom Bay and Clambite Cove",
    location: "Pharloom Bay waterfront, or Clambite Cove submarine spot", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "salt-urchin", num: 6, name: "Salt Urchin", spot: "Clambite Cove and Salty Shell",
    location: "Clambite Cove, water outside the Salty Shell / Salty Shell submarine spot", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "cuegong", num: 7, name: "Cuegong", spot: "Saltbreak Manor gazebo",
    location: "Saltbreak Manor gazebo, or The Pillars", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "shell-hermit", num: 8, name: "Shell Hermit", spot: "Sharpshoal Reef centre",
    location: "Sharpshoal Reef only, middle section / submarine spot", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "pod-hermit", num: 9, name: "Pod Hermit", spot: "Sharpshoal Reef centre",
    location: "Sharpshoal Reef only, centre", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "cone-hermit", num: 10, name: "Cone Hermit", spot: "Sharpshoal Reef centre",
    location: "Sharpshoal Reef only, centre", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "red-grendis", num: 11, name: "Red Grendis", spot: "Clambite Cove and The Pillars",
    location: "Clambite Cove, The Pillars, or Hatchery Rock submarine spot", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "plasmified-squibble", num: 12, name: "Plasmified Squibble", spot: "Gamorga",
    location: "Gamorga, any water / submarine spot", lures: ["lifeblood"], area: "sea", unconfirmed: null },
  { id: "watertokk", num: 13, name: "Watertokk", spot: "Gamorga",
    location: "Gamorga, any water / submarine spot", lures: ["lifeblood"], area: "sea", unconfirmed: null },
  { id: "plasmella", num: 14, name: "Plasmella", spot: "Gamorga",
    location: "Gamorga, any water / submarine spot", lures: ["lifeblood"], area: "sea", unconfirmed: null },
  { id: "sorsha", num: 15, name: "Sorsha", spot: "Drowned Depths upper pools",
    location: "Drowned Depths upper pools / submarine spot", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "lydra", num: 16, name: "Lydra", spot: "Drowned Depths upper pools",
    location: "Drowned Depths upper pools / submarine spot", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "laoma", num: 17, name: "Laoma", spot: "Drowned Depths upper pools",
    location: "Drowned Depths, calm water at the top / upper pools", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "sea-gel", num: 18, name: "Sea Gel", spot: "Drowned Depths upper pools",
    location: "Drowned Depths, calm water at the top / upper pools", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "plasmified-gel", num: 19, name: "Plasmified Gel", spot: "Drowned Depths upper pools",
    location: "Drowned Depths, calm water at the top / any water", lures: ["lifeblood"], area: "sea", unconfirmed: null },
  { id: "plasmamor", num: 20, name: "Plasmamor", spot: "Drowned Depths upper pools",
    location: "Drowned Depths, centre calm water / any water", lures: ["lifeblood"], area: "sea", unconfirmed: null },
  { id: "grand-sea-gel", num: 21, name: "Grand Sea Gel", spot: "Drowned Depths deepest pool",
    // Standard lure confirmed by Zemira's comment; location unchanged.
    location: "Drowned Depths, deepest / underground pool", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "ladys-veil", num: 22, name: "Lady's Veil", spot: "Drowned Depths deepest pool",
    location: "Drowned Depths, deepest / underground pool", lures: ["standard"], area: "sea", unconfirmed: null },
  { id: "mosspuggle", num: 23, name: "Mosspuggle", spot: "Moss Grotto bottom",
    location: "Moss Grotto, bottom-left pool; also Wormways waters", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "pendralin", num: 24, name: "Pendralin", spot: "Moss Grotto bottom",
    location: "Moss Grotto, bottom-left pool; also Weavenest Atla waters", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "chask", num: 25, name: "Chask", spot: "The Marrow lava",
    location: "The Marrow lava (Lava Lure); Moss Grotto water (Standard Lure)", lures: ["standard", "lava"], area: "base", unconfirmed: null },
  { id: "marrowmunda", num: 26, name: "Marrowmunda", spot: "The Marrow lava",
    location: "The Marrow bottom lava pools, or Deep Docks lava", lures: ["lava"], area: "base", unconfirmed: null },
  { id: "borne", num: 27, name: "Borne", spot: "The Marrow lava",
    location: "The Marrow bottom lava, or Deep Docks lava", lures: ["lava"], area: "base", unconfirmed: null },
  { id: "chuttle", num: 28, name: "Chuttle", spot: "The Marrow lava",
    location: "The Marrow lava, or Deep Docks lava", lures: ["lava"], area: "base", unconfirmed: null },
  { id: "gem-chuttle", num: 29, name: "Gem Chuttle", spot: "Deep Docks lava",
    location: "Deep Docks, beyond the simple gate / below Forge Daughter", lures: ["lava"], area: "base", unconfirmed: null },
  { id: "lavaslig", num: 30, name: "Lavaslig", spot: "Deep Docks lava",
    location: "Deep Docks lava pools", lures: ["lava"], area: "base", unconfirmed: null },
  { id: "skurklin", num: 31, name: "Skurklin", spot: "Far Fields",
    location: "Far Fields, lava lake in the Fourth Chorus boss arena", lures: ["lava"], area: "base", unconfirmed: null },
  { id: "salornia", num: 32, name: "Salornia", spot: "Far Fields",
    location: "Far Fields, Sprintmaster Swift race arena / cave", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "greyleaf", num: 33, name: "Greyleaf", spot: "Greymoor",
    location: "Greymoor pool near the Bellhart entrance / Bellway", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "raggle", num: 34, name: "Raggle", spot: "Greymoor",
    location: "Greymoor pool near Bellhart / Bellway", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "squarb", num: 35, name: "Squarb", spot: "Greymoor",
    location: "Greymoor Craw Lake / crow lake only, not the Bellway pool", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "ooglig", num: 36, name: "Ooglig", spot: "Wisp Thicket",
    location: "Wisp Thicket, left pool only", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "pondpollo", num: 37, name: "Pondpollo", spot: "Shellwood",
    location: "Lower Shellwood near Bellhart, or any Shellwood water", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "splinterswim", num: 38, name: "Splinterswim", spot: "Shellwood",
    location: "Shellwood, left of the Bell Beast station, or any Shellwood water", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "mandara", num: 39, name: "Mandara", spot: "Shellwood",
    location: "Shellwood, left of the Bell Beast station, or any Shellwood water", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "servitor-lis", num: 40, name: "Servitor Lis", spot: "Weavenest Atla",
    location: "Weavenest Atla, pools by the Weaver shrine / next to the bench", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "gildspindle", num: 41, name: "Gildspindle", spot: "High Halls",
    location: "High Halls, still water / upper tower waters", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "engel", num: 42, name: "Engel", spot: "High Halls",
    location: "High Halls, high-placed / upper tower waters only", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "smelg", num: 43, name: "Smelg", spot: "Underworks Cauldron",
    location: "The Cauldron, Underworks", lures: ["lava"], area: "base", unconfirmed: null },
  { id: "shardfin", num: 44, name: "Shardfin", spot: "Far Fields",
    location: "Far Fields, Fourth Chorus boss arena lava", lures: ["lava"], area: "base", unconfirmed: null },
  { id: "crust-urchin", num: 45, name: "Crust Urchin", spot: "The Slab",
    location: "The Slab, crust section", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "okara-kara", num: 46, name: "Okara-kara", spot: "Mount Fay",
    location: "Mount Fay pools up top, or anywhere in Mount Fay", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "mneminite", num: 47, name: "Mneminite", spot: "Mount Fay",
    location: "Mount Fay pools up top, or anywhere in Mount Fay", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "mnemonodite", num: 48, name: "Mnemonodite", spot: "Mount Fay",
    location: "Mount Fay Brightvein cave / pools up top", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "scutter", num: 49, name: "Scutter", spot: "Shellwood",
    location: "Shellwood", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "mucklip", num: 50, name: "Mucklip", spot: "Bilewater",
    location: "Muckmaggot-infested waters in Bilewater or Sinner's Road", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "squittle", num: 51, name: "Squittle", spot: "Bilewater",
    location: "Bilewater main / lower maggot pools, tall pool room", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "morg", num: 52, name: "Morg", spot: "Bilewater",
    location: "Bilewater tall / lower pools, Putrified Ducts, or Sinner's Road", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "scradlug", num: 53, name: "Scradlug", spot: "Bilewater",
    location: "Bilewater side long pool toward the secret Groal bench, only below the Slibberlug platforms", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "golsac", num: 54, name: "Golsac", spot: "Bilewater",
    location: "Bilewater upper muckwater / outside the Exhaust Organ, or Putrified Ducts", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "spit-squittle", num: 55, name: "Spit Squittle", spot: "Putrified Ducts",
    location: "Putrified Ducts, lower pools / anywhere in the Ducts", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "gorrag", num: 56, name: "Gorrag", spot: "Putrified Ducts",
    location: "Putrified Ducts right part / lower pools only", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "whitewing", num: 57, name: "Whitewing", spot: "Pale Lake",
    location: "Pale Lake, Fleatopia", lures: ["standard"], area: "base", unconfirmed: "Alternate location unconfirmed: Sprintmaster Swift's cave. Sources support a broader Far Fields alternative, but the exact cave pool still needs direct catch evidence. Use Pale Lake for the supported route." },
  { id: "fleur", num: 58, name: "Fleur", spot: "Pale Lake",
    location: "Pale Lake / Fleatopia", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "floonid", num: 59, name: "Floonid", spot: "Pale Lake",
    location: "Pale Lake / Fleatopia", lures: ["standard"], area: "base", unconfirmed: null },
  { id: "greenleaf", num: 60, name: "Greenleaf", spot: "Verdania and Memorium",
    location: "Verdania, or the green section of the Memorium", lures: ["standard"], area: "base", unconfirmed: null },
];
const FISH_BY_ID = new Map(FISH.map((fish) => [fish.id, fish]));

// Pictures live in images/, named after the fish id.
// Swap any map by replacing images/maps/<id>.webp, no code change needed.
const fishIcon = (fish) => `images/fish/${fish.id}-icon.webp`;
const fishShot = (fish) => `images/fish/${fish.id}-shot.webp`;
const fishMap = (fish) => `images/maps/${fish.id}.webp`;

// Guide dialog content, one entry per tab. checkPrefix makes rows tickable.
const GUIDE = {
  unlock: {
    label: "Unlock", numbered: true, checkPrefix: "unlock",
    items: [
      "Buy the Simple Key from Squill in Pharloom Bay town for 660 Rosaries.",
      "Ride Boatbug to Twin Isles, clear the top, use the telescope to reveal Sharpshoal Reef.",
      "Sharpshoal Reef bell puzzle: ring 2-3-1-1. An extra ring or death restarts it. Telescope reveals Scourer's Fort.",
      "Climb the fort's west side to the bench. Break debris above the crest room, Simple Key door to the watchtower, telescope reveals Saltbreak Manor.",
      "Claim the Seafarer Crest. A wave fight starts, be ready.",
      "Boatbug to Saltbreak Manor. Doors are locked: pogo the hanging bulbs to the ruins bench, drop east, swim west under the manor, break the wall, go up to the centre hall.",
      "Talk to Saltservant Scratch twice for the Linecaster, its lure and net, and the Reeler's Rite wish.",
    ],
  },
  fishing: {
    label: "Fishing",
    items: [
      "Equip the Linecaster in a red tool slot at a bench. Swap lures only at a bench.",
      "Stand by water with space behind Hornet. Each cast costs 1 Silk, top up first.",
      "Ignore small nibbles and splashes, they are fakes.",
      "Wait for the heavy tug, rapid splashes or one large splash. That is the true bite.",
      "Mash the tool button to reel in. Holding does not work, pulling early gives a dud.",
      "Fish one spot until new-species popups stop, then move on. Duplicates do not count.",
      "Deliver new species to Scratch to claim rewards at 12, 22, 36 and 60.",
    ],
  },
  tips: {
    label: "Tips",
    items: [
      "Recommended order: catch all Standard-lure fish first, then Lava, then Lifeblood. Standard catches alone can take you past the 22- and 36-species rewards.",
      "Work region by region within each lure type to reduce backtracking. Use Group by spot and the Missing filter to finish nearby fishing spots before moving on.",
      "Standard Lures cannot be used in lava. Use the Lava Lure for lava fishing.",
      "Chask has two routes: Standard Lure in Moss Grotto water, or Lava Lure in The Marrow lava. Standard Lures still cannot be cast into lava.",
      "Scradlug: only below the Slubberlug platforms in Bilewater.",
      "Squarb: Greymoor Craw Lake, not the Bellway pool. Ooglig: Wisp Thicket left pool only.",
      "Grand Sea Gel and Lady's Veil: deepest Drowned Depths pool.",
      "Gem Chuttle: Deep Docks past the simple gate. Greenleaf: Verdania or green Memorium.",
      "Fleur and Floonid: Pale Lake in Fleatopia.",
    ],
  },
  boss: {
    label: "Secret", checkPrefix: "boss",
    items: [
      "Plasmidia needs the Lifeblood Lure, so 36 species, not all 60.",
      "Drowned Depths: follow the waterfalls down to the pond at the very bottom. Blue lifeblood butterflies mark it.",
      "Cast the Lifeblood Lure there and reel in to start the fight.",
      "Reward: Deep Pearl and the Daughter of the Depths achievement.",
      "Tips: be aggressive, close distance with Clawline, bring a silk-generation build, heal only from safe spots like moving platforms.",
    ],
  },
  sources: { label: "Sources", items: [] },
};

// Save files use internal codenames, not display names. This map was
// verified 2026-12-13 against the game sprite filenames published by
// hollowsilk.gg (ss-items-rb_<codename>.webp on each Reelbug page) and
// against a real 52-species save: every codename in that save maps to a
// distinct fish, and the 8 fish absent from the save are exactly the 8
// whose codenames are absent. Earlier elimination guesses were wrong
// (Seahorse is Sorsha, not Shell Hermit; Redleaf is Greyleaf, not
// Greenleaf; Kite is Mandara, not Fleur; and so on).
// Rows marked probable: codename sourced from the sprite filename, but
// the exact save-file spacing is inferred because that fish was not in
// the reference save. They stay flagged in the import preview.
// A player confirmed Hermit Point as Cone Hermit. Other likely Pod/Cone
// Hermit aliases remain uncertain until confirmed.
// A codename with no row here ticks nothing until the player picks a fish.
const CODENAME_MAP = {
  "Spindle": ["spindlefin", "confident"], "Sea Slug": ["slig", "confident"],
  "Prawn Baby": ["squibble", "confident"], "Flit": ["flinnlin", "confident"],
  "Sea Crab": ["sea-criggle", "confident"], "Urchin": ["salt-urchin", "confident"],
  "Cucumber": ["cuegong", "confident"],
  "Hermit Basic": ["shell-hermit", "probable"],
  "Hermit Pod": ["pod-hermit", "uncertain"], "Pod Hermit": ["pod-hermit", "uncertain"],
  "Hermit Point": ["cone-hermit", "confident"],
  "Hermit Cone": ["cone-hermit", "uncertain"], "Cone Hermit": ["cone-hermit", "uncertain"],
  "Red Crab": ["red-grendis", "probable"],
  "Blue Prawn": ["plasmified-squibble", "confident"],
  "Blue Tock": ["watertokk", "confident"], "Deep Jelly": ["plasmella", "confident"],
  "Seahorse": ["sorsha", "confident"], "Worm": ["lydra", "confident"],
  "Kelp Jelly": ["laoma", "confident"], "Jelly": ["sea-gel", "confident"],
  "Blue Jelly": ["plasmified-gel", "confident"], "Deep Worm": ["plasmamor", "confident"],
  "Grand Jelly": ["grand-sea-gel", "confident"], "Deep Fly": ["ladys-veil", "confident"],
  "Moss": ["mosspuggle", "confident"], "Dragonfly": ["pendralin", "confident"],
  "Bone Worm Tiny": ["chask", "confident"], "Bone Basic": ["marrowmunda", "confident"],
  "Bone Worm": ["borne", "confident"], "Rock": ["chuttle", "confident"],
  "Rock Glow": ["gem-chuttle", "confident"], "Tar Slug": ["lavaslig", "confident"],
  "Bone Urchin": ["skurklin", "confident"], "Sail": ["salornia", "probable"],
  "Redleaf": ["greyleaf", "confident"], "Greyrag": ["raggle", "confident"],
  "Chunky": ["squarb", "probable"], "Wispcroak": ["ooglig", "confident"],
  "Pondskater": ["pondpollo", "confident"], "Stick Insect": ["splinterswim", "confident"],
  "Kite": ["mandara", "confident"], "Servitor": ["servitor-lis", "confident"],
  "Gold Spindle": ["gildspindle", "confident"], "Angel": ["engel", "probable"],
  "Cauldron Bug": ["smelg", "confident"], "Shardswimmer": ["shardfin", "confident"],
  "Coralnut": ["crust-urchin", "confident"], "Iceshard": ["okara-kara", "confident"],
  "Iceflake": ["mneminite", "confident"], "Grand Iceflake": ["mnemonodite", "confident"],
  "Scuttler": ["scutter", "confident"], "Mucklip": ["mucklip", "confident"],
  "Mosquito Larva": ["squittle", "confident"], "Swamp Worm": ["morg", "confident"],
  "Muckbaby": ["scradlug", "confident"], "Goldsack": ["golsac", "confident"],
  "Mosquito Spit Larva": ["spit-squittle", "confident"], "Gourd": ["gorrag", "confident"],
  "Redwing": ["whitewing", "confident"], "White Flit": ["fleur", "confident"],
  "Long Kite": ["floonid", "confident"], "Cloverleaf": ["greenleaf", "probable"],
};

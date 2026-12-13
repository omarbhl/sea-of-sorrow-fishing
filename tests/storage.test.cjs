const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const path = require('node:path');

const root = path.join(__dirname, '..');
const data = fs.readFileSync(path.join(root, 'js/data.js'), 'utf8');
const app = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8')
  .split('initDialogs({ onToggleFish: toggleFish')[0];
const key = 'sea-of-sorrow-fishing:v1';

// Minimal DOM for exercising the actual app functions without dependencies.
class Element {
  constructor() { this.innerHTML = ''; this.children = []; this.nodes = new Map(); this.events = {}; this.open = false; }
  querySelector(selector) {
    if (!this.nodes.has(selector)) this.nodes.set(selector, new Element());
    return this.nodes.get(selector);
  }
  querySelectorAll() { return []; }
  addEventListener(name, callback) { this.events[name] = callback; }
  setAttribute() {}
  appendChild(child) { this.children.push(child); }
  remove() { this.removed = true; }
  close() { this.open = false; }
  showModal() { this.open = true; }
  focus() {}
}
function boot(storage = new Map()) {
  const elements = new Map();
  const events = {};
  const body = new Element();
  const document = {
    body, addEventListener() {}, createElement: () => new Element(),
    getElementById(id) { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); },
    querySelector: () => null,
    querySelectorAll(selector) { return selector === '.storage-status' ? body.children.filter(e => !e.removed) : []; },
  };
  const localStorage = {
    getItem: name => storage.get(name) ?? null,
    setItem: (name, value) => storage.set(name, value),
    removeItem: name => storage.delete(name),
  };
  const context = vm.createContext({ document, localStorage, TextEncoder, TextDecoder,
    Uint8Array, atob, btoa, navigator: {}, setTimeout() {},
    window: { innerWidth: 1280, addEventListener: (name, fn) => { events[name] = fn; } },
  });
  vm.runInContext(data + '\n' + app, context);
  const run = source => vm.runInContext(source, context);
  // Rendering itself is checked separately; persistence tests do not need it.
  run('rerenderKeepScroll = () => {};');
  return { run, storage, localStorage, events, document, body };
}

test('fish, settings, guide steps and import metadata survive a new session', () => {
  const first = boot();
  first.run(`toggleFish('spindlefin'); toggleFish('slig'); toggleFish('slig');
    store.state.view = 'journal'; store.state.filter = 'missing';
    store.state.guideChecks = ['unlock-0']; store.state.hintDismissed = true;
    store.state.lastImport = { at: '2026-12-13T12:00:00Z', slot: 'Slot 1', count: 1 }; saveState();`);
  const second = boot(first.storage);
  assert.deepEqual(JSON.parse(second.run('JSON.stringify(store.state)')), JSON.parse(first.storage.get(key)));
  assert.equal(second.run('store.state.caught.join()'), 'spindlefin');
});

test('invalid fields are sanitized and corrupt roots do not crash startup', () => {
  const session = boot(new Map([[key, JSON.stringify({ caught: ['spindlefin', 'spindlefin', 'bogus', 1],
    view: 'bad', filter: 'bad', guideChecks: ['unlock-0', 'unlock-0', 'made-up'],
    mappingCorrections: { Spindle: 'slig', Bad: 'bogus' }, lastImport: { at: 'bad', count: 99 } })]]));
  assert.equal(session.run('store.state.caught.join()'), 'spindlefin');
  assert.equal(session.run('store.state.guideChecks.join()'), 'unlock-0');
  assert.equal(session.run('store.state.lastImport'), null);
  assert.equal(session.run('store.state.view'), 'spot');
  assert.equal(session.run('store.state.filter'), 'all');
  assert.equal(session.run('Object.keys(store.state.mappingCorrections).join()'), 'Spindle');
  for (const raw of ['null', '[]', '"text"', '{broken']) {
    const broken = boot(new Map([[key, raw]]));
    assert.equal(broken.run('store.state.caught.length'), 0);
    assert.ok(broken.run('storageWarning.length > 0'));
    assert.equal(broken.storage.get(key), raw, 'startup preserves the unreadable record');
  }
});

test('blocked storage keeps session progress, shows a warning, and can retry', () => {
  const session = boot();
  const write = session.localStorage.setItem;
  session.localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  session.run("toggleFish('spindlefin')");
  assert.equal(session.run('store.state.caught.join()'), 'spindlefin');
  assert.equal(session.run('storageDirty'), true);
  assert.match(session.body.children.at(-1).innerHTML, /could not be saved/);
  session.localStorage.setItem = write;
  session.body.children.at(-1).querySelector('button').events.click();
  assert.equal(session.run('storageDirty'), false);
  assert.equal(session.run('storageWarning'), '');
  assert.deepEqual(JSON.parse(session.storage.get(key)).caught, ['spindlefin']);
  session.localStorage.getItem = () => { throw new Error('SecurityError'); };
  assert.equal(session.run('loadState().caught.length'), 0);
  assert.match(session.run('storageWarning'), /could not be read/);
});

const save = { playerData: {
  ReelbugsDeposited: { savedData: [null, { Name: 'Reelbug Spindle', Data: { IsDeposited: true } },
    { Name: 'Reelbug Sea Slug', Data: { IsDeposited: false } }] },
  Collectables: { savedData: [null, { Name: 'Reelbug Spindle', Data: { Amount: 1 } },
    { Name: 'Reelbug Prawn Baby', Data: { Amount: 2 } },
    { Name: 'Reelbug Sea Slug', Data: { Amount: 0, AmountWhileHidden: 10 } }] },
} };
function parse(session, object = save) {
  return session.run(`parseSaveBytes(new TextEncoder().encode(${JSON.stringify(JSON.stringify(object))}), 'user1.json', store.state.mappingCorrections)`);
}

test('save import only counts deposited or held fish and encrypted saves decrypt', () => {
  const session = boot();
  const result = parse(session);
  assert.equal(result.entries.length, 2);
  assert.equal(result.depositedCount, 1);
  assert.equal(result.heldCount, 1);
  const cipher = crypto.createCipheriv('aes-256-ecb', Buffer.from('UKu52ePUBwetZ9wNX88o54dnfKRu0T1l'), null);
  const b64 = Buffer.concat([cipher.update(JSON.stringify(save)), cipher.final()]).toString('base64');
  let length = b64.length;
  const prefix = [];
  do { const byte = length & 127; length >>>= 7; prefix.push(byte | (length ? 128 : 0)); } while (length);
  const dat = Buffer.concat([Buffer.alloc(22), Buffer.from(prefix), Buffer.from(b64)]);
  const encrypted = session.run(`parseSaveBytes(Uint8Array.from(${JSON.stringify([...dat])}), 'user1.dat')`);
  assert.equal(JSON.stringify(encrypted.entries), JSON.stringify(result.entries));
});

test('repeated imports retain corrections across reloads; merge and replace persist correctly', () => {
  let session = boot();
  parse(session);
  session.run(`importResult = parseSaveBytes(new TextEncoder().encode(${JSON.stringify(JSON.stringify(save))}), 'user1.json');
    importChosen = { Spindle: 'slig', 'Prawn Baby': 'squibble' }; applyImport('replace');`);
  for (let i = 0; i < 2; i++) {
    session = boot(session.storage);
    session.run(`importResult = parseSaveBytes(new TextEncoder().encode(${JSON.stringify(JSON.stringify(save))}), 'user1.json', store.state.mappingCorrections);
      importChosen = Object.fromEntries(importResult.entries.map(e => [e.codename, e.fishId])); applyImport('merge');`);
    assert.equal(session.run('store.state.mappingCorrections.Spindle'), 'slig');
    assert.equal(session.run('store.state.caught.length'), 2);
  }
  session.run(`toggleFish('flinnlin'); importResult = { entries: [{ codename: 'Spindle', fishId: 'slig' }], slotLabel: 'Slot 2' };
    importChosen = { Spindle: 'spindlefin' }; applyImport('replace');`);
  assert.deepEqual(JSON.parse(session.storage.get(key)).caught, ['spindlefin']);
  assert.equal(session.run('Object.keys(store.state.mappingCorrections).length'), 0);
  assert.equal(session.run('store.state.lastImport.slot'), 'Slot 2');
});

test('other tabs refresh progress without overwriting unsaved local edits', () => {
  const session = boot();
  session.storage.set(key, JSON.stringify({ caught: ['slig'] }));
  session.events.storage({ key });
  assert.equal(session.run('store.state.caught.join()'), 'slig');
  session.events.storage({ key: 'unrelated' });
  session.run('storageDirty = true;');
  session.storage.set(key, JSON.stringify({ caught: ['squibble'] }));
  session.events.storage({ key });
  assert.equal(session.run('store.state.caught.join()'), 'slig');
  session.run('storageDirty = false;');
  session.storage.delete(key);
  session.events.storage({ key: null });
  assert.equal(session.run('store.state.caught.length'), 0);
});

test('guide replacement button opens the save reader without clearing progress', () => {
  const session = boot();
  session.run("toggleFish('spindlefin'); guideTab = 'sources'; openGuideDialog();");
  const guide = session.document.getElementById('guide-dialog');
  assert.match(guide.innerHTML, /Read from save/);
  assert.doesNotMatch(guide.innerHTML, /Reset all progress|open-reset/);
  guide.querySelector('[data-action="open-import"]').events.click();
  assert.equal(guide.open, false);
  assert.equal(session.document.getElementById('import-dialog').open, true);
  assert.equal(session.run('store.state.caught.join()'), 'spindlefin');
  assert.doesNotMatch(session.run('renderShell()'), /reset-dialog|undo-reset/);
});

test('catch status, lure, region and search combine and survive reload', () => {
  const session = boot();
  session.run(`store.state.filter = 'missing'; store.state.lure = 'lava'; store.state.region = 'base';
    store.state.caught = [FISH.find(f => f.lures.includes('lava') && f.area === 'base').id]; saveState();`);
  assert.ok(session.run('visibleFish().length > 0'));
  assert.ok(session.run(`visibleFish().every(f => f.lures.includes('lava') && f.area === 'base' && !store.state.caught.includes(f.id))`));
  assert.equal(boot(session.storage).run('visibleFish().map(f => f.id).join()'), session.run('visibleFish().map(f => f.id).join()'));
  session.run(`store.search = visibleFish()[0].name;`);
  assert.equal(session.run('visibleFish().length'), 1);
  session.run(`ACTIONS['show-all']();`);
  assert.equal(session.run('visibleFish().length'), 60);
});

test('legacy single filters migrate without losing progress', () => {
  for (const legacy of ['lava', 'lifeblood', 'standard', 'sea', 'base', 'missing', 'caught']) {
    const session = boot(new Map([[key, JSON.stringify({ filter: legacy, caught: ['spindlefin'] })]]));
    assert.equal(session.run('store.state.caught.join()'), 'spindlefin');
    assert.equal(session.run('visibleFish().map(f => f.id).join()'),
      session.run(`FISH.filter(f => matchesFilter(f, '${legacy}', caughtSet())).map(f => f.id).join()`));
  }
});

test('undo import restores catches, mappings and metadata while keeping filter changes', () => {
  const session = boot();
  session.run(`store.state.caught = ['flinnlin']; store.state.mappingCorrections = { Spindle: 'slig' };
    store.state.lastImport = { at: '2026-12-13T12:00:00Z', slot: 'Previous slot', count: 1 };
    importResult = { entries: [{ codename: 'Spindle', fishId: 'slig' }], slotLabel: 'Slot 1' };
    importChosen = { Spindle: 'spindlefin' }; applyImport('replace');
    store.state.filter = 'missing'; ACTIONS['undo-import']();`);
  const restored = JSON.parse(session.storage.get(key));
  assert.deepEqual(restored.caught, ['flinnlin']);
  assert.deepEqual(restored.mappingCorrections, { Spindle: 'slig' });
  assert.equal(restored.lastImport.slot, 'Previous slot');
  assert.equal(restored.filter, 'missing');
  assert.equal(session.run('store.undoImport'), null);
  assert.match(session.run('store.importNotice'), /Import undone/);
  session.run(`ACTIONS['undo-import']();`);
  assert.deepEqual(JSON.parse(session.storage.get(key)).caught, ['flinnlin']);
});

test('manual catch edits invalidate import undo so later catches cannot be lost', () => {
  const session = boot();
  session.run(`importResult = { entries: [], slotLabel: 'Empty slot' }; importChosen = {}; applyImport('merge');
    toggleFish('spindlefin'); ACTIONS['undo-import']();`);
  assert.equal(session.run('store.undoImport'), null);
  assert.equal(session.run('store.state.caught.join()'), 'spindlefin');
});

test('preview shows uncertain names immediately and expands confident mappings on request', () => {
  const session = boot();
  const fixture = { playerData: { ReelbugsDeposited: { savedData: [
    { Name: 'Reelbug Spindle', Data: { IsDeposited: true } },
    { Name: 'Reelbug Unknown species', Data: { IsDeposited: true } },
  ] } } };
  session.run(`importResult = parseSaveBytes(new TextEncoder().encode(${JSON.stringify(JSON.stringify(fixture))}), 'user1.json');
    importChosen = { Spindle: 'spindlefin' }; renderImportDialog();`);
  const dialog = session.document.getElementById('import-dialog');
  assert.match(dialog.innerHTML, /data-import-select="Unknown species"/);
  assert.doesNotMatch(dialog.innerHTML, /data-import-select="Spindle"/);
  assert.match(dialog.innerHTML, /1 fish will be skipped/);
  assert.match(dialog.innerHTML, /Add gives 1\/60. Replace gives 1\/60/);
  dialog.querySelector('[data-review-mappings]').events.click();
  assert.match(dialog.innerHTML, /data-import-select="Spindle"/);
  assert.match(dialog.innerHTML, /data-import-select="Unknown species"/);
});

test('save status confirms successful writes and reports unsaved changes', () => {
  const session = boot();
  assert.match(session.run('saveStatusContent()'), /Progress stays in this browser/);
  session.run(`toggleFish('spindlefin');`);
  assert.match(session.run('saveStatusContent()'), /Saved in this browser/);
  session.localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  session.run(`toggleFish('slig');`);
  assert.match(session.run('saveStatusContent()'), /Unsaved progress/);
  assert.match(session.run('saveStatusContent()'), /Retry/);
});

test('copy path only confirms success after the clipboard write succeeds', async () => {
  const session = boot();
  session.run(`renderImportDialog(); navigator.clipboard = { writeText: async () => {} };`);
  const dialog = session.document.getElementById('import-dialog');
  await dialog.querySelector('[data-copy-path]').events.click();
  assert.equal(session.run('pathCopied'), true);
  assert.equal(session.run('pathCopyError'), false);
  session.run(`navigator.clipboard.writeText = async () => { throw new Error('Permission denied'); };`);
  await dialog.querySelector('[data-copy-path]').events.click();
  assert.equal(session.run('pathCopied'), false);
  assert.match(dialog.innerHTML, /copy it manually/);
});

test('reset removes the app record, restores defaults, and preserves unrelated storage', () => {
  const session = boot(new Map([['another-app', 'keep me']]));
  session.run(`store.state.caught = ['spindlefin']; store.state.guideChecks = ['unlock-0'];
    store.state.mappingCorrections = { Spindle: 'slig' }; store.state.filter = 'caught';
    store.state.lure = 'lava'; store.state.region = 'base'; store.state.view = 'journal';
    store.state.hintDismissed = true; store.state.lastImport = { at: '2026-12-13T12:00:00Z', slot: 'Slot 1', count: 1 };
    store.search = 'fish'; store.undoImport = { caught: ['slig'] }; saveState();
    importChosen = { Spindle: 'slig' }; importResult = { slotLabel: 'Slot 1' };
    confirmLocalReset = true;`);
  assert.equal(session.run('resetLocalData()'), true);
  assert.equal(session.storage.has(key), false);
  assert.equal(session.storage.get('another-app'), 'keep me');
  assert.equal(session.run('JSON.stringify(store.state)'), session.run('JSON.stringify(defaultState())'));
  assert.equal(session.run('store.search'), '');
  assert.equal(session.run('store.undoImport'), null);
  assert.equal(session.run('importResult'), null);
  assert.equal(session.run('Object.keys(importChosen).length'), 0);
  assert.equal(session.run('storageSaved'), false);
  assert.equal(boot(session.storage).run('store.state.caught.length'), 0);
});

test('reset requires confirmation and cancelling keeps the journal intact', () => {
  const session = boot();
  session.run(`toggleFish('spindlefin'); openImportDialog();`);
  assert.equal(session.run('resetLocalData()'), false);
  const dialog = session.document.getElementById('import-dialog');
  dialog.querySelector('[data-reset-local]').events.click();
  assert.match(dialog.innerHTML, /Clear your local journal/);
  assert.match(dialog.innerHTML, /This cannot be undone/);
  dialog.querySelector('[data-reset-local-cancel]').events.click();
  assert.equal(session.run('confirmLocalReset'), false);
  assert.deepEqual(JSON.parse(session.storage.get(key)).caught, ['spindlefin']);
});

test('failed reset preserves local and session data and offers an accurate error', () => {
  const session = boot();
  session.run(`toggleFish('spindlefin'); confirmLocalReset = true;`);
  session.localStorage.removeItem = () => { throw new Error('SecurityError'); };
  assert.equal(session.run('resetLocalData()'), false);
  assert.equal(session.run('store.state.caught.join()'), 'spindlefin');
  assert.deepEqual(JSON.parse(session.storage.get(key)).caught, ['spindlefin']);
  assert.match(session.document.getElementById('import-dialog').innerHTML, /Could not clear browser storage/);
  session.localStorage.removeItem = name => session.storage.delete(name);
  assert.equal(session.run('resetLocalData()'), true);
  assert.equal(session.storage.has(key), false);
});

test('reset cannot race a save file that is still being read', () => {
  const session = boot();
  session.run(`toggleFish('spindlefin'); confirmLocalReset = true; importBusy = true;`);
  assert.equal(session.run('resetLocalData()'), false);
  assert.deepEqual(JSON.parse(session.storage.get(key)).caught, ['spindlefin']);
  assert.equal(session.run('store.state.caught.join()'), 'spindlefin');
});

test('secret encounter details require a reveal and hide again on reopening', () => {
  const session = boot();
  session.run(`guideTab = 'boss'; openGuideDialog();`);
  const dialog = session.document.getElementById('guide-dialog');
  assert.match(dialog.innerHTML, /Spoiler warning/);
  assert.match(dialog.innerHTML, /Reveal spoilers/);
  assert.doesNotMatch(dialog.innerHTML, /Plasmidia|Drowned Depths|Deep Pearl|boss-0/);
  dialog.querySelector('[data-reveal-boss]').events.click();
  assert.match(dialog.innerHTML, /Plasmidia/);
  assert.match(dialog.innerHTML, /Drowned Depths/);
  assert.match(dialog.innerHTML, /Hide spoilers/);
  session.run('renderGuideDialog();');
  assert.match(dialog.innerHTML, /Plasmidia/);
  dialog.querySelector('[data-hide-boss]').events.click();
  assert.doesNotMatch(dialog.innerHTML, /Plasmidia|Drowned Depths|Deep Pearl|boss-0/);
  dialog.querySelector('[data-reveal-boss]').events.click();
  session.run('openGuideDialog();');
  assert.doesNotMatch(dialog.innerHTML, /Plasmidia|Drowned Depths|Deep Pearl|boss-0/);
  assert.equal(session.run('store.state.guideChecks.length'), 0);
});

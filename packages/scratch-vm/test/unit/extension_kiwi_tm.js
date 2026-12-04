const {test} = require('tap');

const KiwiTM = require('../../src/extensions/scratch3_kiwi_tm/index.js');
const log = require('../../src/util/log');

/**
 * Replace a log method with a recorder for the duration of a test.
 * @param {object} t the tap test
 * @param {string} level the log method to record, e.g. 'warn'
 * @returns {Array.<Array>} the argument lists of each call
 */
const recordLog = (t, level) => {
    const calls = [];
    const real = log[level];
    log[level] = (...args) => calls.push(args);
    t.teardown(() => {
        log[level] = real;
    });
    return calls;
};

/**
 * Build the extension with a stub model. The constructor starts a webcam
 * polling loop and reads a model from IndexedDB; neither exists under Node, so
 * both are suppressed while it runs.
 * @returns {{ext: KiwiTM, classified: Array.<string>}} the extension and the
 *     assetIds passed to inference, in call order
 */
const makeExtension = () => {
    const realSetTimeout = global.setTimeout;
    const realLoadModel = KiwiTM.prototype.loadModel;
    global.setTimeout = () => {};
    KiwiTM.prototype.loadModel = () => {};
    let ext;
    try {
        ext = new KiwiTM({});
    } finally {
        global.setTimeout = realSetTimeout;
        KiwiTM.prototype.loadModel = realLoadModel;
    }

    const classified = [];
    ext._model = {};
    ext._labels = ['Auto', 'Tasse'];
    ext._classifyCostume = costume => {
        classified.push(costume.assetId);
        const label = costume.name.startsWith('auto') ? 'Auto' : 'Tasse';
        return Promise.resolve({probabilities: [], label});
    };
    return {ext, classified};
};

const makeCostume = (name, assetId, dataFormat = 'png') => ({name, assetId, dataFormat});

const utilFor = costume => ({target: {getCurrentCostume: () => costume}});

const flush = () => new Promise(resolve => setImmediate(resolve));

test('costumeClass reports the label of the current costume', async t => {
    const {ext} = makeExtension();
    t.equal(await ext.costumeClass({}, utilFor(makeCostume('auto-1', 'a1'))), 'Auto');
    t.equal(await ext.costumeClass({}, utilFor(makeCostume('tasse-1', 't1'))), 'Tasse');
});

test('costumeClass reports an empty string without a model', async t => {
    const {ext, classified} = makeExtension();
    ext._model = null;
    t.equal(await ext.costumeClass({}, utilFor(makeCostume('auto-1', 'a1'))), '');
    t.same(classified, []);
});

test('costumeClass reports an empty string for vector costumes', async t => {
    const {ext, classified} = makeExtension();
    t.equal(await ext.costumeClass({}, utilFor(makeCostume('auto-1', 'a1', 'svg'))), '');
    t.same(classified, []);
});

test('whenCostumeMatches turns true once the costume is classified', async t => {
    const {ext} = makeExtension();
    const util = utilFor(makeCostume('auto-1', 'a1'));
    t.equal(ext.whenCostumeMatches({CLASS: 'Auto'}, util), false);
    await flush();
    t.equal(ext.whenCostumeMatches({CLASS: 'Auto'}, util), true);
    t.equal(ext.whenCostumeMatches({CLASS: 'Tasse'}, util), false);
});

test('a costume is classified once across hat polls and reporter calls', async t => {
    const {ext, classified} = makeExtension();
    const util = utilFor(makeCostume('auto-1', 'a1'));
    for (let i = 0; i < 3; i++) {
        ext.whenCostumeMatches({CLASS: 'Auto'}, util);
        await flush();
    }
    await ext.costumeClass({}, util);
    await ext.costumeClass({}, util);
    t.same(classified, ['a1']);
});

test('concurrent reporter calls share one classification', async t => {
    const {ext, classified} = makeExtension();
    const util = utilFor(makeCostume('tasse-1', 't1'));
    const labels = await Promise.all([ext.costumeClass({}, util), ext.costumeClass({}, util)]);
    t.same(labels, ['Tasse', 'Tasse']);
    t.same(classified, ['t1']);
});

test('costumeClass reports a cached label without waiting', async t => {
    const {ext} = makeExtension();
    const util = utilFor(makeCostume('auto-1', 'a1'));
    await ext.costumeClass({}, util);
    t.equal(ext.costumeClass({}, util), 'Auto');
});

test('a vector costume is reported once across hat polls', t => {
    const {ext} = makeExtension();
    const warnings = recordLog(t, 'warn');
    const util = utilFor(makeCostume('auto-1', 'a1', 'svg'));
    for (let i = 0; i < 3; i++) {
        t.equal(ext.whenCostumeMatches({CLASS: 'Auto'}, util), false);
    }
    t.equal(warnings.length, 1);
    t.end();
});

test('a costume that fails to classify is not retried on every poll', async t => {
    const {ext} = makeExtension();
    const errors = recordLog(t, 'error');
    let attempts = 0;
    ext._classifyCostume = () => {
        attempts++;
        return Promise.reject(new Error('cannot decode'));
    };
    const util = utilFor(makeCostume('broken', 'b1'));
    for (let i = 0; i < 3; i++) {
        t.equal(ext.whenCostumeMatches({CLASS: 'Auto'}, util), false);
        await flush();
    }
    t.equal(await ext.costumeClass({}, util), '');
    t.equal(attempts, 1);
    t.equal(errors.length, 1);
});

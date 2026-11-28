/* THE single place for the game's identity (name history in docs/NAMES.md).
   To rename: change the fields below, then run
   `npm run brand && npx cap sync && npm run store-shots && npm run shots` (see docs/RELEASE.md).
   The title screen, page titles, settings links, save key and store screenshots read it at runtime;
   tools/apply-brand.js copies it into index.html, the manifest, Capacitor, Android, iOS, package.json,
   serve.py and the legal pages, and builds the hostable legal folder (legal-site/<slug>/). */
(function (root) {
  var BRAND = {
    name: 'Convoy Cove',
    shortName: '',                   /* optional home-screen label (≤12 chars); empty = derived from name */
    split: null,                     /* optional two-tone wordmark override; null = last word highlighted */
    tagline: 'Loop the road · Board the ferry · Clear the cove',
    developer: 'Jonidge',
    email: 'jonidge@yahoo.com',
    appId: 'com.jonidge.convoycove', /* store bundle id / package; permanent after the first store upload */
    slug: 'convoy-cove',             /* legal pages live at jonidge.com/<slug>/ */
    storageKey: 'convoycove:v1',     /* localStorage save key */
    legacyStorageKeys: ['ferryjam:v1'], /* older save keys migrated on first load, then removed */
    site: 'https://jonidge.com/'
  };
  if (!BRAND.split) {
    var w = BRAND.name.split(' ');
    BRAND.split = w.length > 1 ? [w.slice(0, -1).join(' '), w[w.length - 1]] : [BRAND.name];
  }
  var base = BRAND.site + BRAND.slug + '/';
  BRAND.legal = { privacy: base + 'privacy', terms: base + 'terms', support: base + 'support', deleteData: base + 'delete-data' };
  root.BRAND = BRAND;
  if (typeof document !== 'undefined' && !root.BRAND_KEEP_TITLE) document.title = BRAND.name;
})(typeof self !== 'undefined' ? self : this);

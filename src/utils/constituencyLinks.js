import { POLICIES } from "./policies";

/**
 * The address of this page holds the chosen policies and nothing else. Links
 * shared earlier can also name a constituency. This script takes everything but
 * the known policies out of the address, and keeps the constituency for this
 * page only, so the link still opens on it. It runs inline in the document
 * head. Next's own scripts can load before it, but in Next 16.5 they read the
 * address only once they have the data in the body, which comes after it.
 */
export const TAKE_CONSTITUENCY_FROM_ADDRESS = `(function () {
  var known = ${JSON.stringify(POLICIES.map((policy) => policy.id))};
  var search = window.location.search;
  var hash = window.location.hash;
  if (!search && !hash) return;
  var params = new URLSearchParams(search);
  var code = params.get('constituency');
  params.forEach(function (value, name) {
    // A link copied out of a page's source can say "&amp;constituency=".
    if (!code && /^(amp;)*constituency$/i.test(name)) code = value;
  });
  if (code) window.__linkedConstituency = code;
  var asked = params.get('policies');
  var policies = (asked || '').split(',').filter(function (id) {
    return known.indexOf(id) !== -1;
  });
  // A link without any known policy opens with none chosen.
  var query = asked ? '?policies=' + (policies.join(',') || 'none') : '';
  if (query !== search + hash) {
    window.history.replaceState(null, '', window.location.pathname + query);
  }
})();`;

/** The constituency that the opened link named, or null. */
export function linkedConstituency() {
  return (typeof window !== "undefined" && window.__linkedConstituency) || null;
}

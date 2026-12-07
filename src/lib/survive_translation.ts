/**
 * Keeps the app working while the browser translates the page. Translating replaces each piece of text with a `<font>`
 * element, but React still holds the text it made: removing it or adding something before it throws, which would end in the
 * error page, and changing it changes nothing on screen (https://github.com/facebook/react/issues/11538). Must run before
 * React renders.
 */
export function survive_translation() {
  const translations = new WeakMap<Node, Element>();
  const known_translations = new WeakSet<Node>();
  const { removeChild, insertBefore } = Node.prototype;

  const find_shown = (parent: Node, node: Node) => {
    if (node.parentNode === parent) return node;
    const translation = translations.get(node);
    return translation?.parentNode === parent ? translation : null;
  };

  /** Text the browser has joined with its neighbor is in no element of its own. */
  const is_translated_away = (parent: Node, node: Node) => node.parentNode !== parent && node instanceof Text;

  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    const shown = find_shown(this, child);
    if (shown) removeChild.call(this, shown);
    else if (!is_translated_away(this, child)) removeChild.call(this, child);
    return child;
  };

  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, before: Node | null): T {
    const is_gone = before !== null && is_translated_away(this, before);
    insertBefore.call(this, node, is_gone ? find_shown(this, before) : before);
    return node;
  };

  const text_observer = new MutationObserver((changes) => {
    for (const { target } of changes) {
      const translation = translations.get(target);
      if (translation?.isConnected && !target.isConnected) translation.replaceWith(target);
    }
  });

  // Some translators add the new element first and remove the text in a second step.
  new MutationObserver((changes) => {
    for (const { addedNodes, removedNodes, previousSibling, nextSibling } of changes) {
      const [text] = removedNodes;
      const translation = [addedNodes[0], previousSibling, nextSibling].find(
        (node) => node instanceof HTMLFontElement && !known_translations.has(node),
      );
      if (!(text instanceof Text) || !(translation instanceof HTMLFontElement)) continue;
      translations.set(text, translation);
      known_translations.add(translation);
      text_observer.observe(text, { characterData: true });
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
}

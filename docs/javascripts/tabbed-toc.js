(() => {
  "use strict";

  const tocSelector = '.md-nav--secondary [data-md-component="toc"]';
  const hiddenAttr = "data-kl-toc-hidden";

  function targetFor(hash) {
    if (!hash || hash[0] !== "#" || hash.length === 1) return null;
    try {
      return document.getElementById(decodeURIComponent(hash.slice(1)));
    } catch {
      return null;
    }
  }

  // Match each panel to its sibling radio by position in the tab set.
  // Walk outward as well, so nested content tabs remain supported.
  function tabsFor(target) {
    const result = [];
    for (let block = target?.closest(".tabbed-block"); block;
         block = block.parentElement?.closest(".tabbed-block")) {
      const content = block.parentElement;
      const set = content?.parentElement;
      if (!content?.classList.contains("tabbed-content") ||
          !set?.classList.contains("tabbed-set")) continue;
      const panels = [...content.children].filter(el => el.classList.contains("tabbed-block"));
      const radios = [...set.children].filter(el => el.matches('input[type="radio"]'));
      const radio = radios[panels.indexOf(block)];
      if (radio) result.push(radio);
    }
    return result;
  }

  function updateToc() {
    document.querySelectorAll(tocSelector).forEach(toc => {
      // Work from the deepest entries upward. Preserve a parent container
      // when it has visible children, even if its own heading is in another tab.
      const items = [...toc.querySelectorAll("li.md-nav__item")].reverse();
      const visible = new Map();
      items.forEach(item => {
        const link = item.querySelector(':scope > a[href^="#"]');
        const target = link ? targetFor(link.getAttribute("href")) : null;
        const ownVisible = !target || tabsFor(target).every(radio => radio.checked);
        const childVisible = [...item.querySelectorAll("li.md-nav__item")]
          .some(child => visible.get(child) === true);
        if (link) link.toggleAttribute(hiddenAttr, !ownVisible);
        const show = ownVisible || childVisible;
        item.toggleAttribute(hiddenAttr, !show);
        visible.set(item, show);
      });
    });
  }

  function reveal(target) {
    if (!target) return false;
    let changed = false;
    tabsFor(target).reverse().forEach(radio => {
      if (!radio.checked) {
        radio.click();
        changed = true;
      }
    });
    if (changed) updateToc();
    return changed;
  }

  function revealHash() {
    const target = targetFor(location.hash);
    if (reveal(target)) {
      requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
    }
  }

  function init() {
    if (!document.querySelector(".md-typeset .tabbed-set")) return;

    document.addEventListener("change", event => {
      if (event.target.matches('.tabbed-set > input[type="radio"]')) {
        updateToc();
      }
    });

    // Reveal the destination before the browser's normal anchor navigation.
    // Preserve native history and allow modified clicks to open a new tab.
    document.addEventListener("click", event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const target = targetFor(link.getAttribute("href"));
      if (reveal(target)) {
        requestAnimationFrame(() => {
          if (targetFor(location.hash) === target) {
            target.scrollIntoView({ block: "start" });
          }
        });
      }
    }, true);

    window.addEventListener("hashchange", revealHash);
    // Direct URLs with a heading hash and browser back/forward must reveal
    // the relevant panel too.
    revealHash();
    updateToc();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

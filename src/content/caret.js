(function initPowerModeCaret(global) {
  'use strict';

  const ns = (global.__PowerModeExt = global.__PowerModeExt || {});

  const SUPPORTED_INPUT_TYPES = new Set([
    'text',
    'search',
    'url',
    'tel',
    'email',
    'number',
    '',
  ]);

  const MIRROR_PROPERTIES = [
    'direction',
    'boxSizing',
    'width',
    'height',
    'overflowX',
    'overflowY',
    'borderTopWidth',
    'borderRightWidth',
    'borderBottomWidth',
    'borderLeftWidth',
    'borderStyle',
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'fontStyle',
    'fontVariant',
    'fontWeight',
    'fontStretch',
    'fontSize',
    'fontSizeAdjust',
    'lineHeight',
    'fontFamily',
    'textAlign',
    'textTransform',
    'textIndent',
    'textDecoration',
    'letterSpacing',
    'wordSpacing',
    'tabSize',
    'MozTabSize',
  ];

  let mirrorEl = null;
  let mirrorMarker = null;
  const lastKnownPointMap = new WeakMap();

  function clamp(val, min, max) {
    if (max < min) return min;
    return Math.max(min, Math.min(max, val));
  }

  function resolveEditable(rawTarget) {
    if (!rawTarget) return null;
    let el =
      rawTarget.nodeType === Node.TEXT_NODE ? rawTarget.parentElement : rawTarget;
    if (!(el instanceof Element)) return null;

    if (el.closest && el.closest('[data-power-mode-ignore="true"]')) {
      return null;
    }

    if (el instanceof HTMLTextAreaElement) {
      if (el.disabled || el.readOnly) return null;
      return { editable: el, kind: 'textarea' };
    }

    if (el instanceof HTMLInputElement) {
      if (el.disabled || el.readOnly) return null;
      const type = (el.type || 'text').toLowerCase();
      if (!SUPPORTED_INPUT_TYPES.has(type)) return null;
      return { editable: el, kind: 'input' };
    }

    if (el.isContentEditable) {
      // Walk up to the root contenteditable host so selection & bounds are consistent
      let root = el;
      while (root.parentElement && root.parentElement.isContentEditable) {
        root = root.parentElement;
      }
      if (root.getAttribute('aria-disabled') === 'true') return null;
      return { editable: root, kind: 'contenteditable' };
    }

    return null;
  }

  function isValidRect(rect, containerRect) {
    if (!rect) return false;
    if (rect.width === 0 && rect.height === 0 && rect.left === 0 && rect.top === 0) {
      return false;
    }
    if (rect.height <= 0 && rect.width <= 0) return false;
    if (containerRect && containerRect.width > 0 && containerRect.height > 0) {
      const margin = 80;
      if (
        rect.right < containerRect.left - margin ||
        rect.left > containerRect.right + margin ||
        rect.bottom < containerRect.top - margin ||
        rect.top > containerRect.bottom + margin
      ) {
        return false;
      }
    }
    return true;
  }

  function getSelectionForElement(editable) {
    const rootNode = editable.getRootNode ? editable.getRootNode() : document;
    if (rootNode && typeof rootNode.getSelection === 'function') {
      const shadowSel = rootNode.getSelection();
      if (shadowSel && shadowSel.rangeCount > 0) return shadowSel;
    }
    return window.getSelection ? window.getSelection() : null;
  }

  function readTextColor(node, fallbackEl) {
    try {
      const el =
        node && node.nodeType === Node.ELEMENT_NODE
          ? node
          : node && node.parentElement
            ? node.parentElement
            : fallbackEl;
      if (!el || !(el instanceof Element)) return null;
      return window.getComputedStyle(el).color || null;
    } catch (_) {
      return null;
    }
  }

  /**
   * Read-only caret coordinate measurement for contenteditable editors
   * (Gemini Quill/rich-textarea, ChatGPT ProseMirror, Notion, etc.).
   * Never mutates the editor DOM, preventing Angular/React/Quill cursor glitches.
   */
  function getContentEditableCaret(editable) {
    const editableRect = editable.getBoundingClientRect();
    const sel = getSelectionForElement(editable);
    let point = null;
    let colorNode = editable;

    if (sel && sel.rangeCount > 0) {
      try {
        const range = sel.getRangeAt(0).cloneRange();
        range.collapse(false);
        colorNode = range.startContainer;

        // 1. Direct client rects on collapsed range
        const clientRects = range.getClientRects();
        if (clientRects && clientRects.length > 0) {
          const r = clientRects[clientRects.length - 1];
          if (isValidRect(r, editableRect)) {
            point = { x: r.left, y: r.top + r.height * 0.5, height: r.height };
          }
        }

        // 2. Direct bounding rect
        if (!point) {
          const br = range.getBoundingClientRect();
          if (isValidRect(br, editableRect)) {
            point = { x: br.left, y: br.top + br.height * 0.5, height: br.height };
          }
        }

        // 3. Adjacent character range inside Text node (zero DOM mutation)
        if (!point && range.startContainer.nodeType === Node.TEXT_NODE) {
          const textNode = range.startContainer;
          const len = textNode.length;
          if (len > 0) {
            const charRange = document.createRange();
            if (range.startOffset > 0) {
              charRange.setStart(textNode, Math.min(range.startOffset - 1, len - 1));
              charRange.setEnd(textNode, Math.min(range.startOffset, len));
              const cr = charRange.getBoundingClientRect();
              if (isValidRect(cr, editableRect)) {
                point = { x: cr.right, y: cr.top + cr.height * 0.5, height: cr.height };
              }
            } else {
              charRange.setStart(textNode, 0);
              charRange.setEnd(textNode, 1);
              const cr = charRange.getBoundingClientRect();
              if (isValidRect(cr, editableRect)) {
                point = { x: cr.left, y: cr.top + cr.height * 0.5, height: cr.height };
              }
            }
          }
        }

        // 4. Element node container (e.g. empty <p><br></p> line after pressing Enter)
        if (!point && range.startContainer.nodeType === Node.ELEMENT_NODE) {
          const containerEl = range.startContainer;
          const children = containerEl.childNodes;
          const candidateNodes = [
            children[range.startOffset],
            children[range.startOffset - 1],
          ].filter(Boolean);

          for (const child of candidateNodes) {
            if (child.nodeType === Node.ELEMENT_NODE) {
              const cr = child.getBoundingClientRect();
              if (isValidRect(cr, editableRect)) {
                const useRight = child === children[range.startOffset - 1] && child.tagName !== 'BR';
                point = {
                  x: useRight ? cr.right : cr.left,
                  y: cr.top + cr.height * 0.5,
                  height: cr.height,
                };
                break;
              }
            } else if (child.nodeType === Node.TEXT_NODE && child.length > 0) {
              const charRange = document.createRange();
              const atEnd = child === children[range.startOffset - 1];
              charRange.setStart(child, atEnd ? child.length - 1 : 0);
              charRange.setEnd(child, atEnd ? child.length : 1);
              const cr = charRange.getBoundingClientRect();
              if (isValidRect(cr, editableRect)) {
                point = {
                  x: atEnd ? cr.right : cr.left,
                  y: cr.top + cr.height * 0.5,
                  height: cr.height,
                };
                break;
              }
            }
          }

          if (!point) {
            const containerRect = containerEl.getBoundingClientRect();
            if (isValidRect(containerRect, editableRect)) {
              const cs = window.getComputedStyle(containerEl);
              const padLeft = parseFloat(cs.paddingLeft) || 0;
              const padTop = parseFloat(cs.paddingTop) || 0;
              const fontSize = parseFloat(cs.fontSize) || 16;
              const lineHeight = parseFloat(cs.lineHeight) || fontSize * 1.3;
              const isRtl = cs.direction === 'rtl';
              point = {
                x: isRtl
                  ? containerRect.right - (parseFloat(cs.paddingRight) || 0)
                  : containerRect.left + padLeft,
                y: containerRect.top + padTop + Math.min(lineHeight * 0.5, containerRect.height * 0.5),
                height: lineHeight,
              };
            }
          }
        }
      } catch (_) {
        // Fall through to safe fallback
      }
    }

    if (!point) {
      const prev = lastKnownPointMap.get(editable);
      if (prev && Date.now() - prev.ts < 800) {
        point = { x: prev.x, y: prev.y, height: prev.height };
      } else {
        const cs = window.getComputedStyle(editable);
        const padLeft = parseFloat(cs.paddingLeft) || 12;
        const padTop = parseFloat(cs.paddingTop) || 10;
        const fontSize = parseFloat(cs.fontSize) || 16;
        point = {
          x: editableRect.left + padLeft,
          y: editableRect.top + padTop + fontSize * 0.6,
          height: fontSize * 1.2,
        };
      }
    }

    // Clamp point within the visible box of the editable element
    if (editableRect.width > 0 && editableRect.height > 0) {
      point.x = clamp(point.x, editableRect.left + 4, editableRect.right - 4);
      point.y = clamp(point.y, editableRect.top + 4, editableRect.bottom - 4);
    }

    lastKnownPointMap.set(editable, {
      x: point.x,
      y: point.y,
      height: point.height || 18,
      ts: Date.now(),
    });

    return {
      x: point.x,
      y: point.y,
      height: point.height || 18,
      color: readTextColor(colorNode, editable),
    };
  }

  function ensureMirror(shadowRoot) {
    if (mirrorEl && mirrorEl.isConnected) return;
    mirrorEl = document.createElement('div');
    mirrorEl.setAttribute('aria-hidden', 'true');
    mirrorEl.style.cssText =
      'position:fixed;top:-9999px;left:-9999px;visibility:hidden;pointer-events:none;z-index:-1;contain:layout style;';
    mirrorMarker = document.createElement('span');
    mirrorMarker.textContent = '\u200b';

    const host = shadowRoot || document.body || document.documentElement;
    host.appendChild(mirrorEl);
  }

  /**
   * Mirror-div caret measurement for native <textarea> and <input>.
   * Mounted inside the extension's Shadow DOM so the page DOM remains untouched.
   */
  function getInputCaret(editable, kind, shadowRoot) {
    ensureMirror(shadowRoot);
    const computed = window.getComputedStyle(editable);
    const rect = editable.getBoundingClientRect();
    const isInput = kind === 'input';

    for (const prop of MIRROR_PROPERTIES) {
      mirrorEl.style[prop] = computed[prop];
    }

    if (isInput) {
      mirrorEl.style.whiteSpace = 'pre';
      mirrorEl.style.wordWrap = 'normal';
      mirrorEl.style.overflowWrap = 'normal';
      mirrorEl.style.width = 'auto';
      mirrorEl.style.height = rect.height + 'px';
    } else {
      mirrorEl.style.whiteSpace = 'pre-wrap';
      mirrorEl.style.wordWrap = 'break-word';
      mirrorEl.style.overflowWrap = 'break-word';
      mirrorEl.style.width = rect.width + 'px';
      mirrorEl.style.height = 'auto';
    }

    let caretPos = 0;
    try {
      caretPos =
        typeof editable.selectionEnd === 'number'
          ? editable.selectionEnd
          : (editable.value || '').length;
    } catch (_) {
      // input[type=number] or email can throw on selectionEnd in some engines
      caretPos = (editable.value || '').length;
    }

    const beforeText = (editable.value || '').slice(0, caretPos);
    mirrorEl.textContent = isInput ? beforeText.replace(/\s/g, '\u00a0') : beforeText;
    mirrorMarker.textContent = '\u200b';
    mirrorEl.appendChild(mirrorMarker);

    const fontSize = parseFloat(computed.fontSize) || 14;
    const markerHeight = mirrorMarker.offsetHeight || fontSize * 1.2;

    let x = rect.left + mirrorMarker.offsetLeft - editable.scrollLeft;
    let y = rect.top + mirrorMarker.offsetTop - editable.scrollTop + markerHeight * 0.5;

    if (isInput) {
      // Vertically center inside single-line <input>
      y = rect.top + rect.height * 0.5;
    }

    if (rect.width > 0 && rect.height > 0) {
      x = clamp(x, rect.left + 4, rect.right - 4);
      y = clamp(y, rect.top + 4, rect.bottom - 4);
    }

    return {
      x,
      y,
      height: markerHeight,
      color: computed.color || null,
    };
  }

  function getCaretPoint(editable, kind, shadowRoot) {
    if (kind === 'contenteditable') {
      return getContentEditableCaret(editable);
    }
    return getInputCaret(editable, kind, shadowRoot);
  }

  ns.caret = {
    resolveEditable,
    getCaretPoint,
  };
})(globalThis);

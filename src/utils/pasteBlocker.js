
/**
 * Comprehensive paste blocking utility for exam security
 * Prevents all forms of paste operations and UI elements
 */

class PasteBlocker {
  constructor() {
    this.isActive = false;
    this.listeners = [];
    this.originalFunctions = {};
  }

  /**
   * Activate comprehensive paste blocking
   */
  activate() {
    if (this.isActive) return;
    
    console.log('[PasteBlocker] Activating comprehensive paste protection');
    this.isActive = true;
    
    // Block all paste-related keyboard shortcuts
    this.blockKeyboardPaste();
    
    // Block context menu paste options
    this.blockContextMenuPaste();
    
    // Block clipboard API access
    this.blockClipboardAPI();
    
    // Block drag and drop operations
    this.blockDragDrop();
    
    // Block input paste events
    this.blockInputPaste();
    
    // Apply anti-paste CSS
    this.applyAntiPasteStyles();
    
    console.log('[PasteBlocker] All paste protection measures activated');
  }

  /**
   * Deactivate paste blocking
   */
  deactivate() {
    if (!this.isActive) return;
    
    console.log('[PasteBlocker] Deactivating paste protection');
    this.isActive = false;
    
    // Remove all event listeners
    this.listeners.forEach(({ element, event, handler, options }) => {
      element.removeEventListener(event, handler, options);
    });
    this.listeners = [];
    
    // Restore original functions
    this.restoreOriginalFunctions();
    
    // Remove anti-paste styles
    this.removeAntiPasteStyles();
    
    console.log('[PasteBlocker] Paste protection deactivated');
  }

  /**
   * Block keyboard paste shortcuts (Ctrl+V, Cmd+V, Shift+Insert)
   */
  blockKeyboardPaste() {
    const handler = (event) => {
      const isPasteShortcut = 
        (event.ctrlKey && event.key.toLowerCase() === 'v') ||
        (event.metaKey && event.key.toLowerCase() === 'v') ||
        (event.shiftKey && event.key === 'Insert');
      
      if (isPasteShortcut) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        console.log('[PasteBlocker] Blocked keyboard paste attempt');
        return false;
      }
    };
    
    this.addListener(document, 'keydown', handler, { capture: true, passive: false });
    this.addListener(window, 'keydown', handler, { capture: true, passive: false });
  }

  /**
   * Block context menu paste options
   */
  blockContextMenuPaste() {
    // Completely disable context menu
    const contextMenuHandler = (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      console.log('[PasteBlocker] Blocked context menu');
      return false;
    };
    
    this.addListener(document, 'contextmenu', contextMenuHandler, { capture: true, passive: false });
    
    // Additional right-click blocking
    const rightClickHandler = (event) => {
      if (event.button === 2) { // Right mouse button
        event.preventDefault();
        event.stopPropagation();
        return false;
      }
    };
    
    this.addListener(document, 'mousedown', rightClickHandler, { capture: true, passive: false });
    this.addListener(document, 'mouseup', rightClickHandler, { capture: true, passive: false });
  }

  /**
   * Block clipboard API access
   */
  blockClipboardAPI() {
    // Override navigator.clipboard methods
    if (navigator.clipboard) {
      this.originalFunctions.clipboardRead = navigator.clipboard.read;
      this.originalFunctions.clipboardReadText = navigator.clipboard.readText;
      
      navigator.clipboard.read = () => {
        console.log('[PasteBlocker] Blocked clipboard.read() attempt');
        return Promise.reject(new Error('Clipboard access blocked during exam'));
      };
      
      navigator.clipboard.readText = () => {
        console.log('[PasteBlocker] Blocked clipboard.readText() attempt');
        return Promise.reject(new Error('Clipboard access blocked during exam'));
      };
    }
    
    // Block execCommand paste
    this.originalFunctions.execCommand = document.execCommand;
    document.execCommand = (command, ...args) => {
      if (command.toLowerCase() === 'paste') {
        console.log('[PasteBlocker] Blocked execCommand paste attempt');
        return false;
      }
      return this.originalFunctions.execCommand.call(document, command, ...args);
    };
  }

  /**
   * Block drag and drop operations that could be used for pasting
   */
  blockDragDrop() {
    const dragDropEvents = ['drag', 'dragstart', 'dragend', 'dragover', 'dragenter', 'dragleave', 'drop'];
    
    dragDropEvents.forEach(eventType => {
      const handler = (event) => {
        event.preventDefault();
        event.stopPropagation();
        console.log(`[PasteBlocker] Blocked ${eventType} event`);
        return false;
      };
      
      this.addListener(document, eventType, handler, { capture: true, passive: false });
    });
  }

  /**
   * Block paste events on all input elements
   */
  blockInputPaste() {
    const pasteHandler = (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      console.log('[PasteBlocker] Blocked input paste event');
      return false;
    };
    
    // Block on document level to catch all elements
    this.addListener(document, 'paste', pasteHandler, { capture: true, passive: false });
    
    // Also monitor for dynamically added inputs
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const inputs = node.querySelectorAll ? node.querySelectorAll('input, textarea, [contenteditable]') : [];
            inputs.forEach(input => {
              input.addEventListener('paste', pasteHandler, { capture: true, passive: false });
            });
            
            // If the node itself is an input
            if (node.matches && node.matches('input, textarea, [contenteditable]')) {
              node.addEventListener('paste', pasteHandler, { capture: true, passive: false });
            }
          }
        });
      });
    });
    
    observer.observe(document.body, { childList: true, subtree: true });
    this.mutationObserver = observer;
  }

  /**
   * Apply CSS to hide paste-related UI elements
   */
  applyAntiPasteStyles() {
    if (document.getElementById('anti-paste-styles')) return;
    
    const style = document.createElement('style');
    style.id = 'anti-paste-styles';
    style.textContent = `
      /* Hide all context menus and paste options */
      [role="menu"],
      [role="menuitem"],
      .context-menu,
      .contextmenu,
      .MuiMenu-root,
      .MuiMenuItem-root:has([data-paste]),
      .paste-option,
      [data-testid*="paste"],
      [aria-label*="paste" i],
      [title*="paste" i] {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }
      
      /* Hide browser context menu items containing "paste" */
      [role="menuitem"]:has([aria-label*="paste" i]),
      [role="menuitem"]:has([title*="paste" i]),
      .context-menu-item:contains("Paste"),
      .context-menu-item[data-command="paste"] {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        height: 0 !important;
        width: 0 !important;
        overflow: hidden !important;
      }
      
      /* Disable user selection to prevent copy operations */
      body, body * {
        -webkit-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
        -webkit-touch-callout: none !important;
        -webkit-tap-highlight-color: transparent !important;
      }
      
      /* Allow selection only for input fields that need it */
      input[type="radio"],
      input[type="checkbox"],
      button {
        -webkit-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
      }
      
      /* Hide browser's default context menu */
      html, body {
        -webkit-context-menu: none !important;
        context-menu: none !important;
      }
      
      /* Additional security for Material-UI components */
      .MuiFormControlLabel-root,
      .MuiRadio-root,
      .MuiCheckbox-root {
        -webkit-user-select: none !important;
        -moz-user-select: none !important;
        user-select: none !important;
      }
      
      /* Hide any paste buttons or icons */
      [class*="paste" i],
      [id*="paste" i] {
        display: none !important;
      }
      
      /* Prevent text selection highlighting */
      ::selection {
        background: transparent !important;
      }
      
      ::-moz-selection {
        background: transparent !important;
      }
      
      /* Force hide specific browser paste UI elements */
      .__web-inspector-hide-shortcut__,
      [aria-label="Paste"],
      [title="Paste"],
      [data-action="paste"],
      .paste-action,
      .paste-button,
      .paste-menu-item {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }
      
      /* Additional protection for Chrome/Edge context menu */
      [role="menu"] [role="menuitem"]:nth-child(3),
      [role="menu"] [role="menuitem"][aria-label*="paste"],
      .context-menu .paste,
      .contextmenu .paste {
        display: none !important;
        visibility: hidden !important;
      }
    `;
    
    document.head.appendChild(style);
    console.log('[PasteBlocker] Anti-paste styles applied');
  }

  /**
   * Remove anti-paste styles
   */
  removeAntiPasteStyles() {
    const style = document.getElementById('anti-paste-styles');
    if (style) {
      style.remove();
      console.log('[PasteBlocker] Anti-paste styles removed');
    }
  }

  /**
   * Restore original functions
   */
  restoreOriginalFunctions() {
    if (navigator.clipboard) {
      if (this.originalFunctions.clipboardRead) {
        navigator.clipboard.read = this.originalFunctions.clipboardRead;
      }
      if (this.originalFunctions.clipboardReadText) {
        navigator.clipboard.readText = this.originalFunctions.clipboardReadText;
      }
    }
    
    if (this.originalFunctions.execCommand) {
      document.execCommand = this.originalFunctions.execCommand;
    }
    
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }
    
    this.originalFunctions = {};
  }

  /**
   * Helper method to add event listeners and track them
   */
  addListener(element, event, handler, options = {}) {
    element.addEventListener(event, handler, options);
    this.listeners.push({ element, event, handler, options });
  }

  /**
   * Check if paste blocking is active
   */
  isActivated() {
    return this.isActive;
  }

  /**
   * Force check and reapply all protections
   */
  reinforceProtection() {
    if (!this.isActive) return;
    
    console.log('[PasteBlocker] Reinforcing paste protection');
    
    // Reapply styles if they were removed
    if (!document.getElementById('anti-paste-styles')) {
      this.applyAntiPasteStyles();
    }
    
    // Check if clipboard API is still blocked
    if (navigator.clipboard && navigator.clipboard.read !== this.originalFunctions.clipboardRead) {
      this.blockClipboardAPI();
    }
  }
}

// Create singleton instance
const pasteBlocker = new PasteBlocker();

// Export both the class and singleton instance
export { PasteBlocker };
export default pasteBlocker;
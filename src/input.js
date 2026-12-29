/**
 * Keyboard Input Manager
 * Tracks currently held keys (`isDown`) and one-frame presses (`wasPressed`).
 */
(function () {
  "use strict";

  class InputManager {
    constructor() {
      this.held = new Set();
      this.pressed = new Set();

      this.onKeyDown = this.handleKeyDown.bind(this);
      this.onKeyUp = this.handleKeyUp.bind(this);
      this.onBlur = this.handleBlur.bind(this);

      window.addEventListener("keydown", this.onKeyDown);
      window.addEventListener("keyup", this.onKeyUp);
      window.addEventListener("blur", this.onBlur);
    }

    handleKeyDown(event) {
      const code = event.code;

      // Prevent arrow keys, Space, and Tab from scrolling or losing focus
      if (
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight" ||
        code === "Space" ||
        code === "Tab"
      ) {
        event.preventDefault();
      }

      if (!this.held.has(code)) {
        this.pressed.add(code);
      }
      this.held.add(code);
    }

    handleKeyUp(event) {
      this.held.delete(event.code);
    }

    handleBlur() {
      this.held.clear();
      this.pressed.clear();
    }

    isDown(codes) {
      for (let i = 0; i < codes.length; i += 1) {
        if (this.held.has(codes[i])) return true;
      }
      return false;
    }

    wasPressed(codes) {
      const list = Array.isArray(codes) ? codes : [codes];
      for (let i = 0; i < list.length; i += 1) {
        if (this.pressed.has(list[i])) return true;
      }
      return false;
    }

    endFrame() {
      this.pressed.clear();
    }
  }

  window.EmberGame = window.EmberGame || {};
  window.EmberGame.InputManager = InputManager;
})();

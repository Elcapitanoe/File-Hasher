import { Icons } from "./Icons";

export class ThemeManager {
  private element: HTMLElement;
  private buttons!: NodeListOf<HTMLButtonElement>;
  private currentTheme: "light" | "dark" = "dark";

  constructor() {
    this.element = document.createElement("div");
    this.element.className = "theme-switcher";

    const saved = this.getStoredTheme();
    if (saved) {
      this.currentTheme = saved;
    } else if (window.matchMedia("(prefers-color-scheme: light)").matches) {
      this.currentTheme = "light";
    }

    this.render();
    this.applyTheme(this.currentTheme);
    this.bindEvents();
  }

  private getStoredTheme(): "light" | "dark" | null {
    try {
      const saved = localStorage.getItem("theme");
      return saved === "light" || saved === "dark" ? saved : null;
    } catch {
      return null;
    }
  }

  private render(): void {
    this.element.innerHTML = `
      <div class="controls-group" role="group" aria-label="Color scheme selection">
        <button type="button" class="icon-btn" data-theme="light" title="Light theme" aria-label="Select light theme">
          ${Icons.sun}
        </button>
        <button type="button" class="icon-btn" data-theme="dark" title="Dark theme" aria-label="Select dark theme">
          ${Icons.moon}
        </button>
      </div>
    `;
    this.buttons = this.element.querySelectorAll<HTMLButtonElement>(".icon-btn");
    this.updateUI();
  }

  private bindEvents(): void {
    this.buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const theme = btn.dataset.theme as "light" | "dark";
        this.applyTheme(theme);
      });
    });
  }

  private applyTheme(theme: "light" | "dark"): void {
    this.currentTheme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
    this.updateUI();
  }

  private updateUI(): void {
    this.buttons.forEach((btn) => {
      const matches = btn.dataset.theme === this.currentTheme;
      btn.classList.toggle("active", matches);
      btn.setAttribute("aria-pressed", matches.toString());
    });
  }

  public getElement(): HTMLElement {
    return this.element;
  }
}

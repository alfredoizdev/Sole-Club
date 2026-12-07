import { readFileSync } from "node:fs";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import Footer from "./Footer";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  vi.useRealTimers();
});

describe("Footer", () => {
  it("sets the footer text to 0.8125rem", () => {
    const css = readFileSync("components/Footer.module.css", "utf8");
    expect(css).toMatch(/\.footer \{[^}]*font-size: 0\.8125rem;/);
  });

  it("uses a lighter grey for the footer text than the shared muted color", () => {
    const css = readFileSync("components/Footer.module.css", "utf8");
    expect(css).toMatch(/\.footer \{[^}]*color: #b0afb7;/);
  });

  it("shows the visitor's current year even when the page was prerendered the year before", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2025, 11, 20));
    // Next.js renders the server component once at build time; the browser
    // hydrates that same output (its RSC payload), not a fresh render.
    const prerendered = Footer();
    const container = document.createElement("div");
    container.innerHTML = renderToString(prerendered);
    document.body.appendChild(container);
    expect(container).toHaveTextContent("© 2025 Sole Club. All rights reserved.");

    vi.setSystemTime(new Date(2026, 0, 5));
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, prerendered);
    });

    expect(container).toHaveTextContent("© 2026 Sole Club. All rights reserved.");
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
    act(() => root?.unmount());
    container.remove();
  });
});

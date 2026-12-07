import { readFileSync } from "node:fs";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { usePathname } from "next/navigation";
import { CartProvider } from "./CartProvider";
import Header from "./Header";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));

function renderHeader(pathname: string) {
  vi.mocked(usePathname).mockReturnValue(pathname);
  render(
    <CartProvider>
      <Header />
    </CartProvider>,
  );
  return within(screen.getByRole("navigation", { name: "Main" }));
}

describe("header menu", () => {
  it("shows New drops, Men and Women between the logo and the cart", () => {
    const nav = renderHeader("/");
    const links = nav.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["New drops", "Men", "Women"]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/new-drops", "/men", "/women"]);
    links.forEach((link) => expect(link).not.toHaveClass("active"));

    const [brand, , menu, cart] = Array.from(screen.getByRole("banner").children);
    expect(brand).toHaveTextContent("Sole Club");
    expect(menu).toHaveAccessibleName("Main");
    expect(cart).toHaveAccessibleName(/open cart/i);
  });

  it.each([
    ["/new-drops", "New drops"],
    ["/men", "Men"],
    ["/women", "Women"],
  ])("marks only the link for %s as the current page", (pathname, label) => {
    const nav = renderHeader(pathname);
    nav.getAllByRole("link").forEach((link) => {
      const isCurrent = link.textContent === label;
      expect(link).toHaveClass("navLink");
      expect(link.classList.contains("active")).toBe(isCurrent);
      expect(link.getAttribute("aria-current")).toBe(isCurrent ? "page" : null);
    });
  });

  it("colors the current link with the store red", () => {
    const css = readFileSync("components/Header.module.css", "utf8");
    expect(css).toMatch(/\.navLink\.active \{[^}]*color: var\(--red\);/);
    expect(readFileSync("app/globals.css", "utf8")).toMatch(/--red: #e10600;/);
    expect(css).toMatch(/\.header \{[^}]*grid-template-columns: 1fr auto 1fr;/);
  });

  it("swaps the links for the burger button only on narrow screens", () => {
    const css = readFileSync("components/Header.module.css", "utf8");
    const [wide, narrow] = css.split("@media (max-width: 640px)");
    expect(wide).toMatch(/\.menuButton \{\s*display: none;/);
    expect(narrow).toMatch(/\.menuButton \{[^}]*display: grid;/);
    expect(narrow).toMatch(/\.nav \{[^}]*display: none;/);
    expect(narrow).toMatch(/\.nav\.navOpen \{[^}]*display: flex;/);
  });

  it("opens and closes the menu with the burger button", async () => {
    const user = userEvent.setup();
    renderHeader("/");
    const nav = screen.getByRole("navigation", { name: "Main" });
    const button = screen.getByRole("button", { name: "Open menu" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveAttribute("aria-controls", nav.id);
    expect(nav).not.toHaveClass("navOpen");

    await user.click(button);
    expect(button).toHaveAccessibleName("Close menu");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(nav).toHaveClass("navOpen");

    await user.click(button);
    expect(button).toHaveAccessibleName("Open menu");
    expect(nav).not.toHaveClass("navOpen");
  });

  it.each(["New drops", "Men", "Women"])("closes the menu when %s is tapped", async (label) => {
    const user = userEvent.setup();
    const nav = renderHeader("/");
    await user.click(screen.getByRole("button", { name: "Open menu" }));

    const link = nav.getByRole("link", { name: label });
    // jsdom cannot load another page.
    link.addEventListener("click", (event) => event.preventDefault());
    await user.click(link);
    expect(screen.getByRole("navigation", { name: "Main" })).not.toHaveClass("navOpen");
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
  });

  it("can be used with the keyboard alone", async () => {
    const user = userEvent.setup();
    const nav = renderHeader("/");
    await user.tab();
    await user.tab();
    const button = screen.getByRole("button", { name: "Open menu" });
    expect(button).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(button).toHaveAccessibleName("Close menu");
    await user.tab();
    expect(nav.getByRole("link", { name: "New drops" })).toHaveFocus();

    await user.tab({ shift: true });
    await user.keyboard(" ");
    expect(button).toHaveAccessibleName("Open menu");
  });

  it("closes the menu when keyboard focus moves past the last link", async () => {
    const user = userEvent.setup();
    const nav = renderHeader("/");
    const button = screen.getByRole("button", { name: "Open menu" });
    await user.click(button);

    await user.tab();
    await user.tab();
    await user.tab();
    expect(nav.getByRole("link", { name: "Women" })).toHaveFocus();
    expect(button).toHaveAttribute("aria-expanded", "true");

    await user.tab();
    expect(screen.getByRole("button", { name: /open cart/i })).toHaveFocus();
    expect(button).toHaveAttribute("aria-expanded", "false");
  });
});

import { readFileSync } from "node:fs";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { formatPrice, products } from "@/lib/products";
import HomePage from "./page";

function setup() {
  const user = userEvent.setup();
  render(<HomePage />);
  const tiles = within(screen.getByRole("region", { name: "Products" })).getAllByRole("listitem");
  const cartCount = () => screen.getByTestId("cart-count").textContent;
  const dialog = () => screen.getByRole("dialog", { name: "Your cart", hidden: true });
  return { user, tiles, cartCount, dialog };
}

describe("home page", () => {
  it("shows the store name and a cart icon starting at zero", () => {
    const { cartCount } = setup();
    expect(screen.getByRole("banner")).toHaveTextContent("Sole Club");
    expect(screen.getByRole("button", { name: /open cart, 0 items/i })).toBeInTheDocument();
    expect(cartCount()).toBe("0");
  });

  it("shows the banner with a floating sneaker, headline, Shop now link, and the footer with the current year", () => {
    setup();
    expect(screen.getByRole("heading", { level: 1, name: "Fresh pairs every week" })).toBeInTheDocument();
    const sneaker = screen.getByTestId("banner-sneaker");
    expect(sneaker).toHaveClass("sneaker");
    expect(within(sneaker).getByRole("img", { name: "Volt Air Glide" })).toBeInTheDocument();
    const shopNow = screen.getByRole("link", { name: "Shop now" });
    expect(shopNow).toHaveAttribute("href", "#products");
    expect(shopNow).toHaveClass("cta");
    expect(screen.getByRole("region", { name: "Products" })).toHaveAttribute("id", "products");
    expect(screen.getByRole("contentinfo")).toHaveTextContent(
      `© ${new Date().getFullYear()} Sole Club. All rights reserved.`,
    );
  });

  it("tilts the sneaker as it floats and gives the Shop now button a white outline on a transparent background", () => {
    const css = readFileSync("components/Banner.module.css", "utf8");
    const float = css.slice(css.indexOf("@keyframes float"));
    expect(float).toMatch(/translateY\(0\) rotate\(-3deg\)/);
    expect(float).toMatch(/translateY\(-18px\) rotate\(3deg\)/);
    const cta = css.match(/\.cta \{([^}]*)\}/)?.[1] ?? "";
    expect(cta).toMatch(/border: 3px solid #fff;/);
    expect(cta).toMatch(/background: transparent;/);
    expect(cta).toMatch(/color: #fff;/);
  });

  it("shows the New drops label above the headline in white", () => {
    setup();
    const banner = screen.getByRole("heading", { level: 1 }).closest("section")!;
    expect(within(banner).getByText("New drops")).toHaveClass("eyebrow");
    expect(readFileSync("components/Banner.module.css", "utf8")).toMatch(
      /\.eyebrow \{[^}]*color: #fff;/,
    );
  });

  it("stretches the banner across the full page width while the products stay centered", () => {
    setup();
    const banner = screen.getByRole("heading", { level: 1 }).closest("section")!;
    expect(banner.parentElement).toHaveClass("main");
    expect(screen.getByRole("region", { name: "Products" }).parentElement).toHaveClass("content");
    const pageCss = readFileSync("app/page.module.css", "utf8");
    expect(pageCss).toMatch(/\.main \{(?![^}]*max-width)[^}]*\}/);
    expect(pageCss).toMatch(/\.content \{[^}]*max-width: 1280px;/);
    expect(readFileSync("components/Banner.module.css", "utf8")).toMatch(
      /\.banner \{[^}]*padding: [^;]*var\(--page-pad\)/,
    );
    expect(readFileSync("components/Banner.module.css", "utf8")).toMatch(
      /\.sneaker \{[^}]*width: min\(100%, 504px\);/,
    );
  });

  it("shows six tiles with photo, name, price and an Add to cart button, the first one featured", () => {
    const { tiles } = setup();
    expect(tiles).toHaveLength(6);
    tiles.forEach((tile, index) => {
      const product = products[index];
      expect(within(tile).getByRole("img", { name: product.name })).toBeInTheDocument();
      expect(within(tile).getByRole("heading", { name: product.name })).toBeInTheDocument();
      expect(within(tile).getByText(formatPrice(product.price))).toBeInTheDocument();
      expect(within(tile).getByRole("button", { name: "Add to cart" })).toBeInTheDocument();
    });
    expect(tiles[0]).toHaveClass("featured");
    tiles.slice(1).forEach((tile) => expect(tile).not.toHaveClass("featured"));
  });

  it("shows the Shop now button text at 1.125rem", () => {
    const cta = readFileSync("components/Banner.module.css", "utf8").match(/\.cta \{([^}]*)\}/)?.[1] ?? "";
    expect(cta).toMatch(/font-size: 1\.125rem;/);
  });

  it("shows the product tile price bold at 1.05rem", () => {
    const css = readFileSync("components/ProductTile.module.css", "utf8");
    expect(css).toMatch(/\.price \{[^}]*font-size: 1\.05rem;[^}]*font-weight: 700;/);
  });

  it("gives the Add to cart button a green background with black text", () => {
    const css = readFileSync("components/ProductTile.module.css", "utf8");
    const add = css.match(/\.add \{([^}]*)\}/)?.[1] ?? "";
    expect(add).toMatch(/background: #22c55e;/);
    expect(add).toMatch(/color: #000;/);
  });

  it("raises the menu cart count when Add to cart is clicked", async () => {
    const { user, tiles, cartCount } = setup();
    await user.click(within(tiles[0]).getByRole("button", { name: "Add to cart" }));
    expect(cartCount()).toBe("1");
    await user.click(within(tiles[0]).getByRole("button", { name: "Add to cart" }));
    await user.click(within(tiles[3]).getByRole("button", { name: "Add to cart" }));
    expect(cartCount()).toBe("3");
    expect(screen.getByRole("button", { name: /open cart, 3 items/i })).toBeInTheDocument();
  });

  it("shows 9+ on the menu cart count once the cart has more than 9 items", async () => {
    const { user, tiles, cartCount } = setup();
    const addToCart = within(tiles[0]).getByRole("button", { name: "Add to cart" });
    for (let i = 0; i < 9; i++) await user.click(addToCart);
    expect(cartCount()).toBe("9");
    await user.click(addToCart);
    expect(cartCount()).toBe("9+");
    expect(screen.getByRole("button", { name: /open cart, 10 items/i })).toBeInTheDocument();
  });

  it("fills a tile's heart when saved as a favorite and empties it when clicked again", async () => {
    const { user, tiles } = setup();
    const [a, b] = products;
    const heart = within(tiles[0]).getByRole("button", { name: `Save ${a.name} to favorites` });
    const otherHeart = within(tiles[1]).getByRole("button", { name: `Save ${b.name} to favorites` });
    const fill = () => heart.querySelector("path")!.getAttribute("fill");
    expect(heart).toHaveAttribute("aria-pressed", "false");
    expect(fill()).toBe("none");

    await user.click(heart);
    expect(heart).toHaveAttribute("aria-pressed", "true");
    expect(heart).toHaveClass("saved");
    expect(fill()).toBe("currentColor");
    expect(otherHeart).toHaveAttribute("aria-pressed", "false");

    await user.click(heart);
    expect(heart).toHaveAttribute("aria-pressed", "false");
    expect(heart).not.toHaveClass("saved");
    expect(fill()).toBe("none");
  });

  it("opens the cart panel with the added items, their total, and removes items", async () => {
    const { user, tiles, cartCount, dialog } = setup();
    const [a, , , d] = products;
    await user.click(within(tiles[0]).getByRole("button", { name: "Add to cart" }));
    await user.click(within(tiles[0]).getByRole("button", { name: "Add to cart" }));
    await user.click(within(tiles[3]).getByRole("button", { name: "Add to cart" }));

    await user.click(screen.getByRole("button", { name: /open cart/i }));
    const panel = within(dialog());
    expect(panel.getByRole("img", { name: a.name })).toBeInTheDocument();
    expect(panel.getByText(a.name)).toBeInTheDocument();
    expect(panel.getByText(d.name)).toBeInTheDocument();
    expect(panel.getByTestId("cart-total")).toHaveTextContent(formatPrice(a.price * 2 + d.price));

    await user.click(panel.getByRole("button", { name: `Remove ${a.name}` }));
    expect(panel.queryByText(a.name)).not.toBeInTheDocument();
    expect(panel.getByTestId("cart-total")).toHaveTextContent(formatPrice(d.price));
    expect(cartCount()).toBe("1");
  });

  it("raises and lowers an item's quantity in the cart panel, removing it when lowered from 1", async () => {
    const { user, tiles, cartCount, dialog } = setup();
    const [a] = products;
    await user.click(within(tiles[0]).getByRole("button", { name: "Add to cart" }));
    await user.click(screen.getByRole("button", { name: /open cart/i }));
    const panel = within(dialog());
    const quantity = () => panel.getByTestId(`quantity-${a.id}`).textContent;
    expect(quantity()).toBe("1");

    await user.click(panel.getByRole("button", { name: `Increase ${a.name} quantity` }));
    expect(quantity()).toBe("2");
    expect(panel.getByTestId("cart-total")).toHaveTextContent(formatPrice(a.price * 2));
    expect(cartCount()).toBe("2");

    await user.click(panel.getByRole("button", { name: `Decrease ${a.name} quantity` }));
    expect(quantity()).toBe("1");
    expect(cartCount()).toBe("1");

    await user.click(panel.getByRole("button", { name: `Decrease ${a.name} quantity` }));
    expect(panel.queryByText(a.name)).not.toBeInTheDocument();
    expect(panel.getByText("Your cart is empty.")).toBeInTheDocument();
    expect(cartCount()).toBe("0");
  });

  it("shows Clear cart only when the cart has items and empties it when clicked", async () => {
    const { user, tiles, cartCount, dialog } = setup();
    await user.click(screen.getByRole("button", { name: /open cart/i }));
    expect(within(dialog()).queryByRole("button", { name: "Clear cart" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close cart" }));

    await user.click(within(tiles[0]).getByRole("button", { name: "Add to cart" }));
    await user.click(within(tiles[3]).getByRole("button", { name: "Add to cart" }));
    await user.click(screen.getByRole("button", { name: /open cart/i }));
    const panel = within(dialog());
    await user.click(panel.getByRole("button", { name: "Clear cart" }));

    expect(panel.getByText("Your cart is empty.")).toBeInTheDocument();
    expect(panel.queryByRole("button", { name: "Clear cart" })).not.toBeInTheDocument();
    expect(panel.getByTestId("cart-total")).toHaveTextContent(formatPrice(0));
    expect(cartCount()).toBe("0");
  });

  it("closes the cart panel with the X button or by clicking outside", async () => {
    const { user, dialog } = setup();
    const root = () => dialog().parentElement!;
    expect(root()).toHaveAttribute("inert");

    await user.click(screen.getByRole("button", { name: /open cart/i }));
    expect(root()).not.toHaveAttribute("inert");
    expect(within(dialog()).getByText("Your cart is empty.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close cart" }));
    expect(root()).toHaveAttribute("inert");

    await user.click(screen.getByRole("button", { name: /open cart/i }));
    await user.click(screen.getByTestId("cart-backdrop"));
    expect(root()).toHaveAttribute("inert");
  });
});

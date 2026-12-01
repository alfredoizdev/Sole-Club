"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { formatPrice } from "@/lib/products";
import { useCart } from "./CartProvider";
import styles from "./CartPanel.module.css";

export default function CartPanel() {
  const { lines, total, isOpen, close, add, decrease, remove, clear } = useCart();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const handleClear = () => {
    clear();
    // The Clear cart button unmounts once the cart is empty; keep focus inside the dialog.
    closeButtonRef.current?.focus();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, close]);

  return (
    <div className={isOpen ? `${styles.root} ${styles.open}` : styles.root} inert={!isOpen}>
      <div className={styles.backdrop} onClick={close} data-testid="cart-backdrop" />
      <aside className={styles.panel} role="dialog" aria-modal="true" aria-label="Your cart">
        <div className={styles.head}>
          <h2 className={styles.title}>Your cart</h2>
          <button ref={closeButtonRef} type="button" className={styles.close} onClick={close} aria-label="Close cart">
            ×
          </button>
        </div>

        {lines.length === 0 ? (
          <p className={styles.empty}>Your cart is empty.</p>
        ) : (
          <ul className={styles.list}>
            {lines.map(({ product, quantity }) => (
              <li key={product.id} className={styles.item}>
                <div className={styles.thumb}>
                  <Image src={product.image} alt={product.name} fill sizes="72px" className={styles.thumbImage} />
                </div>
                <div className={styles.details}>
                  <p className={styles.name}>{product.name}</p>
                  <p className={styles.price}>{formatPrice(product.price)}</p>
                  <div className={styles.stepper}>
                    <button
                      type="button"
                      className={styles.step}
                      onClick={(event) => {
                        if (quantity === 1) {
                          // The item is about to unmount; keep focus inside the dialog.
                          const item = event.currentTarget.closest("li");
                          const neighbor = item?.nextElementSibling ?? item?.previousElementSibling;
                          const target =
                            neighbor?.querySelector<HTMLButtonElement>("button") ??
                            event.currentTarget
                              .closest('[role="dialog"]')
                              ?.querySelector<HTMLButtonElement>("button");
                          target?.focus();
                        }
                        decrease(product.id);
                      }}
                      aria-label={`Decrease ${product.name} quantity`}
                    >
                      −
                    </button>
                    <span className={styles.qty} data-testid={`quantity-${product.id}`}>
                      {quantity}
                    </span>
                    <button
                      type="button"
                      className={styles.step}
                      onClick={() => add(product)}
                      aria-label={`Increase ${product.name} quantity`}
                    >
                      +
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.remove}
                  onClick={() => remove(product.id)}
                  aria-label={`Remove ${product.name}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        {lines.length > 0 && (
          <button type="button" className={`${styles.remove} ${styles.clear}`} onClick={handleClear}>
            Clear cart
          </button>
        )}

        <div className={styles.footer}>
          <span>Total</span>
          <strong data-testid="cart-total">{formatPrice(total)}</strong>
        </div>
      </aside>
    </div>
  );
}

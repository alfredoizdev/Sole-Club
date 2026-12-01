"use client";

import Image from "next/image";
import { formatPrice, type Product } from "@/lib/products";
import { useCart } from "./CartProvider";
import { useFavorites } from "./FavoritesProvider";
import styles from "./ProductTile.module.css";

type Props = { product: Product; featured?: boolean };

export default function ProductTile({ product, featured = false }: Props) {
  const { add } = useCart();
  const { isFavorite, toggle } = useFavorites();
  const saved = isFavorite(product.id);

  return (
    <li className={featured ? `${styles.tile} ${styles.featured}` : styles.tile}>
      <Image
        src={product.image}
        alt={product.name}
        fill
        priority={featured}
        sizes={featured ? "(max-width: 900px) 100vw, 66vw" : "(max-width: 560px) 100vw, (max-width: 900px) 50vw, 33vw"}
        className={styles.photo}
      />
      <button
        type="button"
        className={saved ? `${styles.favorite} ${styles.saved}` : styles.favorite}
        onClick={() => toggle(product.id)}
        aria-label={`Save ${product.name} to favorites`}
        aria-pressed={saved}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20Z"
            fill={saved ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <div className={styles.info}>
        <div>
          <h2 className={styles.name}>{product.name}</h2>
          <p className={styles.price}>{formatPrice(product.price)}</p>
        </div>
        <button
          type="button"
          className={styles.add}
          onClick={() => add(product)}
        >
          Add to cart
        </button>
      </div>
    </li>
  );
}

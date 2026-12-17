import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { space, useColors } from "@/lib/app-settings";
import { useMoney } from "@/lib/currency";
import { imageUrl, isDiscounted } from "@/lib/format";
import type { ProductCardData } from "@/lib/queries";
import { useCardStyle } from "@/lib/theme-style";
import { useWishlistEnabled, wishlistItem } from "@/lib/wishlist";
import { Text } from "./text";
import { WishlistButton } from "./wishlist-button";

// Adapted from Seeaash's product card; colours come from the merchant's design. Pictures are
// 3:4 portrait as in Seeaash, or square, with the corners, border or shadow and name case the
// design chooses (lib/theme-style.ts).
export function ProductCard({
  product,
  width,
  showPrice = true,
}: {
  product: ProductCardData;
  width: number;
  showPrice?: boolean;
}) {
  const colors = useColors();
  const look = useCardStyle();
  const pictureWidth = width - look.inset;
  const money = useMoney();
  const wishlist = useWishlistEnabled();
  const price = product.priceRange.minVariantPrice;
  const compareAt = product.compareAtPriceRange.minVariantPrice;
  const variesInPrice = price.amount !== product.priceRange.maxVariantPrice.amount;
  const onSale = isDiscounted(price, compareAt);

  return (
    // The heart sits beside the card's link, not inside it, so screen readers reach both.
    <View style={[{ width }, look.card]}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={product.title}
        onPress={() => router.push(`/products/${product.handle}`)}
      >
        <View
          style={[
            styles.image,
            {
              width: pictureWidth,
              height: pictureWidth / look.ratio,
              backgroundColor: look.placeholder,
            },
            // In a card, the picture rounds the card's top corners (a shadow card can't clip).
            look.card
              ? { borderTopLeftRadius: look.radius, borderTopRightRadius: look.radius }
              : { borderRadius: look.radius },
          ]}
        >
          <Image
            source={imageUrl(product.featuredImage?.url, width * 2)}
            alt={product.featuredImage?.altText ?? product.title}
            contentFit="cover"
            transition={200}
            style={StyleSheet.absoluteFill}
          />
          {!product.availableForSale && (
            <View style={[styles.badge, { backgroundColor: colors.background }]}>
              <Text style={[styles.badgeText, { color: colors.text }]}>Sold out</Text>
            </View>
          )}
        </View>
        <View style={[styles.info, look.card && styles.cardInfo]}>
          <Text
            style={[styles.title, look.capitals && styles.capitals, { color: colors.text }]}
            numberOfLines={2}
          >
            {product.title}
          </Text>
          {showPrice && (
            <View style={styles.priceRow}>
              <Text style={[styles.price, { color: onSale ? colors.accent : colors.text }]}>
                {variesInPrice ? "From " : ""}
                {money.format(price)}
              </Text>
              {onSale && (
                <Text style={[styles.compareAt, { color: colors.text }]}>
                  {money.format(compareAt)}
                </Text>
              )}
            </View>
          )}
        </View>
      </Pressable>
      {wishlist && <WishlistButton item={wishlistItem(product)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  image: { overflow: "hidden" },
  info: { paddingTop: space.sm, gap: space.xs },
  cardInfo: { paddingHorizontal: space.sm, paddingBottom: space.sm },
  title: { fontSize: 13, lineHeight: 17 },
  capitals: { fontSize: 12, lineHeight: 16, letterSpacing: 0.6, textTransform: "uppercase" },
  priceRow: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: 6 },
  price: { fontSize: 13, fontWeight: "500" },
  compareAt: { fontSize: 12, opacity: 0.55, textDecorationLine: "line-through" },
  badge: { position: "absolute", left: 0, bottom: 0, paddingHorizontal: space.sm, paddingVertical: 3 },
  badgeText: { fontSize: 10, letterSpacing: 1, textTransform: "uppercase" },
});

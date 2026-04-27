import ProductDetail from "./ProductDetail";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function getProduct(id) {
  try {
    const res = await fetch(`${API_URL}/api/products/${id}`, { cache: "no-store" });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const product = await getProduct(params.id);

  if (!product) {
    return { title: "Product Not Found" };
  }

  const price = Number(product.BasePrice).toLocaleString("en-IN");
  const description = product.Description
    ? product.Description.slice(0, 160)
    : `Buy ${product.Name} at ₹${price} on Apna Store. ${product.Category} for ${product.Gender || "Everyone"}.`;

  return {
    title: product.Name,
    description,
    openGraph: {
      title: `${product.Name} — ₹${price}`,
      description,
      images: product.ThumbnailURL ? [{ url: product.ThumbnailURL, alt: product.Name }] : [],
      type: "website",
      siteName: "Apna Store",
      locale: "en_IN",
    },
  };
}

export default function ProductPage() {
  return <ProductDetail />;
}

import { Helmet } from "react-helmet-async";

const SITE_URL = "https://storekey.eu";
const DEFAULT_IMAGE = `${SITE_URL}/og-image.jpg`;

type SeoProps = {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  /** Absolute or root-relative image used for social previews. */
  image?: string;
  imageAlt?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
};

/**
 * Per-route head metadata: title, description, canonical, Open Graph,
 * Twitter card and optional JSON-LD structured data.
 */
export default function Seo({
  title,
  description,
  path,
  noindex,
  image,
  imageAlt,
  jsonLd,
}: SeoProps) {
  const url = `${SITE_URL}${path}`;
  const imageUrl = !image
    ? DEFAULT_IMAGE
    : image.startsWith("http")
      ? image
      : `${SITE_URL}${image}`;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {noindex ? <meta name="robots" content="noindex, nofollow" /> : null}

      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:alt" content={imageAlt ?? title} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />


      {jsonLd ? (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      ) : null}
    </Helmet>
  );
}

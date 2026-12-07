import { useEffect } from "react";

const defaultSeo = {
  title: "Ozone Enterprises",
  description:
    "Ozone Enterprises delivers premium mosquito nets, UPVC systems, balcony screens, window blinds, and fitment services from Tirupathur, Tamil Nadu.",
  keywords:
    "Ozone Enterprises, mosquito nets, UPVC systems, balcony screens, window blinds, fitment solutions, installation, maintenance",
  image: "/logo1.jpeg",
};

function updateMeta(attrName, attrValue, content, attrType = "name") {
  const selector = `${attrType}='${attrName}'`;
  let element = document.head.querySelector(`meta[${selector}]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attrType, attrName);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

function updateLink(rel, href) {
  let element = document.head.querySelector(`link[rel='${rel}']`);
  if (!element) {
    element = document.createElement("link");
    element.setAttribute("rel", rel);
    document.head.appendChild(element);
  }
  element.setAttribute("href", href);
}

function getCleanPath(pathname) {
  if (!pathname) return "/";
  const cleaned = pathname.replace(/\/+$|\/+(?=\?)/, "");
  return cleaned === "" ? "/" : cleaned;
}

export default function Seo({
  title,
  description,
  keywords,
  image,
  type = "website",
  url,
  noindex = false,
}) {
  useEffect(() => {
    const baseTitle = defaultSeo.title;
    const pageTitle = title ? `${title} | ${baseTitle}` : baseTitle;
    document.title = pageTitle;

    const origin = window.location.origin;
    const pathName = getCleanPath(window.location.pathname);
    const canonicalUrl = url || `${origin}${pathName}`;
    const imageUrl = image ? `${origin}${image}` : `${origin}${defaultSeo.image}`;
    const metaDescription = description || defaultSeo.description;
    const metaKeywords = keywords || defaultSeo.keywords;

    updateMeta("description", null, metaDescription);
    updateMeta("keywords", null, metaKeywords);
    updateMeta("og:title", null, pageTitle, "property");
    updateMeta("og:description", null, metaDescription, "property");
    updateMeta("og:image", null, imageUrl, "property");
    updateMeta("og:type", null, type, "property");
    updateMeta("og:url", null, canonicalUrl, "property");
    updateMeta("og:site_name", null, baseTitle, "property");
    updateMeta("twitter:card", null, "summary_large_image");
    updateMeta("twitter:title", null, pageTitle);
    updateMeta("twitter:description", null, metaDescription);
    updateMeta("twitter:image", null, imageUrl);
    updateMeta("theme-color", null, "#0c5940");
    updateLink("canonical", canonicalUrl);

    if (noindex) {
      updateMeta("robots", null, "noindex,nofollow");
    }
  }, [title, description, keywords, image, type, url, noindex]);

  return null;
}

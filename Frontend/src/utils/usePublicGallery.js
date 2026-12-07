import { useEffect, useState } from "react";
import api from "../api";

export default function usePublicGallery() {
  const [gallery, setGallery] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      search: "",
      category: "All",
      featured: "All",
      status: "All",
    });

    api.get(`/api/gallery?${params.toString()}`, { auth: false })
      .then(({ data }) => {
        if (!Array.isArray(data?.gallery)) {
          throw new Error("The gallery API returned an invalid response.");
        }
        if (active) setGallery(data.gallery);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { gallery, loading, error };
}

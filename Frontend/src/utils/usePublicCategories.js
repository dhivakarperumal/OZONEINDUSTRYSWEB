import { useEffect, useState } from "react";
import api from "../api";

export default function usePublicCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      search: "",
      status: "All",
      parentId: "All",
    });

    api.get(`/api/categories?${params.toString()}`, { auth: false })
      .then(({ data }) => {
        if (!Array.isArray(data?.categories)) {
          throw new Error("The categories API returned an invalid response.");
        }
        if (active) setCategories(data.categories);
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

  return { categories, loading, error };
}

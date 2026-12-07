import { useEffect, useState } from "react";
import api from "../api";

export default function usePublicServices() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api.get("/api/services")
      .then(({ data }) => {
        if (!Array.isArray(data?.services)) {
          throw new Error("The services API returned an invalid response.");
        }
        if (active) setServices(data.services);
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

  return { services, loading, error };
}

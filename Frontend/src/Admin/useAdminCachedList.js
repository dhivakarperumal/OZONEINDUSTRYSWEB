import { useCallback, useEffect, useRef, useState } from "react";

function readCachedList(cacheKey, initialData) {
  try {
    const cachedData = sessionStorage.getItem(cacheKey);
    if (!cachedData) return initialData;

    const parsedData = JSON.parse(cachedData);
    return Array.isArray(parsedData) ? parsedData : initialData;
  } catch (error) {
    console.error(`Unable to read cached admin list "${cacheKey}":`, error);
    return initialData;
  }
}

export default function useAdminCachedList(cacheKey, loadList, initialData = []) {
  const [data, setData] = useState(() => readCachedList(cacheKey, initialData));
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const loadListRef = useRef(loadList);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const nextData = await loadListRef.current();
      setData(nextData);
      return nextData;
    } catch (loadError) {
      setError(loadError);
      throw loadError;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadListRef.current = loadList;
  }, [loadList]);

  useEffect(() => {
    void Promise.resolve().then(refresh).catch(() => {});
  }, [cacheKey, refresh]);

  useEffect(() => {
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify(data));
    } catch (storageError) {
      console.error(`Unable to cache admin list "${cacheKey}":`, storageError);
    }
  }, [cacheKey, data]);

  return { data, setData, loading, refreshing, refresh, error };
}

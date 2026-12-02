import { useState, useEffect } from "react";
import { authFetch } from "../services/authService";

export default function useFetch(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!url) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    authFetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Error fetching data: ${response.status}`);
        }
        return response.json();
      })
      .then((json) => {
        setData(json);
        setError(null);
      })
      .catch((error) => {
        console.error("Fetch failed:", error);
        setError(error.message);
        setData(null);
      })
      .finally(() => setLoading(false));
  }, [url]);

  return [data, loading, error];
}

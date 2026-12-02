import { useState, useRef } from "react";
import useOutsideClick from "./useOutsideClick";

// Reads a saved sort value, falling back to the default when missing or unreadable
const readStored = (key, fallback) => {
  if (!key) return fallback;
  try {
    return localStorage.getItem(key) || fallback;
  } catch (e) {
    console.error(`Failed to read "${key}" from localStorage:`, e);
    return fallback;
  }
};

// Manages sort field, sort direction ("asc" | "desc"), localStorage persistence, and dropdown open state
export default function useSortControl({
  storageKey = null,
  defaultSortBy = "name",
  defaultSortOrder = "asc",
} = {}) {
  const orderStorageKey = storageKey ? `${storageKey}_order` : null;

  const [sortBy, setSortBy] = useState(() => readStored(storageKey, defaultSortBy));
  const [sortOrder, setSortOrder] = useState(() => readStored(orderStorageKey, defaultSortOrder));

  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef(null);

  useOutsideClick(sortRef, () => setIsSortOpen(false), isSortOpen);

  // Saves the selected sort field and order to localStorage
  const persistSort = (nextField, nextOrder) => {
    try {
      if (storageKey && nextField) localStorage.setItem(storageKey, nextField);
      if (orderStorageKey && nextOrder) {
        localStorage.setItem(orderStorageKey, nextOrder);
      }
    } catch (e) {
      console.error("Failed to save sort choice:", e);
    }
  };

  // Selects a sort field (toggling direction if clicking the already-active field)
  const handleSelectSort = (field, preferredOrder = null) => {
    const defaultOrder = field === "date" ? "desc" : "asc";
    const toggledOrder = sortOrder === "asc" ? "desc" : "asc";
    const nextOrder = preferredOrder || (sortBy === field ? toggledOrder : defaultOrder);

    setSortBy(field);
    setSortOrder(nextOrder);
    setIsSortOpen(false);
    persistSort(field, nextOrder);
  };

  // Explicitly sets ascending or descending sort order without changing the active sort field
  const handleSelectOrder = (order) => {
    setSortOrder(order);
    setIsSortOpen(false);
    persistSort(sortBy, order);
  };

  return {
    sortBy,
    sortOrder,
    isSortOpen,
    setIsSortOpen,
    sortRef,
    handleSelectSort,
    handleSelectOrder,
  };
}

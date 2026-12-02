import { useState, useCallback } from "react";
import useOutsideClick from "./useOutsideClick";

// Manages keyed popover open state, outside-click dismissal, and automatic drop-up viewport positioning
export default function useSmartPopover(
  dataAttribute = "data-dropdown-key",
  estimatedHeight = 210
) {
  const [openKey, setOpenKey] = useState(null);
  const [isDropUp, setIsDropUp] = useState(false);

  // Close active popover when clicking anywhere outside its matching data-attribute container
  useOutsideClick(
    openKey ? `[${dataAttribute}="${openKey}"]` : null,
    () => setOpenKey(null),
    Boolean(openKey)
  );

  // Toggles a popover by key and flips it upward if there isn't enough room below the trigger
  const togglePopover = useCallback(
    (e, key) => {
      e?.stopPropagation();
      if (openKey === key) return setOpenKey(null);
      const rect = e?.currentTarget?.getBoundingClientRect();
      const spaceBelow = rect ? window.innerHeight - rect.bottom : Infinity;
      setIsDropUp(spaceBelow < estimatedHeight && rect.top > spaceBelow);
      setOpenKey(key);
    },
    [openKey, estimatedHeight]
  );

  const closePopover = useCallback(() => setOpenKey(null), []);

  return { openKey, isDropUp, togglePopover, closePopover };
}

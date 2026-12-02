import { useState, useEffect } from "react";
import { authFetch } from "../services/authService";

const API_URL = import.meta.env.VITE_API_URL || "";

// Strips apostrophes, smart quotes, diacritics, and punctuation so "roved" matches "Ro'ved"
const normalizeSearchText = (str = "") =>
  String(str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’`"\-_.,/\\()[\]]/g, "");

const SEARCH_MODES = {
  studio: { placeholder: "Search active rack modules by name or brand...", dataKey: "activeRack" },
  patches: { placeholder: "Search saved patches by name, creator, module, or brand...", dataKey: "savedPatches" },
  vault: { placeholder: "Search Patch Vault by patch, creator, module, or brand...", dataKey: "publicPatches" },
  global: { placeholder: "Search module database (e.g., Beads, Mutable Instruments)...", dataKey: "allModules" },
};

// Resolves the active search mode, input placeholder, and route flags from the current URL pathname
export function getSearchModeConfig(pathname = "") {
  const isPatchStudio = pathname.includes("/patch-studio");
  const isSavedPatches = pathname.includes("/saved-patches");
  const isPatchVault = pathname.includes("/patch-vault");
  const searchContext = isPatchStudio ? "studio" : isSavedPatches ? "patches" : isPatchVault ? "vault" : "global";

  return {
    searchContext,
    placeholder: SEARCH_MODES[searchContext].placeholder,
    isPatchStudio,
    isSavedPatches,
    isPatchVault,
    isRackManager: searchContext === "global",
    isPatchSearch: isSavedPatches || isPatchVault,
  };
}

// Every query word must appear in the searchable text (raw or normalized)
const matchesTokens = (text, tokens) => {
  const lower = text.toLowerCase();
  const normalized = normalizeSearchText(lower);
  return tokens.every(({ raw, norm }) => lower.includes(raw) || (norm && normalized.includes(norm)));
};

const moduleText = (m) => `${m.brand || m.manufacturer || ""} ${m.name || ""} ${m.type || ""}`;

const patchText = (p) => {
  const modules = Array.isArray(p.patchRack) ? p.patchRack : [];
  const author = p.author || "";
  const names = modules.map((m) => m.name || "").join(" ");
  const brands = modules.map((m) => m.brand || m.manufacturer || "").join(" ");
  return `${p.name || ""} ${author} @${author} ${names} ${brands} ${p.bpm ? `${p.bpm} bpm` : ""}`;
};

// Runs debounced search across the backend /api/modules SQL LIKE endpoint or local studio/patch lists
export default function useSearch(query, searchContext, data, typeFilter = "") {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmedQuery = query.trim();
    const trimmedType = typeFilter.trim();
    const isGlobalCatalog = searchContext === "global";

    if (!trimmedQuery && !(isGlobalCatalog && trimmedType)) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const filterLocally = () => {
      const items = data[SEARCH_MODES[searchContext]?.dataKey] || [];
      const typeFiltered =
        isGlobalCatalog && trimmedType
          ? items.filter(
              (m) =>
                String(m.type || "").toLowerCase() === trimmedType.toLowerCase()
            )
          : items;

      if (!trimmedQuery) return typeFiltered;

      const tokens = trimmedQuery
        .toLowerCase()
        .split(/\s+/)
        .map((raw) => ({ raw, norm: normalizeSearchText(raw) }));
      const toText = ["patches", "vault"].includes(searchContext)
        ? patchText
        : moduleText;

      return typeFiltered.filter((item) => matchesTokens(toText(item), tokens));
    };

    // Debounce queries by 300ms so rapid typing doesn't spam network or filter work
    const debounceTimeout = setTimeout(async () => {
      if (isGlobalCatalog) {
        try {
          const params = new URLSearchParams();
          if (trimmedQuery) params.set("query", trimmedQuery);
          if (trimmedType) params.set("type", trimmedType);

          const res = await authFetch(
            `${API_URL}/api/modules?${params.toString()}`
          );
          if (!cancelled && res.ok) {
            const serverItems = await res.json();
            if (Array.isArray(serverItems) && serverItems.length > 0) {
              const verified = trimmedQuery
                ? serverItems.filter((item) => {
                    const lower = `${item.name || ""} ${item.brand || ""}`.toLowerCase();
                    const qLower = trimmedQuery.toLowerCase();
                    return (
                      lower.includes(qLower) ||
                      normalizeSearchText(lower).includes(
                        normalizeSearchText(qLower)
                      )
                    );
                  })
                : serverItems;

              if (verified.length > 0) {
                setResults(verified);
                setLoading(false);
                return;
              }
            }
          }
        } catch (e) {
          console.error("Backend module LIKE search failed, falling back locally:", e);
        }
      }

      if (!cancelled) {
        setResults(filterLocally());
        setLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(debounceTimeout);
    };
  }, [query, searchContext, data, typeFilter]);

  return { results, loading };
}

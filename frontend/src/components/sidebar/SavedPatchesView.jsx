import { formatShortDate } from "../../utils/moduleCalibrationUtils";
import SortDropdown from "../ui/SortDropdown";

export default function SavedPatchesView({
  isVault,
  activeUsername,
  creatorFilter,
  setCreatorFilter,
  sortControl,
  sortFields,
  filterOptions,
  sourceList,
  sortedPatches,
  activePatch,
  selectPatchById,
  toggleFavorite,
  isPatchInUserLibrary,
  savePublicPatchToLibrary,
}) {
  const { sortBy } = sortControl;

  return (
    <div className="flex flex-col">
      {/* HEADER COUNT & SORT / FILTER */}
      <div className="flex items-center justify-between mb-[13.2px] shrink-0">
        <h2 className="text-[1.1rem] font-bold uppercase tracking-[1.1px] text-[#8a94a6] m-0">
          {isVault ? "Public Vault" : "Patch Library"} ({sortedPatches.length})
        </h2>

        {sourceList && sourceList.length > 0 && (
          <SortDropdown
            {...sortControl}
            title={
              isVault
                ? "Sort & Filter Patch Vault"
                : "Sort & Filter Saved Patches"
            }
            ascLabel={`Ascending (${sortBy === "date" ? "Oldest" : "A-Z"})`}
            descLabel={`Descending (${sortBy === "date" ? "Newest" : "Z-A"})`}
            fields={sortFields}
            filterOptions={filterOptions}
            filterValue={creatorFilter}
            onSelectFilter={setCreatorFilter}
          />
        )}
      </div>

      {!sourceList || sourceList.length === 0 ? (
        <p className="empty-rack-msg text-center">
          {isVault ? (
            <>
              No public patches in Patch Vault yet.
              <br />
              Save a patch as PUBLIC in Patch Studio to share it here!
            </>
          ) : (
            <>
              No saved patches yet.
              <br />
              Create and save patches from Patch Studio or explore Patch Vault!
            </>
          )}
        </p>
      ) : sortedPatches.length === 0 ? (
        <p className="empty-rack-msg text-center">
          {isVault
            ? "No public patches match the selected creator filter."
            : "No patches match the selected creator filter."}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {sortedPatches.map((patch) => {
            const isSelected = activePatch?.id === patch.id;
            const patchAuthor =
              patch.author || (isVault ? "community" : activeUsername);
            const isOwnPatch =
              patchAuthor.toLowerCase() === activeUsername.toLowerCase();
            const isOwnCreation = !patch.savedFromVault && isOwnPatch;
            const alreadySaved = isVault ? isPatchInUserLibrary(patch) : false;

            return (
              <div
                key={patch.id}
                onClick={() => selectPatchById(patch.id)}
                className={`rack-module-card group flex items-center justify-between p-3 ${
                  isSelected ? "selected" : ""
                }`}
              >
                <div className="card-info overflow-hidden flex-1 mr-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex-1 min-w-0 overflow-hidden">
                      <span className="card-title truncate block">
                        {patch.name}
                      </span>
                    </div>

                    {isVault ? (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider shrink-0 border ${
                          isOwnPatch
                            ? "bg-[#00ffc4]/15 text-[#00ffc4] border-[#00ffc4]/40"
                            : "bg-[#bf55ec]/15 text-[#d98aff] border-[#bf55ec]/40"
                        }`}
                        title={
                          isOwnPatch
                            ? `Published by you (@${patchAuthor})`
                            : `Published by @${patchAuthor}`
                        }
                      >
                        @{patchAuthor}
                      </span>
                    ) : (
                      !isOwnCreation && (
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider shrink-0 bg-[#bf55ec]/15 text-[#d98aff] border border-[#bf55ec]/40"
                          title={`Created by @${patchAuthor}`}
                        >
                          by @{patchAuthor}
                        </span>
                      )
                    )}
                  </div>

                  <span className="card-meta truncate block">
                    {patch.modulesCount || patch.patchRack?.length || 0} modules
                    {patch.bpm ? (
                      <>
                        <span className="mx-1.5 opacity-60">•</span>
                        {patch.bpm} BPM
                      </>
                    ) : null}
                    {patch.createdAt ? (
                      <>
                        <span className="mx-1.5 opacity-60">•</span>
                        {formatShortDate(patch.createdAt)}
                      </>
                    ) : null}
                  </span>
                </div>

                {isVault ? (
                  !isOwnPatch && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!alreadySaved) {
                          savePublicPatchToLibrary(patch);
                        }
                      }}
                      disabled={alreadySaved}
                      title={
                        alreadySaved
                          ? "Already in your Saved Patches"
                          : `Save "${patch.name}" by @${patchAuthor} to your Saved Patches`
                      }
                      className={`p-1.5 rounded-md transition-all duration-150 flex items-center justify-center shrink-0 ${
                        alreadySaved
                          ? "text-[#00ffc4] opacity-80 cursor-default"
                          : "text-[#8a94a6] hover:text-[#00ffc4] hover:bg-white/[0.08] cursor-pointer"
                      }`}
                    >
                      <i
                        className={`bi ${
                          alreadySaved
                            ? "bi-bookmark-check-fill"
                            : "bi-bookmark-plus"
                        } text-base`}
                      />
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={(e) => toggleFavorite(patch.id, e)}
                    title={patch.favorite ? "Favorited" : "Favorite"}
                    className="p-1 rounded-md transition-all duration-150 flex items-center justify-center shrink-0 cursor-pointer hover:bg-white/[0.08]"
                  >
                    <i
                      className={`text-sm transition-transform duration-150 hover:scale-125 ${
                        patch.favorite
                          ? "bi bi-heart-fill text-[#ff007f] drop-shadow-[0_0_6px_rgba(255,0,127,0.7)]"
                          : "bi bi-heart text-[#606b7d] hover:text-[#ff007f]"
                      }`}
                    />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

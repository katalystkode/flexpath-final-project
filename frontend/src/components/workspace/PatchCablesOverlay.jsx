import { useState, useContext } from "react";
import { PatchContext } from "../../context/PatchContext";
import useCableLayout from "../../hooks/useCableLayout";
import PatchCable from "../controls/PatchCable";

export default function PatchCablesOverlay({
  containerRef,
  connections = [],
  patchRack = [],
  activeRack = [],
  selectedConnectionId: propSelectedConnectionId,
  setSelectedConnectionId: propSetSelectedConnectionId,
}) {
  const patchContext = useContext(PatchContext);
  const selectedConnectionId =
    propSelectedConnectionId !== undefined
      ? propSelectedConnectionId
      : patchContext?.selectedConnectionId;
  const setSelectedConnectionId =
    propSetSelectedConnectionId || patchContext?.setSelectedConnectionId;
  const [hoveredCableId, setHoveredCableId] = useState(null);

  const cablePaths = useCableLayout({
    containerRef,
    connections,
    patchRack,
    activeRack,
  });

  if (!connections.length || !cablePaths.length) return null;

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none z-[35] overflow-visible">
      {/* RENDER PATCH CABLES */}
      {cablePaths.map((cable) => (
        <PatchCable
          key={cable.id}
          cable={cable}
          isSelected={selectedConnectionId === cable.id}
          isHovered={hoveredCableId === cable.id}
          isDimmed={Boolean(selectedConnectionId && selectedConnectionId !== cable.id)}
          onSelect={() =>
            setSelectedConnectionId(
              selectedConnectionId === cable.id ? null : cable.id
            )
          }
          onHover={(isHovering) =>
            setHoveredCableId(isHovering ? cable.id : null)
          }
        />
      ))}
    </svg>
  );
}

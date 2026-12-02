import { useLocation } from "react-router-dom";
import RackManagerToolbar from "./RackManagerToolbar";
import PatchStudioToolbar from "./PatchStudioToolbar";
import SavedPatchesToolbar from "./SavedPatchesToolbar";

export default function Toolbar(props) {
  const { pathname } = useLocation();

  if (pathname.includes("/patch-studio")) {
    return <PatchStudioToolbar {...props} />;
  }

  if (
    pathname.includes("/saved-patches") ||
    pathname.includes("/patch-vault")
  ) {
    return <SavedPatchesToolbar {...props} />;
  }

  return <RackManagerToolbar {...props} />;
}

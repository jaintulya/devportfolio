export const WORKBG_MOBILE_BACKGROUND =
  "linear-gradient(160deg, rgba(26, 5, 7, 0.34) 0%, rgba(22, 4, 6, 0.58) 100%), url('/workbg.webp') center / cover no-repeat, #2A080A";

export const WORKBG_DESKTOP_BACKGROUND =
  "linear-gradient(160deg, rgba(26, 5, 7, 0.42) 0%, rgba(26, 5, 7, 0.64) 100%), url('/workbg.webp') center / cover no-repeat, #2A080A";

export const WORKBG_TOP_ORNAMENT_CSS = `
  position: absolute; top: 0; left: 0; right: 0; height: 210px;
  pointer-events: none; z-index: 1;
  background: linear-gradient(to bottom, rgba(26, 5, 7, 0.24) 0%, transparent 100%), url('/workbg.webp') top center / 100% auto no-repeat;
  mask-image: linear-gradient(to bottom, rgba(0,0,0,0.95) 38%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,0.95) 38%, transparent 100%);
`;

export const WORKBG_BOTTOM_ORNAMENT_CSS = `
  position: absolute; bottom: 0; left: 0; right: 0; height: 220px;
  pointer-events: none; z-index: 1;
  background: linear-gradient(to top, rgba(22, 4, 6, 0.32) 0%, transparent 100%), url('/workbg.webp') bottom center / 100% auto no-repeat;
  mask-image: linear-gradient(to top, rgba(0,0,0,0.95) 42%, transparent 100%);
  -webkit-mask-image: linear-gradient(to top, rgba(0,0,0,0.95) 42%, transparent 100%);
`;

/**
 * Uncropped top & bottom /workbg.webp corner ornament layers (gold filigree arches & bottom florals)
 * for tall mobile surfaces (video modal & mobile nav drawer) so they match desktop's artwork.
 */
export default function WorkBgOrnaments({ height = 215 }) {
  return (
    <>
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height,
          pointerEvents: "none",
          zIndex: 1,
          background:
            "linear-gradient(to bottom, rgba(26, 5, 7, 0.24) 0%, transparent 100%), url('/workbg.webp') top center / 100% auto no-repeat",
          maskImage: "linear-gradient(to bottom, rgba(0,0,0,0.95) 38%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, rgba(0,0,0,0.95) 38%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: height + 10,
          pointerEvents: "none",
          zIndex: 1,
          background:
            "linear-gradient(to top, rgba(22, 4, 6, 0.32) 0%, transparent 100%), url('/workbg.webp') bottom center / 100% auto no-repeat",
          maskImage: "linear-gradient(to top, rgba(0,0,0,0.95) 42%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.95) 42%, transparent 100%)",
        }}
      />
    </>
  );
}

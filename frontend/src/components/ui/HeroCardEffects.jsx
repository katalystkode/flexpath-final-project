// Decorative hologram layers for the home card: etched hex grid, scanlines, and a border energy trace
export default function HeroCardEffects() {
  return (
    <>
      <span className="hero-card-hex" aria-hidden="true" />
      <span className="hero-card-scanlines" aria-hidden="true" />
      <span className="hero-card-trace" aria-hidden="true" />
    </>
  );
}

export function TitleChip() {
  return (
    <div
      data-testid="title-chip"
      className="pointer-events-none fixed left-6 top-6 z-40 rounded-full bg-[#12151b]/90 px-4 py-2 shadow-lg reduce-blur"
    >
      <span className="block text-sm font-semibold text-white">Carabayork</span>
      <span className="block text-[11px] text-white/70">a fictional coastal town</span>
    </div>
  )
}

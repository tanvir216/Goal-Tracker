export default function Loading() {
  return (
    <div className="min-h-screen bg-[#FCF6EF] p-5 sm:p-8" aria-busy="true" aria-label="Loading">
      <div className="mx-auto grid max-w-6xl animate-pulse gap-5">
        <div className="h-10 w-64 max-w-full rounded-2xl bg-[#E9F4C4]" />
        <div className="h-44 rounded-3xl bg-[#256B52]/10" />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-24 rounded-2xl bg-white/70" />
          <div className="h-24 rounded-2xl bg-white/70" />
          <div className="h-24 rounded-2xl bg-white/70" />
        </div>
        <div className="h-56 rounded-3xl bg-white/70" />
      </div>
    </div>
  );
}

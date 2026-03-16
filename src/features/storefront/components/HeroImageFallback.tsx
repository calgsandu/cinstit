export default function HeroImageFallback() {
  return (
    <div className="relative min-h-[300px] sm:min-h-[360px] md:mx-auto md:w-full md:max-w-[40rem] md:min-h-[420px] lg:mx-0 lg:min-h-[520px] lg:max-w-none">
      <div className="absolute left-1/2 top-1/2 flex w-full max-w-[340px] -translate-x-1/2 -translate-y-1/2 items-center justify-center sm:max-w-[420px] md:max-w-[34rem] lg:max-w-[540px]">
        <div className="h-14 w-14 animate-spin rounded-full border-4 border-cinstit-secondary/25 border-t-cinstit-secondary sm:h-16 sm:w-16" />
      </div>
    </div>
  );
}

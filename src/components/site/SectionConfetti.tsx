type SectionConfettiProps = {
  /** Mirrors the layout so consecutive sections don't repeat the same picture. */
  flip?: boolean;
};

export default function SectionConfetti({ flip = false }: SectionConfettiProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${flip ? "-scale-x-100" : ""}`}
    >
      <div className="absolute -left-14 top-6 h-32 w-32 rounded-full border-[8px] border-cinstit-main/30 sm:h-44 sm:w-44" />
      <div className="absolute -right-10 bottom-2 h-20 w-20 rounded-full border-4 border-cinstit-brown/8 sm:h-28 sm:w-28" />
      <div className="absolute left-[42%] top-5 h-2.5 w-2.5 rounded-full bg-cinstit-red/45" />
      <div className="absolute right-[30%] top-8 h-2 w-2 rounded-full bg-[#1d6fb8]/70" />
      <div className="absolute left-[62%] top-3 h-3 w-9 -rotate-[24deg] rounded-full bg-cinstit-main/45" />
      <div className="absolute right-[6%] top-[46%] hidden h-3 w-10 rotate-[28deg] rounded-full bg-cinstit-red/14 sm:block" />

      <svg
        viewBox="0 0 200 80"
        className="absolute left-[30%] top-2 hidden h-7 w-16 text-[#1d6fb8]/25 sm:block"
      >
        <path
          d="M10 52c16-20 34-20 50 0s34 20 50 0 34-20 50 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

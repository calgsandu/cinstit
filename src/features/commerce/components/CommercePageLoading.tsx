import { LoadingSpinner } from "@/components/ui/loading-spinner";

type CommercePageLoadingProps = {
  title: string;
  description: string;
};

export default function CommercePageLoading({
  title,
  description,
}: CommercePageLoadingProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[4%] top-[16rem] h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[8%] top-[20rem] h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pattern-confetti pointer-events-none absolute left-[8%] bottom-[22rem] h-16 w-16 rounded-[1.25rem] opacity-35" />
      <div className="pointer-events-none absolute right-[8%] bottom-[16rem] h-4 w-4 rounded-full bg-cinstit-blue/24" />

      <div className="relative overflow-hidden border-b border-cinstit-brown/8 bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container py-8 sm:py-10 md:py-12">
          <p className="section-kicker text-cinstit-browndeschis/78">{title}</p>
        </div>
      </div>

      <div className="site-container py-10 md:py-14">
        <div className="flex min-h-[420px] items-center justify-center rounded-[2rem] border border-cinstit-brown/8 bg-white/60 p-8 text-center shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)]">
          <div className="flex max-w-[28rem] flex-col items-center gap-4">
            <LoadingSpinner className="h-10 w-10 border-4" />
            <h1 className="text-3xl font-semibold text-cinstit-brown sm:text-4xl">
              {title}
            </h1>
            <p className="text-sm leading-7 text-cinstit-browndeschis/82 sm:text-base">
              {description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

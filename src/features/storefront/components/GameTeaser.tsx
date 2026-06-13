import Link from "next/link";
import Image from "next/image";
import { Gamepad2, Trophy } from "lucide-react";
import { db } from "@/lib/db";
import { setariStorefront } from "@/lib/db/schema";
import { getLeaderboard } from "@/features/game/server";

export default async function GameTeaser() {
  const [settings] = await db
    .select({ jocActiv: setariStorefront.jocActiv })
    .from(setariStorefront)
    .limit(1);
  if (!settings?.jocActiv) return null;

  const leaderboard = await getLeaderboard(5);

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <div className="grid items-center gap-8 rounded-[2rem] border border-cinstit-brown/8 bg-white/60 p-6 sm:grid-cols-2 sm:p-10">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-cinstit-browndeschis/72 sm:section-kicker">
            <Gamepad2 className="h-4 w-4" />
            Mini-joc cu premii
          </p>
          <h2 className="mt-2 text-[clamp(1.85rem,5.8vw,2.4rem)] font-semibold leading-[1.05] text-cinstit-brown">
            Flappy Cinstit — joacă și câștigă
          </h2>
          <p className="mt-3 max-w-[28rem] text-sm leading-7 text-cinstit-browndeschis/82 sm:text-base sm:leading-6">
            Joc retro, full-screen și aproape imposibil. Zboară cu logo-ul
            e-Cinstit printre țevi — cele câteva puncte pe care le prinzi se pot
            transforma în coduri de reducere sau produse gratuite.
          </p>
          <Link
            href="/joc"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-cinstit-brown px-7 py-3 font-semibold text-white transition hover:opacity-90"
          >
            Joacă Flappy Cinstit
          </Link>
        </div>

        <div className="min-w-0">
          <div className="relative mx-auto flex h-40 max-w-[20rem] items-center justify-center overflow-hidden rounded-[1.5rem] border border-cinstit-brown/10 bg-[#fdf6ec]">
            <span
              aria-hidden
              className="absolute left-[18%] top-0 h-[34%] w-10 rounded-b-lg bg-cinstit-brown/85"
            />
            <span
              aria-hidden
              className="absolute left-[18%] bottom-0 h-[30%] w-10 rounded-t-lg bg-cinstit-brown/85"
            />
            <span
              aria-hidden
              className="absolute right-[16%] top-0 h-[24%] w-10 rounded-b-lg bg-cinstit-brown/85"
            />
            <span
              aria-hidden
              className="absolute right-[16%] bottom-0 h-[40%] w-10 rounded-t-lg bg-cinstit-brown/85"
            />
            <Image
              src="/logo.png"
              alt="Logo e-Cinstit în zbor"
              width={56}
              height={56}
              className="relative animate-bounce rounded-full bg-white p-1 shadow-md"
            />
          </div>

          {leaderboard.length > 0 ? (
            <div className="mt-5">
              <p className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-cinstit-browndeschis/72">
                <Trophy className="h-3.5 w-3.5" />
                Top jucători
              </p>
              <ol className="mx-auto mt-2 max-w-[20rem] space-y-1.5">
                {leaderboard.map((entry, index) => (
                  <li
                    key={`${entry.name}-${index}`}
                    className="flex items-center justify-between rounded-full border border-cinstit-brown/10 bg-white/80 px-4 py-1.5 text-sm"
                  >
                    <span className="truncate text-cinstit-brown">
                      <span className="mr-2 font-bold text-cinstit-browndeschis/72">
                        {index + 1}
                      </span>
                      {entry.name}
                    </span>
                    <span className="font-bold text-cinstit-brown">
                      {entry.score}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

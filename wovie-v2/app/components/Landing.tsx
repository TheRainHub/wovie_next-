"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import LoginForm from "@/app/(auth)/components/LoginForm";
import RegisterForm from "@/app/(auth)/components/RegisterForm";

type View = "landing" | "login" | "register";

interface Props {
  backdrop: string | null;
  posters: { id: number; title: string; posterUrl: string }[];
}

const FEATURES = [
  { href: "/swipe", title: "Swipe", text: "Yes or no on twenty films, then get the one that fits your mood." },
  { href: "/pick", title: "Random film", text: "Can't choose? Get one at random from your list or the whole catalogue." },
  { href: "/watchlist", title: "Watch later", text: "Keep what you want to see in one list, then let Wovie pick from it." },
];

const authVariants = {
  initial: (dir: number) => ({ opacity: 0, x: dir * 60, scale: 0.95 }),
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
  exit: (dir: number) => ({ opacity: 0, x: dir * -60, scale: 0.95, transition: { duration: 0.3, ease: "easeOut" as const } }),
};

// The landing page. ?view=login and ?view=register open the forms on top,
// which is also where protected pages send signed-out visitors.
export default function Landing({ backdrop, posters }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const requested = searchParams.get("view");
  const callbackUrl = searchParams.get("callbackUrl");
  // The URL is the only source of truth, so Back and links both open and close the forms.
  const view: View = requested === "login" || requested === "register" ? requested : "landing";
  const [direction, setDirection] = useState(1);

  const open = (next: View) => {
    setDirection(next === "register" || view === "landing" ? 1 : -1);
    const params = new URLSearchParams(searchParams);
    if (next === "landing") params.delete("view");
    else params.set("view", next);
    const search = params.toString();
    router.push(search ? `/?${search}` : "/", { scroll: false });
  };

  const signedIn = status === "authenticated";

  return (
    <div className="relative min-h-screen w-full flex flex-col overflow-hidden bg-[#08070f]">
      {backdrop && (
        <Image src={backdrop} alt="" fill priority sizes="100vw" className="object-cover opacity-40" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[#08070f]/70 via-[#08070f]/50 to-[#08070f]" />

      <Header />

      <main className="relative z-20 flex-1 flex items-center justify-center px-4 pt-24 pb-12">
        <AnimatePresence mode="wait" custom={direction}>
          {view === "landing" && (
            <motion.div
              key="landing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="w-full max-w-5xl"
            >
              <div className="text-center max-w-2xl mx-auto">
                <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.05] mb-5">Decide what to watch tonight</h1>
                <p className="text-white/65 text-lg mb-8">
                  Swipe through films, keep the ones you want to see, and let Wovie pick one when you can&apos;t.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-6">
                  <Link href="/swipe" className="btn-primary px-7 text-base">
                    Start swiping
                  </Link>
                  <Link href="/movies" className="font-medium text-white/75 hover:text-white underline-offset-4 hover:underline">
                    Browse all films
                  </Link>
                  {!signedIn && (
                    <button
                      type="button"
                      onClick={() => open("register")}
                      className="font-medium text-white/75 hover:text-white underline-offset-4 hover:underline"
                    >
                      Create an account
                    </button>
                  )}
                </div>
              </div>

              {posters.length > 0 && (
                <ul className="mt-14 grid grid-cols-3 sm:grid-cols-6 gap-3 max-w-4xl mx-auto" aria-label="Trending today">
                  {posters.map((p, i) => (
                    <li key={p.id} className={i >= 3 ? "hidden sm:block" : undefined}>
                      <Link href={`/movies/${p.id}`} className="block aspect-[2/3] relative rounded-lg overflow-hidden bg-card">
                        <Image src={p.posterUrl} alt={p.title} fill sizes="(max-width: 640px) 33vw, 150px" className="object-cover" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              <ul className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-x-10 gap-y-8 max-w-4xl mx-auto text-left">
                {FEATURES.map(({ href, title, text }) => (
                  <li key={title} className="border-t border-white/15 pt-4">
                    <h2 className="font-semibold mb-1">
                      <Link href={href} className="hover:underline underline-offset-4">{title}</Link>
                    </h2>
                    <p className="text-sm text-white/60">{text}</p>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}

          {view === "login" && (
            <motion.div key="login" custom={direction} variants={authVariants} initial="initial" animate="animate" exit="exit" className="w-full flex justify-center">
              <LoginForm onSwitch={() => open("register")} onClose={() => open("landing")} callbackUrl={callbackUrl} />
            </motion.div>
          )}

          {view === "register" && (
            <motion.div key="register" custom={direction} variants={authVariants} initial="initial" animate="animate" exit="exit" className="w-full flex justify-center">
              <RegisterForm onSwitch={() => open("login")} onClose={() => open("landing")} callbackUrl={callbackUrl} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}

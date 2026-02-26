import Image from "next/image";
import Link from "next/link";

function Hero() {
  return (
    <Link href="/promotii">
      <div className="bg-cinstit-main w-full relative overflow-hidden max-h-[90vh]">
        <div className="hidden md:block relative w-full max-h-[90vh]">
          <Image
            src="/promitiedesktop.png"
            alt="Promoții"
            width={1920}
            height={800}
            className="w-full h-auto max-h-[90vh] object-contain"
            priority
          />
        </div>

        <div className="block md:hidden relative w-full max-h-[90vh]">
          <Image
            src="/promotiemobile.png"
            alt="Promoții"
            width={768}
            height={1024}
            className="w-full h-auto max-h-[90vh] object-contain"
            priority
          />
        </div>
      </div>
    </Link>
  );
}

export default Hero;

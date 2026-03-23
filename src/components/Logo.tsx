import Image from "next/image";
import Link from "next/link";

type LogoProps = {
  className?: string;
  imageClassName?: string;
};

const Logo = ({ className = "", imageClassName = "" }: LogoProps) => {
  return (
    <div
      className={`relative h-[65px] w-[55px] sm:h-[78px] sm:w-[66px] lg:h-[90px] lg:w-[76px] ${className}`.trim()}
    >
      <Link href="/" className="relative block h-full w-full">
        <Image
          src="/logo.png"
          alt="logo"
          fill
          sizes="(max-width: 640px) 55px, (max-width: 1024px) 66px, 76px"
          className={`object-contain ${imageClassName}`.trim()}
          priority
        />
      </Link>
    </div>
  );
};

export default Logo;

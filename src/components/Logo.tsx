import Image from "next/image";
import Link from "next/link";

const Logo = () => {
  return (
    <div className="relative w-[110px] h-[70px] sm:w-[120px] sm:h-[80px]">
      <Link href="/" className="block w-full h-full">
        <Image
          src="/logoresized.png"
          alt="logo"
          fill
          className="object-contain"
          priority
        />
      </Link>
    </div>
  );
};

export default Logo;

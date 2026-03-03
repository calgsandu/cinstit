import Image from "next/image";
import Link from "next/link";

const Logo = () => {
  return (
    <div className="relative h-[68px] w-[108px] sm:h-[90px] sm:w-[138px]">
      <Link href="/" className="block w-full h-full">
        <Image
          src="/logonou.png"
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

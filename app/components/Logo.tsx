import Image from "next/image";
import Link from "next/link";

const Logo = () => {
  return (
    <Link
      href="/"
      aria-label="Home"
      className="flex h-24 w-full shrink-0 items-center justify-center"
    >
      <Image
        src="/img/logo/logo.png"
        alt="Logo"
        width={100}
        height={100}
        loading="lazy"
        className="h-12 w-12 object-contain"
      />
    </Link>
  );
};

export default Logo;

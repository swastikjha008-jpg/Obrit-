import Image from "next/image";
import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="brand" aria-label="Orbit home">
      <Image src="/brand/orbit-wordmark.svg" width={110} height={38} alt="Orbit" priority />
    </Link>
  );
}

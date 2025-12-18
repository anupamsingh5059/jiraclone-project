"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export default function MicrosoftAuthButton() {
  const router = useRouter();

  const handleClick = () => {
    router.push(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/microsoft`)
  };

  return (
    <Button
      type="button"
      variant="outline"
      className="w-full"
      onClick={handleClick}
    >
      <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
        <path d="M0 0h11.377v11.372H0zm12.623 0H24v11.372H12.623zM0 12.628h11.377V24H0zm12.623 0H24V24H12.623z"/>
      </svg>
      Continue with Microsoft
    </Button>
  );
}


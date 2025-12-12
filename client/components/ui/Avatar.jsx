import { cn } from "@/lib/utils";
import Image from "next/image";

const Avatar = ({ className, ...props }) => {
  return (
    <div
      className={cn(
        "relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full",
        className
      )}
      {...props}
    />
  );
};

const AvatarImage = ({ className, src, alt, ...props }) => {
  return (
    <Image
      src={src}
      alt={alt || ""}
      fill
      className={cn("object-cover", className)}
      {...props}
    />
  );
};

const AvatarFallback = ({ className, children, ...props }) => {
  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center rounded-full bg-linear-to-br from-blue-500 to-indigo-600 text-white font-semibold",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

Avatar.Image = AvatarImage;
Avatar.Fallback = AvatarFallback;

export default Avatar;


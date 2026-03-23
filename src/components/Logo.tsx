import { Link } from "react-router-dom";
import logoHorizontal from "@/assets/logo-horizontal.png";
import logoRound from "@/assets/logo-round.png";

interface LogoProps {
  variant?: "horizontal" | "round";
  size?: "sm" | "md" | "lg";
  linkTo?: string;
  className?: string;
}

export default function Logo({ variant = "horizontal", size = "md", linkTo = "/", className = "" }: LogoProps) {
  const sizes = {
    horizontal: { sm: "h-8", md: "h-10", lg: "h-14" },
    round: { sm: "h-8 w-8", md: "h-10 w-10", lg: "h-14 w-14" },
  };

  const src = variant === "horizontal" ? logoHorizontal : logoRound;
  const sizeClass = sizes[variant][size];
  const roundedClass = variant === "round" ? "rounded-full" : "";

  const content = (
    <div className={`flex items-center ${className}`}>
      <img src={src} alt="StoreKey.eu" className={`${sizeClass} ${roundedClass} object-contain`} />
    </div>
  );

  if (linkTo) {
    return <Link to={linkTo}>{content}</Link>;
  }

  return content;
}

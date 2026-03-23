import { Link } from "react-router-dom";
import logoK10 from "@/assets/logo-k10.png";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  linkTo?: string;
  className?: string;
}

export default function Logo({ size = "md", showText = true, linkTo = "/", className = "" }: LogoProps) {
  const iconSizes = {
    sm: "h-7 w-7",
    md: "h-8 w-8",
    lg: "h-10 w-10",
  };

  const textSizes = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
  };

  const content = (
    <div className={`flex items-center gap-2 ${className}`}>
      <img src={logoK10} alt="KeyStore10" className={`${iconSizes[size]} rounded-lg object-contain`} />
      {showText && (
        <span className={`font-semibold ${textSizes[size]}`} style={{ fontFamily: "'Space Grotesk', system-ui" }}>
          KeyStore<span className="text-primary">10</span>
        </span>
      )}
    </div>
  );

  if (linkTo) {
    return <Link to={linkTo}>{content}</Link>;
  }

  return content;
}

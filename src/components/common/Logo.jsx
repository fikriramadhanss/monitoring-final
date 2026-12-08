import { useState } from "react";
import { BookOpen } from "lucide-react";
import clsx from "clsx";

export default function Logo({
  variant = "full",
  size = "md",
  theme = "auto",
  className = "",
  showTagline = true,
}) {
  const [imgError, setImgError] = useState(false);

  // Logo asset path served from public directory
  const logoSrc = "/asset/logo-bapas-1x1.png";

  const sizeDimensions = {
    sm: { img: "h-7 w-7 aspect-square", text: "text-xs", container: "gap-2" },
    md: { img: "h-9 w-9 aspect-square", text: "text-sm", container: "gap-3" },
    lg: { img: "h-12 w-12 aspect-square", text: "text-base", container: "gap-3" },
    xl: { img: "h-16 w-16 aspect-square", text: "text-lg", container: "gap-4" },
  }[size] || { img: "h-9 w-9 aspect-square", text: "text-sm", container: "gap-3" };

  return (
    <div
      className={clsx(
        "flex items-center select-none min-w-0",
        sizeDimensions.container,
        className,
      )}
    >
      {/* Logo Image / Icon Box */}
      <div
        className={clsx(
          "relative flex-shrink-0 flex items-center justify-center rounded-lg overflow-hidden transition-transform",
          sizeDimensions.img,
        )}
      >
        {!imgError ? (
          <img
            src={logoSrc}
            alt="Lambang Pemasyarakatan - Kementerian Hukum dan HAM RI"
            className={clsx(
              "h-full w-full aspect-square object-contain drop-shadow-sm",
              variant === "monochrome" && "grayscale contrast-125",
            )}
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full bg-navy-700 rounded-lg flex items-center justify-center text-gold">
            <BookOpen className="w-4 h-4" />
          </div>
        )}
      </div>

      {/* Full Variant Text Title */}
      {variant === "full" && (
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={clsx(
                "font-display font-semibold  leading-none",
                sizeDimensions.text,
                theme === "dark"
                  ? "text-white"
                  : theme === "light"
                    ? "text-navy-900"
                    : "text-current",
              )}
            >
              SIMBA
            </span>
            <span className={clsx(
              "text-[11px] px-1.5 py-0.5 rounded font-semibold  ",
              theme === "dark" ? "bg-gold/20 text-gold border border-gold/30" : "bg-navy-100 text-navy-800"
            )}>
              Bapas I
            </span>
          </div>
          {showTagline && (
            <span
              className={clsx(
                "text-[11px] leading-snug font-medium mt-1",
                theme === "dark"
                  ? "text-navy-300"
                  : theme === "light"
                    ? "text-gray-500"
                    : "text-gray-400",
              )}
            >
              Sistem Monitoring Bimbingan Pemasyarakatan
            </span>
          )}
        </div>
      )}
    </div>
  );
}

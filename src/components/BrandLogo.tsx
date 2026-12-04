import { cn } from "@/lib/utils";

export function BrandLogo({
  variant = "light",
  subtitle,
  compact = false,
  className,
}: {
  variant?: "light" | "dark";
  subtitle?: string;
  compact?: boolean;
  className?: string;
}) {
  const wordmarkColor =
    variant === "dark" ? "text-white" : "text-slate-900";
  const accentColor =
    variant === "dark" ? "text-blue-300" : "text-[#3B5BFD]";
  const subtitleColor =
    variant === "dark" ? "text-indigo-300" : "text-slate-500";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {/* EventPady-inspired rounded blue P-pin mark with inner geometric E */}
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={cn(
          "shrink-0 drop-shadow-xs",
          compact ? "h-8 w-8" : "h-9 w-9"
        )}
      >
        <path
          d="M21 3C11.611 3 4 10.611 4 20V33.5C4 35.433 5.567 37 7.5 37C9.433 37 11 35.433 11 33.5V30.9C13.86 32.86 17.3 34 21 34C29.56 34 36.5 27.06 36.5 18.5C36.5 9.94 29.56 3 21 3Z"
          fill="#3B5BFD"
        />
        {/* Crisp rounded white 'E' nested inside */}
        <path
          d="M25.2 12.7H19.6C16.56 12.7 14.1 15.16 14.1 18.2V18.8C14.1 21.84 16.56 24.3 19.6 24.3H25.2"
          stroke="#FFFFFF"
          strokeWidth="3.3"
          strokeLinecap="round"
        />
        <path
          d="M14.7 18.5H23.6"
          stroke="#FFFFFF"
          strokeWidth="3.3"
          strokeLinecap="round"
        />
      </svg>

      <span className="leading-tight">
        <span
          className={cn(
            "block font-extrabold tracking-tight",
            compact ? "text-sm sm:text-base" : "text-base sm:text-[17px]",
            wordmarkColor
          )}
        >
          EventWith<span className={accentColor}>NexGenDS</span>
        </span>
        {subtitle && (
          <span
            className={cn(
              "hidden text-[11px] font-medium sm:block print:block",
              subtitleColor
            )}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}

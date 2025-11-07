import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../../lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-white shadow hover:bg-primary/80",
        secondary: "border-transparent bg-gray-200 text-dark hover:bg-gray-300",
        destructive: "border-transparent bg-red-500 text-white shadow hover:bg-red-500/80",
        outline: "text-dark border-2 border-gray-300",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  const fallbackBg =
    variant === 'default'
      ? 'var(--primary)'
      : variant === 'secondary'
      ? 'var(--secondary)'
      : variant === 'destructive'
      ? '#ef4444'
      : undefined

  const style = fallbackBg ? { backgroundColor: fallbackBg } : undefined

  return (
    <div className={cn(badgeVariants({ variant }), className)} style={style} {...props} />
  )
}

export { Badge, badgeVariants }

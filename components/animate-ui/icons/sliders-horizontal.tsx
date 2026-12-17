"use client"

import { motion, type Variants } from "motion/react"

import {
  getVariants,
  type IconProps,
  IconWrapper,
  useAnimateIconContext,
} from "@/components/animate-ui/icons/icon"

type SlidersHorizontalProps = IconProps<keyof typeof animations>

const animations = {
  default: {
    line1: {
      animate: { transition: { duration: 0.4, ease: "easeInOut" }, x2: 4 },
      initial: { x2: 10 },
    },
    line2: {
      animate: {
        transition: { duration: 0.4, ease: "easeInOut" },
        x1: 8,
        x2: 8,
      },
      initial: { x1: 14, x2: 14 },
    },
    line3: {
      animate: { transition: { duration: 0.4, ease: "easeInOut" }, x1: 8 },
      initial: { x1: 14 },
    },
    line4: {
      animate: { transition: { duration: 0.4, ease: "easeInOut" }, x2: 16 },
      initial: { x2: 8 },
    },
    line5: {
      animate: {
        transition: { duration: 0.4, ease: "easeInOut" },
        x1: 16,
        x2: 16,
      },
      initial: { x1: 8, x2: 8 },
    },
    line6: {
      animate: { transition: { duration: 0.4, ease: "easeInOut" }, x1: 20 },
      initial: { x1: 12 },
    },
    line7: {
      animate: { transition: { duration: 0.4, ease: "easeInOut" }, x2: 7 },
      initial: { x2: 12 },
    },
    line8: {
      animate: {
        transition: { duration: 0.4, ease: "easeInOut" },
        x1: 11,
        x2: 11,
      },
      initial: { x1: 16, x2: 16 },
    },
    line9: {
      animate: { transition: { duration: 0.4, ease: "easeInOut" }, x1: 11 },
      initial: { x1: 16 },
    },
  } satisfies Record<string, Variants>,
  "default-loop": {
    line1: {
      animate: {
        transition: { duration: 0.8, ease: "easeInOut" },
        x2: [10, 4, 10],
      },
      initial: { x2: 10 },
    },
    line2: {
      animate: {
        transition: { duration: 0.8, ease: "easeInOut" },
        x1: [14, 8, 14],
        x2: [14, 8, 14],
      },
      initial: { x1: 14, x2: 14 },
    },
    line3: {
      animate: {
        transition: { duration: 0.8, ease: "easeInOut" },
        x1: [14, 8, 14],
      },
      initial: { x1: 14 },
    },
    line4: {
      animate: {
        transition: { duration: 0.8, ease: "easeInOut" },
        x2: [8, 16, 8],
      },
      initial: { x2: 8 },
    },
    line5: {
      animate: {
        transition: { duration: 0.8, ease: "easeInOut" },
        x1: [8, 16, 8],
        x2: [8, 16, 8],
      },
      initial: { x1: 8, x2: 8 },
    },
    line6: {
      animate: {
        transition: { duration: 0.8, ease: "easeInOut" },
        x1: [12, 20, 12],
      },
      initial: { x1: 12 },
    },
    line7: {
      animate: {
        transition: { duration: 0.8, ease: "easeInOut" },
        x2: [12, 7, 12],
      },
      initial: { x2: 12 },
    },
    line8: {
      animate: {
        transition: { duration: 0.8, ease: "easeInOut" },
        x1: [16, 11, 16],
        x2: [16, 11, 16],
      },
      initial: { x1: 16, x2: 16 },
    },
    line9: {
      animate: {
        transition: { duration: 0.8, ease: "easeInOut" },
        x1: [16, 11, 16],
      },
      initial: { x1: 16 },
    },
  } satisfies Record<string, Variants>,
} as const

function IconComponent({ size, ...props }: SlidersHorizontalProps) {
  const { controls } = useAnimateIconContext()
  const variants = getVariants(animations)

  return (
    <motion.svg
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
      width={size}
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <motion.line
        x1={3}
        x2={10}
        y1={5}
        y2={5}
        {...(controls !== undefined ? { animate: controls } : {})}
        {...(variants.line1 !== undefined ? { variants: variants.line1 } : {})}
        initial="initial"
      />
      <motion.line
        x1={14}
        x2={14}
        y1={3}
        y2={7}
        {...(controls !== undefined ? { animate: controls } : {})}
        {...(variants.line2 !== undefined ? { variants: variants.line2 } : {})}
        initial="initial"
      />
      <motion.line
        x1={14}
        x2={21}
        y1={5}
        y2={5}
        {...(controls !== undefined ? { animate: controls } : {})}
        {...(variants.line3 !== undefined ? { variants: variants.line3 } : {})}
        initial="initial"
      />
      <motion.line
        x1={3}
        x2={8}
        y1={12}
        y2={12}
        {...(controls !== undefined ? { animate: controls } : {})}
        {...(variants.line4 !== undefined ? { variants: variants.line4 } : {})}
        initial="initial"
      />
      <motion.line
        x1={8}
        x2={8}
        y1={10}
        y2={14}
        {...(controls !== undefined ? { animate: controls } : {})}
        {...(variants.line5 !== undefined ? { variants: variants.line5 } : {})}
        initial="initial"
      />
      <motion.line
        x1={12}
        x2={21}
        y1={12}
        y2={12}
        {...(controls !== undefined ? { animate: controls } : {})}
        {...(variants.line6 !== undefined ? { variants: variants.line6 } : {})}
        initial="initial"
      />
      <motion.line
        x1={3}
        x2={12}
        y1={19}
        y2={19}
        {...(controls !== undefined ? { animate: controls } : {})}
        {...(variants.line7 !== undefined ? { variants: variants.line7 } : {})}
        initial="initial"
      />
      <motion.line
        x1={16}
        x2={16}
        y1={17}
        y2={21}
        {...(controls !== undefined ? { animate: controls } : {})}
        {...(variants.line8 !== undefined ? { variants: variants.line8 } : {})}
        initial="initial"
      />
      <motion.line
        x1={16}
        x2={21}
        y1={19}
        y2={19}
        {...(controls !== undefined ? { animate: controls } : {})}
        {...(variants.line9 !== undefined ? { variants: variants.line9 } : {})}
        initial="initial"
      />
    </motion.svg>
  )
}

function SlidersHorizontal(props: SlidersHorizontalProps) {
  return <IconWrapper icon={IconComponent} {...props} />
}

export {
  animations,
  SlidersHorizontal,
  SlidersHorizontal as SlidersHorizontalIcon,
  type SlidersHorizontalProps,
  type SlidersHorizontalProps as SlidersHorizontalIconProps,
}

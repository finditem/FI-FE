import { VARIANT_STYLES } from "../Buttons/Button/constantButton";

export const style = {
  baseBtn: "flex-1 flex-center text-body1-semibold h-12 rounded-[10px]",
  confirmBtn: "bg-fill-brand-normal-default text-white glass-card",
  cancelBtn: VARIANT_STYLES.neutral.base,
} as const;

export const sizeMap = {
  small: "w-[320px]",
  medium: "w-[400px]",
} as const;

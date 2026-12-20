import type { ReactNode } from "react";

export type Props = {
  text?: string;
  url?: string;
  className?: string;
  icon?: ReactNode;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: () => void;
};

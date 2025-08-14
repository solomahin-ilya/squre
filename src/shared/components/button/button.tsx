import { HTMLProps, ReactNode } from "react";
import clsx from "clsx";

interface IButtonProps extends HTMLProps<HTMLButtonElement> {
  children: ReactNode;
}

export const Button = ({ children, className, ...rest }: IButtonProps) => {
  return (
    <button
      className={clsx(
        className,
        "rounded-xl bg-white border border-neutral-200 px-3 py-2 text-sm shadow hover:bg-neutral-50",
      )}
      {...rest}
    >
      {children}
    </button>
  );
};

import { HTMLProps } from "react";

interface IInputProps extends HTMLProps<HTMLInputElement> {
  label: string;
}

export const Input = ({ label, ...rest }: IInputProps) => {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input {...rest} />
      {label}
    </label>
  );
};

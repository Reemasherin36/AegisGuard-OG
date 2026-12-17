import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

interface Props extends InputHTMLAttributes<HTMLInputElement> { label: string }

export default function Field({ label, type = "text", id, ...rest }: Props) {
  const [show, setShow] = useState(false);
  const isPw = type === "password";
  return (
    <div className="mb-3">
      <label htmlFor={id} className="mb-1 block text-sm text-muted-fg">{label}</label>
      <div className="relative">
        <input id={id} type={isPw && show ? "text" : type} {...rest}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm transition-shadow focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_35%,transparent)] focus:outline-none" />
        {isPw && (
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-2 cursor-pointer text-muted-fg">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
        )}
      </div>
    </div>
  );
}

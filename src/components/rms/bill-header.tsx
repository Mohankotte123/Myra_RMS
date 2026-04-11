import {
  BUSINESS_EMAIL,
  BUSINESS_GSTIN,
  BUSINESS_LEGAL_NAME,
  BUSINESS_PHONE,
} from "@/lib/constants/business";

type BillHeaderProps = {
  className?: string;
};

/**
 * Centered letterhead for printed bills and on-screen invoices.
 */
export function BillHeader({ className = "" }: BillHeaderProps) {
  return (
    <header
      className={`border-b border-amber-500/20 pb-6 text-center print:border-stone-300 ${className}`.trim()}
    >
      <h1 className="text-xl font-bold uppercase tracking-[0.12em] text-amber-50 sm:text-2xl md:text-[1.65rem] print:text-stone-900">
        {BUSINESS_LEGAL_NAME}
      </h1>
      <p className="mt-3 text-sm text-stone-300 sm:text-[0.9375rem] print:text-stone-700">
        <a
          href={`mailto:${BUSINESS_EMAIL}`}
          className="underline decoration-amber-500/40 underline-offset-2 hover:text-amber-100 print:text-stone-800 print:no-underline"
        >
          {BUSINESS_EMAIL}
        </a>
        <span className="mx-2 select-none text-stone-600 print:text-stone-400" aria-hidden>
          |
        </span>
        <a
          href={`tel:${BUSINESS_PHONE.replace(/\s/g, "")}`}
          className="underline decoration-amber-500/40 underline-offset-2 hover:text-amber-100 print:text-stone-800 print:no-underline"
        >
          {BUSINESS_PHONE}
        </a>
      </p>
      <p className="mt-2 text-xs tracking-wide text-stone-500 sm:text-[0.8125rem] print:text-stone-600">
        GSTIN: {BUSINESS_GSTIN}
      </p>
    </header>
  );
}

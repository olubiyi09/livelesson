import { Icon, icons } from "@/components/ui/Icon";

/** A GET search form: the query lives in the address. */
export function SearchBox({ action, value, placeholder, hidden }: { action: string; value?: string; placeholder: string; hidden?: Record<string, string> }) {
  return (
    <form role="search" action={action} className="relative w-full sm:w-[300px]">
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <label htmlFor="admin-search" className="sr-only">
        {placeholder}
      </label>
      <Icon d={icons.search} className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
      <input
        id="admin-search"
        name="q"
        type="search"
        defaultValue={value}
        placeholder={placeholder}
        className="min-h-11 w-full rounded-xl border-[1.5px] border-field bg-white pr-3 pl-10 placeholder:text-placeholder text-[14px] focus:border-ink focus:outline-none"
      />
    </form>
  );
}

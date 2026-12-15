import { ButtonLink } from "@/components/ui/Button";

/** Sign-up button pinned to the bottom of the screen on phones. */
export function MobileSignupBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white px-4 py-2.5 md:hidden">
      <ButtonLink href="/signup" className="min-h-[52px]! w-full">
        Sign up
      </ButtonLink>
    </div>
  );
}

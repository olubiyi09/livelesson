import { signOutAction } from "@/app/(auth)/login/actions";

export function SignedInAs({ email }: { email: string }) {
  return (
    <form action={signOutAction} className="text-center text-xs text-muted">
      Signed in as {email}.{" "}
      <button type="submit" className="inline-flex min-h-11 items-center font-semibold text-brand hover:underline">
        Not you? Log out
      </button>
    </form>
  );
}

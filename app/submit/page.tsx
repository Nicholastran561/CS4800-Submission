import { createClient } from "@/lib/supabase-server";
import { SubmitForm } from "./submit-form";
import { SignInPrompt } from "./sign-in-prompt";
import type { Semester } from "@/lib/types";

export default async function SubmitPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Submit a Server</h1>
          <p className="text-muted-foreground mt-1">
            Add a Discord server to the CPP directory. It&apos;ll be reviewed
            before going public.
          </p>
        </div>
        <SignInPrompt />
      </main>
    );
  }

  const { data: semesters } = await supabase
    .from("semesters")
    .select("*")
    .order("start_date", { ascending: true })
    .order("end_date", { ascending: false });

  return (
    <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Submit a Server</h1>
        <p className="text-muted-foreground mt-1">
          Add a Discord server to the CPP directory. It&apos;ll be reviewed
          before going public.
        </p>
      </div>
      <SubmitForm userId={user.id} semesters={(semesters as Semester[]) || []} />
    </main>
  );
}

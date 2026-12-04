import { PersonForm } from "@/components/admin/person-form";

export default function NewPersonPage() {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-col gap-[var(--space-1)]">
        <h1 className="font-[var(--font-display)] text-2xl font-semibold">
          Add person
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Name and one relation are enough. Everything else can wait.
        </p>
      </div>
      <PersonForm />
    </section>
  );
}

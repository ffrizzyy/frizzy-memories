import { z } from "zod";

export const guestbookFormSchema = z.object({
  name: z.string().trim().min(1).max(60),
  message: z.string().trim().min(1).max(500),
});

export type GuestbookFormInput = z.infer<typeof guestbookFormSchema>;

export type GuestbookFormState = {
  status: "idle" | "sent" | "error";
  message?: string;
  fieldErrors?: Partial<Record<keyof GuestbookFormInput, string[]>>;
};

export const initialGuestbookFormState: GuestbookFormState = {
  status: "idle",
};

export function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

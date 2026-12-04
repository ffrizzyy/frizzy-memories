import type { Memory } from "@/lib/db/memories";

export type PersonMemoryView = Memory & { coverUrl: string | null };

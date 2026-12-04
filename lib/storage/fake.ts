import type { StorageAdapter, StorageUsage } from "./adapter";

type FakeObject = {
  contentType: string;
  bytes: number;
};

export class FakeStorageAdapter implements StorageAdapter {
  readonly objects = new Map<string, FakeObject>();

  async putSignedUrl(
    key: string,
    contentType: string,
    maxBytes: number,
  ): Promise<string> {
    if (!Number.isInteger(maxBytes) || maxBytes <= 0) {
      throw new Error("maxBytes must be a positive integer");
    }
    return `https://fake-storage.test/${key}?content-type=${encodeURIComponent(contentType)}&max-bytes=${maxBytes}`;
  }

  publicUrl(key: string): string {
    return `https://fake-storage.test/${key}`;
  }

  async delete(key: string): Promise<void> {
    this.objects.delete(key);
  }

  async list(prefix = ""): Promise<string[]> {
    return [...this.objects.keys()]
      .filter((key) => key.startsWith(prefix))
      .sort();
  }

  async usage(): Promise<StorageUsage> {
    let bytes = 0;
    for (const object of this.objects.values()) {
      bytes += object.bytes;
    }
    return { bytes, objects: this.objects.size };
  }

  recordUpload(key: string, bytes: number, contentType: string): void {
    this.objects.set(key, { bytes, contentType });
  }
}

export type StorageUsage = {
  bytes: number;
  objects: number;
};

export interface StorageAdapter {
  putSignedUrl(
    key: string,
    contentType: string,
    maxBytes: number,
  ): Promise<string>;
  publicUrl(key: string): string;
  delete(key: string): Promise<void>;
  list(prefix?: string): Promise<string[]>;
  usage(): Promise<StorageUsage>;
}

import {
  DeleteObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { StorageAdapter, StorageUsage } from "./adapter";
import { IMMUTABLE_CACHE_CONTROL } from "./cache";

export const SIGNED_URL_TTL_SECONDS = 300;

export type NeonStorageConfig = {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
};

export function regionFromStorageEndpoint(endpoint: string): string {
  const host = new URL(endpoint).hostname;
  const match = /\.([a-z]{2}-[a-z0-9-]+-\d)\.aws\.neon\.tech$/i.exec(host);
  if (!match) {
    throw new Error("storage endpoint is not a Neon Object Storage endpoint");
  }
  return match[1];
}

export function createNeonStorage(config: NeonStorageConfig): StorageAdapter {
  const client = new S3Client({
    region: regionFromStorageEndpoint(config.endpoint),
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    forcePathStyle: true,
    // Newer SDKs otherwise sign an empty-body checksum into presigned PUTs,
    // which rejects every upload with real content.
    requestChecksumCalculation: "WHEN_REQUIRED",
  });

  const base = config.endpoint.replace(/\/+$/, "");
  const bucket = encodeURIComponent(config.bucket);

  return {
    async putSignedUrl(key, contentType, maxBytes) {
      if (!Number.isInteger(maxBytes) || maxBytes <= 0) {
        throw new Error("maxBytes must be a positive integer");
      }
      return getSignedUrl(
        client,
        new PutObjectCommand({
          Bucket: config.bucket,
          Key: key,
          ContentType: contentType,
          CacheControl: IMMUTABLE_CACHE_CONTROL,
        }),
        { expiresIn: SIGNED_URL_TTL_SECONDS },
      );
    },

    publicUrl(key) {
      const encoded = key
        .split("/")
        .map((segment) => encodeURIComponent(segment))
        .join("/");
      return `${base}/${bucket}/${encoded}`;
    },

    async delete(key) {
      await client.send(
        new DeleteObjectCommand({ Bucket: config.bucket, Key: key }),
      );
    },

    async list(prefix = "") {
      const keys: string[] = [];
      let token: string | undefined;
      do {
        const page = await client.send(
          new ListObjectsV2Command({
            Bucket: config.bucket,
            Prefix: prefix || undefined,
            ContinuationToken: token,
          }),
        );
        for (const item of page.Contents ?? []) {
          if (item.Key) keys.push(item.Key);
        }
        token = page.IsTruncated ? page.NextContinuationToken : undefined;
      } while (token);
      return keys.sort();
    },

    async usage() {
      let bytes = 0;
      let objects = 0;
      let token: string | undefined;
      do {
        const page = await client.send(
          new ListObjectsV2Command({
            Bucket: config.bucket,
            ContinuationToken: token,
          }),
        );
        for (const item of page.Contents ?? []) {
          bytes += item.Size ?? 0;
          objects += 1;
        }
        token = page.IsTruncated ? page.NextContinuationToken : undefined;
      } while (token);
      return { bytes, objects } satisfies StorageUsage;
    },
  };
}

export function neonStorageFromEnv(
  source: Record<string, string | undefined> = process.env,
): StorageAdapter {
  const endpoint = source.STORAGE_ENDPOINT;
  const bucket = source.STORAGE_BUCKET;
  const accessKeyId = source.STORAGE_KEY;
  const secretAccessKey = source.STORAGE_SECRET;

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "storage is not configured: set STORAGE_ENDPOINT, STORAGE_BUCKET, STORAGE_KEY and STORAGE_SECRET",
    );
  }

  return createNeonStorage({ endpoint, bucket, accessKeyId, secretAccessKey });
}

/**
 * Neon Object Storage is S3-compatible. Credentials and endpoint come from the
 * AWS_* variables that `neon env pull` writes. The bucket is private, so screenshots
 * are read through short-lived signed URLs.
 */
import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const SCREENSHOT_BUCKET = process.env.SCREENSHOT_BUCKET ?? "deposit-screenshots";

let client: S3Client | undefined;

function s3(): S3Client {
  if (!client) {
    client = new S3Client({
      region: process.env.AWS_REGION ?? "us-east-1",
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      // Neon uses path-style addressing, so this is required.
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
      },
    });
  }
  return client;
}

export async function putScreenshot(key: string, body: Buffer, contentType: string): Promise<void> {
  await s3().send(
    new PutObjectCommand({
      Bucket: SCREENSHOT_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "private, max-age=0",
    }),
  );
}

/** Short-lived read URL. Default 60 seconds: enough to open the lightbox. */
export async function signedScreenshotUrl(key: string, expiresIn = 60): Promise<string> {
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: SCREENSHOT_BUCKET, Key: key }), { expiresIn });
}

export async function deleteScreenshot(key: string): Promise<void> {
  await s3().send(new DeleteObjectCommand({ Bucket: SCREENSHOT_BUCKET, Key: key }));
}

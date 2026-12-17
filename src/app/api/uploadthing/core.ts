import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { getSession } from "@/server/session";

const f = createUploadthing();

export const ourFileRouter = {
  imageUploader: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(async () => {
      const session = await getSession();
      if (!session) throw new UploadThingError("Unauthorized");
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const { userId: authUserId } = metadata;
      const imageUrl = file.url;

      console.log(`Image URL: ${imageUrl}, User ID: ${authUserId}`);

      return { uploadedBy: authUserId, imageUrl };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;

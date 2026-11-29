import { isResponse, requireRole, requireUser } from "@/lib/api/guards";
import { getRequest } from "@/lib/repositories/participation.repository";
import { isCloudinaryDeliveryUrl } from "@/lib/services/media.service";
import { NextResponse } from "next/server";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const user = await requireUser();
  if (isResponse(user)) return user;
  const denied = requireRole(user, "ADMIN");
  if (denied) return denied;

  const { id } = await params;
  const query = new URL(request.url).searchParams;
  const mediaType = query.get("type");
  const index = Number(query.get("index"));
  if ((mediaType !== "photo" && mediaType !== "video") || !Number.isInteger(index) || index < 0) {
    return NextResponse.json({ message: "Choose a valid submission to download." }, { status: 422 });
  }

  const submission = await getRequest(id);
  if (!submission) return NextResponse.json({ message: "Participation request not found." }, { status: 404 });
  const url = mediaType === "photo" ? submission.photo_urls[index] : submission.video_urls[index];
  if (!url || !isCloudinaryDeliveryUrl(url)) return NextResponse.json({ message: "This submitted file is not available for download." }, { status: 404 });

  const remote = await fetch(url, { cache: "no-store", redirect: "error" });
  if (!remote.ok || !remote.body) return NextResponse.json({ message: "Unable to download the submitted file." }, { status: 502 });

  const pathname = new URL(url).pathname;
  const extension = pathname.split(".").pop()?.replace(/[^a-z0-9]/gi, "").slice(0, 8).toLowerCase() || (mediaType === "photo" ? "jpg" : "mp4");
  const filename = `psr-${mediaType}-${index + 1}.${extension}`;
  const headers = new Headers({
    "Content-Type": remote.headers.get("content-type") || "application/octet-stream",
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  const contentLength = remote.headers.get("content-length");
  if (contentLength) headers.set("Content-Length", contentLength);
  return new Response(remote.body, { status: 200, headers });
}

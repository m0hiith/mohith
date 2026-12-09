import { open } from "node:fs/promises";
import { Readable } from "node:stream";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { hasDocumentAccess, privateHeaders, sessionCookie } from "../../access";
import { documentGroups } from "../../documents";

export async function GET(request: NextRequest, { params }: RouteContext<"/doc/files/[id]">) {
  if (!hasDocumentAccess(request.cookies.get(sessionCookie)?.value)) {
    return new Response(null, { status: 401, headers: privateHeaders });
  }

  const { id } = await params;
  const document = documentGroups.flatMap((group) => group.files).find(([key]) => key === id);
  if (!document) {
    return new Response(null, { status: 404, headers: privateHeaders });
  }

  const filename = `${document[1]}.pdf`;
  const directory = process.env.DOC_FILES_DIR;
  let stream: ReadableStream<Uint8Array>;

  if (directory) {
    const file = await open(join(directory, filename)).catch(() => null);
    if (!file) return new Response(null, { status: 404, headers: privateHeaders });
    stream = Readable.toWeb(file.createReadStream()) as unknown as ReadableStream<Uint8Array>;
  } else {
    const store = process.env.BLOB_STORE_ID?.replace(/^store_/, "").toLowerCase();
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!store || !/^[a-z0-9]+$/i.test(store) || !token) {
      return new Response("Document storage is unavailable.", { status: 503, headers: privateHeaders });
    }
    try {
      const blob = await fetch(`https://${store}.private.blob.vercel-storage.com/doc/${id}.pdf`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        redirect: "error",
        signal: request.signal,
      });
      if (blob.status === 404) {
        return new Response(null, { status: 404, headers: privateHeaders });
      }
      if (!blob.ok || !blob.body) throw new Error("Could not read private Blob");
      stream = blob.body;
    } catch {
      return new Response("Document storage is unavailable.", { status: 503, headers: privateHeaders });
    }
  }

  return new Response(stream, {
    headers: {
      ...privateHeaders,
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

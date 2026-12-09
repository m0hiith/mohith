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
  const directory = process.env.DOC_FILES_DIR;
  if (!document || !directory) {
    return new Response(null, { status: 404, headers: privateHeaders });
  }

  const filename = `${document[1]}.pdf`;
  const file = await open(join(directory, filename)).catch(() => null);
  if (!file) return new Response(null, { status: 404, headers: privateHeaders });

  const stream = Readable.toWeb(file.createReadStream()) as unknown as ReadableStream<Uint8Array>;
  return new Response(stream, {
    headers: {
      ...privateHeaders,
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

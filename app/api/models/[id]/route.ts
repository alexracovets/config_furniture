import { readFile } from "node:fs/promises";
import path from "node:path";

/** Always read fresh XML from disk (dev edits / undo must show up). */
export const dynamic = "force-dynamic";

const MODEL_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  if (!MODEL_ID_RE.test(id)) {
    return new Response("Invalid model id", { status: 400 });
  }

  const filePath = path.join(process.cwd(), "data", "models", `${id}.xml`);

  try {
    const xml = await readFile(filePath, "utf8");
    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "no-store, must-revalidate",
      },
    });
  } catch {
    return new Response("Model not found", { status: 404 });
  }
}

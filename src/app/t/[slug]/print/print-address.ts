import { exportRequestQuery } from "@/features/day-planner/export/export-query";
import type { ExportRequest } from "@/features/day-planner/export/export-request";
import { deploymentSecret } from "@/server/db";
import { passOpens, printPass } from "@/server/pdf/print-pass";

/**
 * Where an export's sheets are, for the browser of ours that prints them: the
 * print page, with the export spelled out in its address and a pass beside it
 * that only the export can make (see print-pass.ts).
 *
 * Both ends are here, the address made and the address checked, so they cannot
 * come to disagree about what a pass is for.
 */
export function printAddress(slug: string, request: ExportRequest, origin: string): URL {
  const query = exportRequestQuery(request);
  const pass = printPass({ slug, query: query.toString() }, deploymentSecret(), new Date());
  query.set("pass", pass);
  const address = new URL(`/t/${encodeURIComponent(slug)}/print`, origin);
  address.search = query.toString();
  return address;
}

/** Whether an address was made above, a moment ago, for exactly these sheets. */
export function isFromTheExport(
  slug: string,
  request: ExportRequest,
  pass: string | string[] | undefined,
): boolean {
  return (
    typeof pass === "string" &&
    passOpens(
      pass,
      { slug, query: exportRequestQuery(request).toString() },
      deploymentSecret(),
      new Date(),
    )
  );
}

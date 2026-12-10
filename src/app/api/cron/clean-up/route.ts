import { NextResponse } from "next/server";
import { reportFailure } from "@/app/report-failure";
import { deleteExpired } from "@/server/clean-up/delete-expired";
import { isScheduler } from "@/server/clean-up/scheduler";

/** The first run has everything that was never deleted to get through. */
export const maxDuration = 60;

/**
 * The daily clean-up, started by Vercel at the time vercel.json gives.
 *
 * Not counted by address as the public routes are. It answers nobody without
 * the scheduler's secret, and turns them away before anything is read, which
 * costs less than counting them would. A GET, because that is what the
 * scheduler sends.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const secret = process.env.CRON_SECRET;
  if (!isScheduler(request.headers.get("authorization"), secret)) {
    if (secret === undefined || secret.trim() === "") {
      // Said out loud, since a clean-up that never runs looks like one that does.
      reportFailure(
        "The daily clean-up is not switched on",
        new Error("CRON_SECRET is not set, so nothing past its time is being deleted."),
      );
    }
    return NextResponse.json(
      { error: "Only the scheduler can start the clean-up." },
      { status: 401 },
    );
  }

  try {
    const deleted = await deleteExpired(new Date());
    console.log("The daily clean-up deleted", deleted);
    return NextResponse.json({ deleted });
  } catch (cause) {
    reportFailure("The daily clean-up failed", cause);
    return NextResponse.json({ error: "The clean-up did not finish." }, { status: 500 });
  }
}

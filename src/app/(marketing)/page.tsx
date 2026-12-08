import Image from "next/image";
// Imported rather than served from public/, so Next sizes and hashes it.
import lockup from "../../../logo/logo-text.png";
import { AiBox } from "./ai-box";
import { CreateTripForm } from "./create-trip-form";

/**
 * Built once and served as it is, from the edge nearest the reader, rather
 * than drawn afresh on every visit. Nothing on it depends on who is asking:
 * today, which the form opens on, is read from the reader's own clock in the
 * browser, the address an AI app is given from the browser's own, and the
 * zone a trip keeps is decided when it is opened.
 */
export default function MarketingPage() {
  return (
    /*
     * Drawn as the page was on 30 September 2026, commit 88a0335: what the
     * product is on one side, the form that starts one on the other, and
     * under the form the way to plan it with AI instead. Its words are the
     * ones the page has had since, which the picture a shared link unfolds
     * into, opengraph-image.png, says as well. The columns are
     * auto-fit rather than a breakpoint, so the pair splits when there is
     * room for both and stacks when there is not, without this page having
     * to name the width at which that happens. A column is 300px at least,
     * or the whole width where there is less, so a 320px phone is not given
     * a column wider than its room and the page pushed sideways.
     *
     * Aligned along their tops, as the canvas has them: the lockup sits level
     * with the top of the card, and the words hang from it. The pair as a whole
     * is centred in the page by the layout around it, so what is left over
     * below the shorter column is shared out above and beneath the pair rather
     * than piled under it.
     */
    <div className="grid items-start gap-14 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
      <div className="flex flex-col gap-[26px] pt-[6px]">
        <Image
          src={lockup}
          alt="plan2go"
          width={300}
          height={111}
          preload
          className="h-auto w-[min(300px,80%)]"
        />

        {/* Each "it" held to the word before it by a space that does not
            break, so a narrow window breaks the line between the three and
            never inside one. Written as escapes, since those spaces are
            invisible. */}
        <h1 className="font-display text-[clamp(28px,3.2vw,42px)] leading-[1.14] font-semibold tracking-[-0.01em] text-pretty text-ink">
          {"Plan it, map it, share it."}
        </h1>

        <p className="max-w-[34ch] text-[17px] leading-[1.65] text-pretty text-ink-muted">
          Add your cities, fill each day with places, see real travel times, and share it as a
          link or PDF.
        </p>
      </div>

      {/* The form first, so the keys and a screen reader come to it before
          the way with AI, which is read after it as it is shown. */}
      <div className="flex flex-col gap-7">
        <CreateTripForm />
        <AiBox />
      </div>
    </div>
  );
}

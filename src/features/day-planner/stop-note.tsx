"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { PlusIcon } from "@/ui/icons";
import { useHeightMorph } from "@/ui/use-height-morph";

interface StopNoteProps {
  /** For the name the field is read out by: the note is about somewhere. */
  readonly placeName: string;
  /** The note as the trip has it. */
  readonly note: string | null;
  /**
   * Writes the note, null taking it off. Null for a reader who holds no edit
   * link, who reads the note and is offered nothing when there is none.
   */
  readonly onSave: ((note: string | null) => void) | null;
  /** Where the offer to start a note sits against what is above it. */
  readonly offerClassName?: string;
  /**
   * Whether Enter writes the note, as leaving the field does, with Shift and
   * Enter starting a new line. The desk's card sets it. A phone's keyboard has
   * no Shift and Enter, so there Enter is left to start a new line, or a note
   * could never be longer than one.
   */
  readonly enterSaves?: boolean;
}

/**
 * A stop's note for whoever the traveller is going with: a field once there is
 * one, and otherwise, for someone who may edit, the one line offering to start
 * it. Leaving the field is what writes it.
 *
 * The line unfolds into the field as it is pressed, the room it stands in
 * growing to the field's height rather than jumping to it, and the field
 * folds back into the line when it is left with nothing written.
 */
export function StopNote({
  placeName,
  note,
  onSave,
  offerClassName = "",
  enterSaves = false,
}: StopNoteProps) {
  const [writing, setWriting] = useState(false);
  /**
   * The note as it was last sent, held until the trip comes back carrying it.
   *
   * Leaving the field is what commits, so without this the field falls back to
   * the trip's copy the instant it is left, and the trip's copy is still the
   * empty one it had a moment ago: a note just written blinks out, the button
   * that offers to write one takes its place, and both are replaced again when
   * the server answers. Undefined means nothing is in flight.
   */
  const [sent, setSent] = useState<string | null | undefined>(undefined);
  const field = useRef<HTMLTextAreaElement | null>(null);

  // Adjusted during the render that carries the new value rather than in an
  // effect, because an effect would paint the stale one first.
  if (sent !== undefined && sent === note) {
    setSent(undefined);
  }
  const shown = sent === undefined ? note : sent;

  const commit = (value: string): void => {
    const tidied = value.trim() === "" ? null : value.trim();
    setWriting(false);
    if (onSave === null || tidied === shown) {
      return;
    }
    setSent(tidied);
    onSave(tidied);
  };

  /**
   * The field is exactly as tall as what is in it.
   *
   * A note is a line or a paragraph and there is no telling which, so a fixed
   * two rows is either empty space under one line or a scrollbar hiding the
   * end of five. Sized to its content there is neither, and the padding above
   * and below is equal, which is what puts a short note in the middle of its
   * own box rather than at the top of a box meant for a longer one.
   *
   * Height is cleared before it is read, because scrollHeight of an element
   * already tall enough is its current height, and a field that had grown
   * would never shrink again.
   */
  const fit = (element: HTMLTextAreaElement): void => {
    element.style.height = "auto";
    element.style.height = `${String(element.scrollHeight)}px`;
  };

  /*
   * The field is left to hold what is typed in it, so the note coming to it
   * from elsewhere, written in another window, by someone else holding the
   * link or by an assistant, or kept from before the page was reloaded, is put
   * in it here, before it is painted. Not while it is being typed in: what is
   * typed is the newer note, and is written as the field is left.
   */
  useLayoutEffect(() => {
    const element = field.current;
    if (element === null) {
      return;
    }
    if (document.activeElement !== element && element.value !== (shown ?? "")) {
      element.value = shown ?? "";
    }
    fit(element);
  }, [shown, writing]);

  const offered = shown === null && !writing;
  /** The room the line or the field stands in, which grows or shrinks from one to the other. */
  const room = useHeightMorph<HTMLDivElement>(offered);

  if (offered && onSave === null) {
    return null;
  }

  return (
    // A column, so the line keeps to its own width where it asks to and
    // the field to the room's.
    <div ref={room} className="flex flex-col">
      {offered ? (
        <button
          type="button"
          onClick={() => {
            setWriting(true);
          }}
          className={`flex items-center gap-[5px] self-start pr-1 text-micro font-semibold text-ink-muted hover:text-terracotta-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta ${offerClassName}`}
        >
          <PlusIcon size={12} strokeWidth={2.75} />
          Add a note
        </button>
      ) : (
        <textarea
          ref={field}
          rows={1}
          defaultValue={shown ?? ""}
          autoFocus={writing}
          readOnly={onSave === null}
          enterKeyHint={enterSaves ? "done" : undefined}
          onInput={(event) => {
            fit(event.currentTarget);
          }}
          onKeyDown={(event) => {
            /* Enter leaves the field, and leaving is what writes the note, so
               there is one way a note is written rather than two. Not while an
               input method is still putting a word together, where Enter is
               what picks the word: Chrome says so with isComposing, and Safari
               sends that Enter after the word is done, marked only by its 229. */
            const composing = event.nativeEvent.isComposing || event.keyCode === 229;
            if (
              !enterSaves ||
              onSave === null ||
              event.key !== "Enter" ||
              event.shiftKey ||
              composing
            ) {
              return;
            }
            event.preventDefault();
            event.currentTarget.blur();
          }}
          onBlur={(event) => {
            commit(event.target.value);
          }}
          placeholder="A note for whoever you are travelling with."
          aria-label={`Note about ${placeName}`}
          /* 16px on a phone, where iOS zooms the page into any field set
             smaller as it takes the cursor. */
          className="w-full resize-none overflow-hidden rounded-chip border border-rule bg-paper px-[11px] py-[7px] text-meta text-ink caret-terracotta outline-none placeholder:text-ink-faint focus-visible:border-terracotta max-lg:text-[16px]"
        />
      )}
    </div>
  );
}

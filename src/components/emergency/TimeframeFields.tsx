"use client";

import { useEffect, useState } from "react";
import { Label, fieldClass } from "@/components/ui/Field";

const pad = (n: number) => String(n).padStart(2, "0");
/** Date → value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function localToIso(value: string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}
const DEFAULT_HOURS = 3;

/**
 * Start/end pickers in the family's local time. Submits `start`/`end` as ISO strings plus the
 * browser's IANA time zone as `tz`, so the server never has to guess what "8 PM" means.
 */
export function TimeframeFields({ defaultStart, defaultEnd }: { defaultStart?: string; defaultEnd?: string }) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [timezone, setTimezone] = useState("");

  // Computed after mount: the server doesn't know the browser's time zone.
  useEffect(() => {
    setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    const s = defaultStart ? new Date(defaultStart) : nextHalfHour();
    const e = defaultEnd ? new Date(defaultEnd) : new Date(s.getTime() + DEFAULT_HOURS * 3_600_000);
    if (!Number.isNaN(s.getTime())) setStart(toLocalInput(s));
    if (!Number.isNaN(e.getTime())) setEnd(toLocalInput(e));
  }, [defaultStart, defaultEnd]);

  function onStartChange(value: string) {
    setStart(value);
    const s = new Date(value);
    if (!end || new Date(end) <= s) setEnd(toLocalInput(new Date(s.getTime() + DEFAULT_HOURS * 3_600_000)));
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <Label htmlFor="tf-start" required>From</Label>
        <input id="tf-start" type="datetime-local" className={fieldClass} value={start} onChange={(e) => onStartChange(e.target.value)} required />
      </div>
      <div>
        <Label htmlFor="tf-end" required>Until</Label>
        <input id="tf-end" type="datetime-local" className={fieldClass} value={end} min={start} onChange={(e) => setEnd(e.target.value)} required />
      </div>
      <input type="hidden" name="start" value={start ? localToIso(start) : ""} />
      <input type="hidden" name="end" value={end ? localToIso(end) : ""} />
      <input type="hidden" name="tz" value={timezone} />
    </div>
  );
}

function nextHalfHour() {
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() < 30 ? 30 : 60);
  return d;
}

/** Single local date-time picker that submits an ISO string under `name`. */
export function LocalDateTimeInput({ id, name, required }: { id: string; name: string; required?: boolean }) {
  const [value, setValue] = useState("");
  return (
    <>
      <input id={id} type="datetime-local" className={fieldClass} value={value} onChange={(e) => setValue(e.target.value)} required={required} />
      <input type="hidden" name={name} value={value ? localToIso(value) : ""} />
    </>
  );
}

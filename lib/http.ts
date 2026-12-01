import { NextResponse } from 'next/server';
import { RsvpError } from './engine';
import { recordError } from './telemetry';

/** Maps engine errors to HTTP responses. Anything unexpected becomes a 500 with no stack trace. */
export function errorResponse(err: unknown) {
  if (err instanceof RsvpError) {
    const status =
      err.code === 'NOT_FOUND' ? 404 : err.code === 'CLOSED' || err.code === 'MODE' || err.code === 'EXISTS' ? 409 : 400;
    return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status });
  }
  console.error(err);
  recordError('api', err);
  return NextResponse.json(
    { ok: false, error: 'Something went wrong on our side. Please try again.' },
    { status: 500 },
  );
}

export async function sourceSnapshot(previous, retrieve, parse, attemptedAt = new Date().toISOString()) {
  try {
    return { ...parse(await retrieve()), fetchedAt: new Date().toISOString(), attemptedAt, fetchError: null };
  } catch (e) {
    return { ...(previous || {}), attemptedAt, fetchError: `Source unavailable or changed (${e.message})` };
  }
}
